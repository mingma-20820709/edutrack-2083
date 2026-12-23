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
      await expect(events.linkSelectionQuiz(String(event._id), 'not-an-object-id', String(actorId), UserRole.ADMIN))
        .rejects.toThrow('Invalid selection quiz ID');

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
      const groupA = await groupModel.create({ name: 'Attempt Pipeline A', createdBy: actorId, maxMembers: 2, applicants: [] });
      const groupB = await groupModel.create({ name: 'Attempt Pipeline B', createdBy: actorId, maxMembers: 2, applicants: [] });
      const questionIds = Array.from({ length: 5 }, () => new Types.ObjectId());
      const event = await eventModel.create({
        name: 'Written Attempt Pipeline', type: 'group', scope: 'school', participationMode: 'group',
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

      const qualified = await events.randomizeGroups(String(event._id), String(actorId), UserRole.ADMIN);
      const selected = qualified.participants.filter((participant) => participant.status === 'selected');
      expect(selected).toHaveLength(4);
      expect(new Set(selected.map((participant) => participant.groupNumber)).size).toBe(2);

      await attemptModel.deleteMany({ quizId: writtenQuiz._id });
      await eventModel.deleteOne({ _id: event._id });
      await quizModel.deleteOne({ _id: writtenQuiz._id });
      await groupModel.deleteMany({ _id: { $in: [groupA._id, groupB._id] } });
    });
  });

});
