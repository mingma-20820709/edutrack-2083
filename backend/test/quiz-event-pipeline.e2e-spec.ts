import { Test, TestingModule } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Types, type Model } from 'mongoose';
import { AppModule } from '../src/app.module.js';
import { EventsService } from '../src/quiz/events.service.js';
import { QuizzesService } from '../src/quiz/quizzes.service.js';
import { QuizAttempt } from '../src/quiz/schemas/quiz-attempt.schema.js';
import { QuizEvent } from '../src/quiz/schemas/quiz-event.schema.js';
import { Quiz } from '../src/quiz/schemas/quiz.schema.js';
import { CompetitionGroup } from '../src/houses/schemas/competition-group.schema.js';
import { Student } from '../src/students/schemas/student.schema.js';
import { House } from '../src/houses/schemas/house.schema.js';
import { QuizRound } from '../src/quiz/schemas/quiz-round.schema.js';
import { UserRole } from '../src/users/schemas/user.schema.js';
import { withSchoolId } from '../src/schools/school-context.js';

describe('Competition event qualification pipeline (isolated MongoDB e2e)', () => {
  let app: INestApplication;
  let events: EventsService;
  let quizzes: QuizzesService;
  let attemptModel: Model<QuizAttempt>;
  let eventModel: Model<QuizEvent>;
  let quizModel: Model<Quiz>;
  let groupModel: Model<CompetitionGroup>;
  let studentModel: Model<Student>;
  let houseModel: Model<House>;
  let roundModel: Model<QuizRound>;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleFixture.createNestApplication();
    await app.init();
    events = app.get(EventsService);
    quizzes = app.get(QuizzesService);
    attemptModel = app.get<Model<QuizAttempt>>(getModelToken(QuizAttempt.name));
    eventModel = app.get<Model<QuizEvent>>(getModelToken(QuizEvent.name));
    quizModel = app.get<Model<Quiz>>(getModelToken(Quiz.name));
    groupModel = app.get<Model<CompetitionGroup>>(getModelToken(CompetitionGroup.name));
    studentModel = app.get<Model<Student>>(getModelToken(Student.name));
    houseModel = app.get<Model<House>>(getModelToken(House.name));
    roundModel = app.get<Model<QuizRound>>(getModelToken(QuizRound.name));
  });

  afterAll(async () => { await app?.close(); });

  it('links a distinct written quiz, rejects cutoff ties, qualifies groups and synchronizes captain/team roster', async () => {
    await withSchoolId(new Types.ObjectId().toString(), async () => {
      const actorId = new Types.ObjectId();
      const studentIds = [new Types.ObjectId(), new Types.ObjectId(), new Types.ObjectId(), new Types.ObjectId(), new Types.ObjectId()];
      const groupA = await groupModel.create({ name: 'Pipeline Group A', createdBy: actorId, maxMembers: 2, applicants: [] });
      const groupB = await groupModel.create({ name: 'Pipeline Group B', createdBy: actorId, maxMembers: 2, applicants: [] });
      const selectionQuiz = await quizModel.create({
        title: 'Pipeline Written Selection',
        programmeType: 'competition_event',
        participationMode: 'individual',
        createdBy: actorId,
        questions: [{ questionId: new Types.ObjectId(), order: 1, marks: 100, negativeMarks: 0, text: 'Written response?', type: 'short_answer', correctAnswer: 'yes' }],
        totalMarks: 100,
        status: 'draft',
        approvalStatus: 'approved',
      });
      const event = await eventModel.create({
        schoolEventId: new Types.ObjectId(),
        name: 'Pipeline Group Competition',
        type: 'group',
        scope: 'school',
        participationMode: 'group',
        subject: 'General Knowledge',
        classRange: '4-10',
        difficulty: 'mixed',
        questionCount: 10,
        status: 'upcoming',
        scheduledAt: new Date('2027-01-02T04:15:00.000Z'),
        selectionScheduledAt: new Date('2027-01-01T04:15:00.000Z'),
        selectionQuestionCount: 1,
        selectionDurationMinutes: 30,
        selectionTotalMarks: 100,
        selectionPassMarks: 40,
        selectionMethod: 'overall_rank',
        groupCount: 2,
        membersPerGroup: 2,
        groupIds: [groupA._id, groupB._id],
        applicationsOpen: false,
        createdBy: actorId,
        organizerIds: [actorId],
        participants: studentIds.map((studentId, index) => ({
          name: `Pipeline Student ${index + 1}`,
          type: 'student',
          studentId,
          className: '5',
          section: 'A',
          status: 'registered',
          selectionScore: [90, 80, 60, 50, 50][index],
          selectionScoreRecorded: true,
          score: 0,
        })),
        rounds: [],
      });

      const linked = await events.linkSelectionQuiz(String(event._id), String(selectionQuiz._id), String(actorId), UserRole.ADMIN);
      expect(String(linked.selectionQuizId)).toBe(String(selectionQuiz._id));
      const linkedQuiz = await quizModel.findById(selectionQuiz._id).lean();
      expect(String(linkedQuiz?.eventId)).toBe(String(event._id));

      const competingEvent = await eventModel.create({
        schoolEventId: new Types.ObjectId(),
        name: 'Second Event Cannot Reuse Selection',
        type: 'classroom',
        scope: 'school',
        participationMode: 'individual',
        subject: 'General Knowledge',
        classRange: '5',
        difficulty: 'mixed',
        questionCount: 5,
        status: 'upcoming',
        scheduledAt: new Date('2027-01-03T04:15:00.000Z'),
        createdBy: actorId,
        organizerIds: [actorId],
        participants: [],
        rounds: [],
      });
      await expect(events.linkSelectionQuiz(String(competingEvent._id), String(selectionQuiz._id), String(actorId), UserRole.ADMIN))
        .rejects.toThrow('This quiz is already linked to another competition event');
      await expect(events.linkSelectionQuiz(String(event._id), 'not-an-object-id', String(actorId), UserRole.ADMIN))
        .rejects.toThrow('Invalid selection quiz ID');
      await eventModel.deleteOne({ _id: competingEvent._id });

      // Five candidates compete for four places across two groups. A tie straddling the capacity cutoff
      // must stop automatic qualification rather than silently discard a learner.
      event.capacity = 0;
      event.participants[3].selectionScore = 50;
      event.participants[4].selectionScore = 50;
      await event.save();
      await expect(events.randomizeGroups(String(event._id), String(actorId), UserRole.ADMIN))
        .rejects.toThrow('A tie exists at the group qualification cutoff');

      event.participants[4].selectionScore = 35;
      await event.save();
      const qualified = await events.randomizeGroups(String(event._id), String(actorId), UserRole.ADMIN);
      const selected = qualified.participants.filter((participant) => participant.status === 'selected');
      expect(selected).toHaveLength(4);
      expect(new Set(selected.map((participant) => participant.groupNumber)).size).toBe(2);

      const captain = selected[0];
      const captainIndex = qualified.participants.findIndex((participant) => String(participant.studentId) === String(captain.studentId));
      const updated = await events.updateParticipantStatus(String(event._id), captainIndex, {
        status: 'selected',
        isCaptain: true,
      }, String(actorId), UserRole.ADMIN);
      const captainGroupNumber = updated.participants[captainIndex].groupNumber!;
      const synchronizedGroup = await groupModel.findById(updated.groupIds[captainGroupNumber - 1]).lean();
      expect(String(synchronizedGroup?.captainId)).toBe(String(captain.studentId));
      expect(synchronizedGroup?.applicants.some((applicant) =>
        String(applicant.studentId) === String(captain.studentId) && applicant.isCaptain && applicant.status === 'selected',
      )).toBe(true);

      await eventModel.deleteOne({ _id: event._id });
      await quizModel.deleteOne({ _id: selectionQuiz._id });
      await groupModel.deleteMany({ _id: { $in: [groupA._id, groupB._id] } });
    });
  });

  it('submits real written attempts and synchronizes normalized marks before qualification', async () => {
    await withSchoolId(new Types.ObjectId().toString(), async () => {
      const actorId = new Types.ObjectId();
      const studentIds = Array.from({ length: 5 }, () => new Types.ObjectId());
      await studentModel.insertMany(studentIds.map((studentId, index) => ({
        _id: studentId,
        admissionNumber: `PIPELINE-${studentId.toString()}`,
        firstName: 'Attempt',
        lastName: `Candidate ${index + 1}`,
        status: 'active',
      })));
      const groupA = await groupModel.create({ name: 'Attempt Pipeline A', createdBy: actorId, maxMembers: 2, applicants: [] });
      const groupB = await groupModel.create({ name: 'Attempt Pipeline B', createdBy: actorId, maxMembers: 2, applicants: [] });
      const questionIds = Array.from({ length: 5 }, () => new Types.ObjectId());
      const event = await eventModel.create({
        schoolEventId: new Types.ObjectId(),
        name: 'Written Attempt Pipeline', type: 'group', scope: 'school', participationMode: 'group', competitionPath: 'with_selection',
        subject: 'General Knowledge', classRange: '4-10', difficulty: 'mixed', questionCount: 5,
        status: 'upcoming', scheduledAt: new Date('2027-02-02T04:15:00.000Z'),
        selectionTotalMarks: 100, selectionPassMarks: 20, selectionMethod: 'overall_rank',
        groupCount: 2, membersPerGroup: 2, groupIds: [groupA._id, groupB._id],
        applicationsOpen: false, createdBy: actorId, organizerIds: [actorId],
        participants: studentIds.map((studentId, index) => ({
          name: `Attempt Candidate ${index + 1}`, type: 'student', studentId,
          className: '5', section: 'A', status: 'registered', score: 0,
        })),
        rounds: [],
      });
      const writtenQuiz = await quizModel.create({
        title: 'Actual Written Selection Attempts', programmeType: 'competition_event',
        participationMode: 'individual', eventId: event._id, createdBy: actorId,
        questions: questionIds.map((questionId, index) => ({
          questionId, order: index + 1, marks: 20, negativeMarks: 0,
          text: `Written item ${index + 1}`, type: 'short_answer', correctAnswer: 'yes',
        })),
        totalMarks: 100, status: 'draft', approvalStatus: 'approved',
      });
      const linked = await events.linkSelectionQuiz(String(event._id), String(writtenQuiz._id), String(actorId), UserRole.ADMIN);
      expect(String(linked.selectionQuizId)).toBe(String(writtenQuiz._id));

      const attempts = await Promise.all(studentIds.map((studentId, index) => attemptModel.create({
        quizId: writtenQuiz._id, participantType: 'student', studentId,
        participantName: `Attempt Candidate ${index + 1}`, status: 'registered', maxScore: 100,
      })));
      await quizzes.start(String(writtenQuiz._id), String(actorId), UserRole.ADMIN);

      // Candidate totals: 100, 80, 60, 40 and 20. Answers are submitted through
      // the production scoring service; syncScoresToEvent runs on each submission.
      const correctCounts = [5, 4, 3, 2, 1];
      for (let candidateIndex = 0; candidateIndex < attempts.length; candidateIndex += 1) {
        for (let questionIndex = 0; questionIndex < questionIds.length; questionIndex += 1) {
          await quizzes.submitAnswer(String(writtenQuiz._id), {
            attemptId: String(attempts[candidateIndex]._id),
            questionId: String(questionIds[questionIndex]),
            answer: questionIndex < correctCounts[candidateIndex] ? 'yes' : 'no',
          }, String(actorId), UserRole.ADMIN);
        }
        await quizzes.finishAttempt(String(writtenQuiz._id), {
          attemptId: String(attempts[candidateIndex]._id),
        }, String(actorId), UserRole.ADMIN);
      }

      const synchronized = await eventModel.findById(event._id).lean();
      expect(synchronized?.participants.map((participant) => participant.selectionScore))
        .toEqual([100, 80, 60, 40, 20]);
      expect(synchronized?.participants.every((participant) => participant.selectionScoreRecorded)).toBe(true);

      // A linked event must not create its final quiz until the organizer confirms
      // the roster, even though written marks have already synchronized.
      await expect(quizzes.create({
        title: 'Premature Final Quiz',
        programmeType: 'competition_event',
        eventId: String(event._id),
        questions: [],
      } as never, String(actorId), UserRole.ADMIN, 'isolated-school'))
        .rejects.toThrow('Confirm the written-selection qualification roster');

      const qualified = await events.randomizeGroups(String(event._id), String(actorId), UserRole.ADMIN);
      const selected = qualified.participants.filter((participant) => participant.status === 'selected');
      expect(selected).toHaveLength(4);
      expect(new Set(selected.map((participant) => participant.groupNumber)).size).toBe(2);

      const confirmed = await events.confirmQualification(String(event._id), String(actorId), UserRole.ADMIN);
      expect(confirmed.qualificationConfirmed).toBe(true);
      const finalQuiz = await quizzes.create({
        title: 'Confirmed Group Final Quiz',
        programmeType: 'competition_event',
        eventId: String(event._id),
        questions: [],
      } as never, String(actorId), UserRole.ADMIN, 'isolated-school');
      expect(finalQuiz.participationMode).toBe('group');
      expect(finalQuiz.eventGroups).toHaveLength(2);
      expect(finalQuiz.eventGroups.map((group) => group.studentIds.length)).toEqual([2, 2]);

      // Any organizer adjustment to written marks invalidates the approval and
      // closes the final-quiz creation gate again.
      await events.updateScore(String(event._id), 0, { score: 99 }, String(actorId), UserRole.ADMIN);
      const invalidated = await eventModel.findById(event._id).lean();
      expect(invalidated?.qualificationConfirmed).toBe(false);
      await expect(quizzes.create({
        title: 'Final Quiz After Roster Change',
        programmeType: 'competition_event',
        eventId: String(event._id),
        questions: [],
      } as never, String(actorId), UserRole.ADMIN, 'isolated-school'))
        .rejects.toThrow('Confirm the written-selection qualification roster');

      await attemptModel.deleteMany({ quizId: writtenQuiz._id });
      await quizModel.deleteOne({ _id: finalQuiz._id });
      await eventModel.deleteOne({ _id: event._id });
      await quizModel.deleteOne({ _id: writtenQuiz._id });
      await groupModel.deleteMany({ _id: { $in: [groupA._id, groupB._id] } });
      await studentModel.deleteMany({ _id: { $in: studentIds } });
    });
  });


  it('transfers qualified rosters into final individual, group and house quizzes and runs the group live pipeline', async () => {
    const schoolId = new Types.ObjectId().toString();
    await withSchoolId(schoolId, async () => {
      const actorId = new Types.ObjectId();
      const students = await studentModel.create(Array.from({ length: 6 }, (_, index) => ({
        admissionNumber: `PIPE-FINAL-${index + 1}`,
        firstName: `Final`, lastName: `Candidate${index + 1}`,
        status: 'active',
      })));
      const ids = students.map((student) => student._id);
      const groupA = await groupModel.create({ name: 'Final Pipeline Group A', createdBy: actorId, maxMembers: 2, applicants: [] });
      const groupB = await groupModel.create({ name: 'Final Pipeline Group B', createdBy: actorId, maxMembers: 2, applicants: [] });
      const house = await houseModel.create({ name: 'Pipeline House', color: 'red', isActive: true });

      const groupEvent = await eventModel.create({
        schoolEventId: new Types.ObjectId(),
        name: 'Final Group Pipeline', type: 'group', scope: 'school', participationMode: 'group', competitionPath: 'with_selection', qualificationConfirmed: true,
        subject: 'General Knowledge', classRange: '4-10', difficulty: 'mixed', questionCount: 2,
        status: 'upcoming', scheduledAt: new Date('2027-03-02T04:15:00.000Z'),
        selectionTotalMarks: 100, selectionPassMarks: 0, selectionMethod: 'overall_rank',
        groupCount: 2, membersPerGroup: 2, groupIds: [groupA._id, groupB._id],
        applicationsOpen: false, createdBy: actorId, organizerIds: [actorId],
        participants: ids.slice(0, 4).map((studentId, index) => ({
          name: `Final Candidate${index + 1}`, type: 'student', studentId,
          status: 'selected', selectionScore: 90 - index, selectionScoreRecorded: true,
          groupNumber: index < 2 ? 1 : 2, isCaptain: index === 0 || index === 2, score: 0,
        })),
        rounds: [],
      });

      const individualEvent = await eventModel.create({
        schoolEventId: new Types.ObjectId(),
        name: 'Final Individual Pipeline', type: 'classroom', scope: 'school', participationMode: 'individual', competitionPath: 'with_selection', qualificationConfirmed: true,
        subject: 'General Knowledge', classRange: '4-10', difficulty: 'mixed', questionCount: 1,
        status: 'upcoming', scheduledAt: new Date('2027-03-02T04:15:00.000Z'),
        capacity: 2, applicationsOpen: false, createdBy: actorId, organizerIds: [actorId],
        participants: ids.slice(0, 2).map((studentId, index) => ({
          name: `Final Candidate${index + 1}`, type: 'student', studentId, status: 'selected',
          selectionScore: 90 - index, selectionScoreRecorded: true, score: 0,
        })), rounds: [],
      });

      const houseEvent = await eventModel.create({
        schoolEventId: new Types.ObjectId(),
        name: 'Final House Pipeline', type: 'house', scope: 'school', participationMode: 'house', competitionPath: 'with_selection', qualificationConfirmed: true,
        subject: 'General Knowledge', classRange: '4-10', difficulty: 'mixed', questionCount: 1,
        status: 'upcoming', scheduledAt: new Date('2027-03-02T04:15:00.000Z'),
        houseIds: [house._id], applicationsOpen: false, createdBy: actorId, organizerIds: [actorId],
        participants: ids.slice(0, 2).map((studentId, index) => ({
          name: `Final Candidate${index + 1}`, type: 'student', studentId, houseId: house._id,
          status: 'selected', selectionScore: 90 - index, selectionScoreRecorded: true,
          isCaptain: index === 0, score: 0,
        })), rounds: [],
      });

      const finalQuestionId = new Types.ObjectId();
      const createFinal = async (title: string, eventId: Types.ObjectId) => {
        const created = await quizzes.create({
          title, programmeType: 'competition_event', eventId: String(eventId),
          questions: [],
        } as never, String(actorId), UserRole.ADMIN, 'isolated-school');
        created.questions = [{
          questionId: finalQuestionId, order: 1, marks: 10, negativeMarks: 0,
          text: 'Final live question?', type: 'short_answer', correctAnswer: 'yes',
        }];
        created.totalMarks = 10;
        await created.save();
        return created;
      };

      const individualQuiz = await createFinal('Transferred Individual Final', individualEvent._id);
      expect(individualQuiz.participationMode).toBe('individual');
      expect(individualQuiz.candidateStudentIds.map(String)).toEqual(ids.slice(0, 2).map(String));

      const groupQuiz = await createFinal('Transferred Group Final', groupEvent._id);
      expect(groupQuiz.participationMode).toBe('group');
      expect(groupQuiz.eventGroups).toHaveLength(2);
      expect(groupQuiz.eventGroups.map((group) => group.studentIds.length)).toEqual([2, 2]);
      expect(groupQuiz.eventGroups.map((group) => String(group.captainStudentId)))
        .toEqual([String(ids[0]), String(ids[2])]);

      const houseQuiz = await createFinal('Transferred House Final', houseEvent._id);
      expect(houseQuiz.participationMode).toBe('house');
      expect(houseQuiz.eventHouses).toHaveLength(1);
      expect(houseQuiz.eventHouses[0].studentIds.map(String)).toEqual(ids.slice(0, 2).map(String));
      expect(String(houseQuiz.eventHouses[0].captainStudentId)).toBe(String(ids[0]));

      // Start group final through the live service: team attempts are created from
      // the transferred roster and the selected captains are attached to attempts.
      const firstMainId = new Types.ObjectId();
      const reserveId = new Types.ObjectId();
      const nextId = new Types.ObjectId();
      groupQuiz.questions = [];
      await groupQuiz.save();
      const firstBank = await quizModel.create({
        title: 'Transferred Group Main Bank', programmeType: 'competition_event', participationMode: 'individual',
        createdBy: actorId, questions: [
          { questionId: firstMainId, order: 1, marks: 1, negativeMarks: 0, text: 'Main question?', type: 'short_answer', correctAnswer: 'yes' },
          { questionId: reserveId, order: 2, marks: 1, negativeMarks: 0, text: 'Reserve question?', type: 'short_answer', correctAnswer: 'yes' },
        ], totalMarks: 2, status: 'draft', approvalStatus: 'approved',
      });
      const nextBank = await quizModel.create({
        title: 'Transferred Group Next Bank', programmeType: 'competition_event', participationMode: 'individual',
        createdBy: actorId, questions: [
          { questionId: nextId, order: 1, marks: 1, negativeMarks: 0, text: 'Next round question?', type: 'short_answer', correctAnswer: 'yes' },
        ], totalMarks: 1, status: 'draft', approvalStatus: 'approved',
      });
      const opening = await roundModel.create({
        programmeQuizId: groupQuiz._id, name: 'Opening Round', order: 1, format: 'standard_qa',
        status: 'draft', questionCount: 1, questionQuizId: firstBank._id, questionIds: [firstMainId],
        reserveQuestionIds: [reserveId], reserveQuestions: [{
          questionId: reserveId, order: 2, marks: 10, negativeMarks: 0,
          text: 'Reserve question?', type: 'short_answer', correctAnswer: 'yes',
        }], correctPoints: 10, timeLimitSeconds: 20, allowPass: false,
      });
      const finalRound = await roundModel.create({
        programmeQuizId: groupQuiz._id, name: 'Final Round', order: 2, format: 'rapid_fire',
        status: 'scheduled', questionCount: 1, questionQuizId: nextBank._id, questionIds: [nextId],
        correctPoints: 20, timeLimitSeconds: 15, allowPass: false,
      });
      const live = await quizzes.start(String(groupQuiz._id), String(actorId), UserRole.ADMIN);
      const teamAttempts = await attemptModel.find({ quizId: groupQuiz._id }).sort({ createdAt: 1 }).lean();
      expect(live.status).toBe('live');
      expect(teamAttempts).toHaveLength(2);
      expect(teamAttempts.every((attempt) => attempt.participantType === 'group')).toBe(true);
      expect(teamAttempts.map((attempt) => attempt.participantName).sort()).toEqual(
        groupQuiz.eventGroups.map((group) => group.name).sort(),
      );

      await quizzes.submitAnswer(String(groupQuiz._id), {
        attemptId: String(teamAttempts[0]._id), questionId: String(firstMainId), answer: 'yes',
      }, String(actorId), UserRole.ADMIN);
      const scored = await attemptModel.findById(teamAttempts[0]._id).lean();
      expect(scored?.totalScore).toBe(10);
      const afterReserve = await quizzes.nextQuestion(String(groupQuiz._id), String(actorId), UserRole.ADMIN);
      expect(afterReserve.questions.at(-1)?.text).toBe('Reserve question?');
      const afterNextRound = await quizzes.nextQuestion(String(groupQuiz._id), String(actorId), UserRole.ADMIN);
      expect(afterNextRound.questions[0].text).toBe('Next round question?');
      expect(String(afterNextRound.liveState.activeRoundId)).toBe(String(finalRound._id));
      expect((await roundModel.findById(opening._id).lean())?.status).toBe('completed');

      await attemptModel.deleteMany({ quizId: { $in: [individualQuiz._id, groupQuiz._id, houseQuiz._id] } });
      await roundModel.deleteMany({ programmeQuizId: groupQuiz._id });
      await quizModel.deleteMany({ _id: { $in: [individualQuiz._id, groupQuiz._id, houseQuiz._id, firstBank._id, nextBank._id] } });
      await eventModel.deleteMany({ _id: { $in: [groupEvent._id, individualEvent._id, houseEvent._id] } });
      await groupModel.deleteMany({ _id: { $in: [groupA._id, groupB._id] } });
      await houseModel.deleteOne({ _id: house._id });
      await studentModel.deleteMany({ _id: { $in: ids } });
    });
  });

});
