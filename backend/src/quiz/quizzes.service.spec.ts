import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { Types } from 'mongoose';
import type { Model } from 'mongoose';
import { UserRole } from '../users/schemas/user.schema.js';
import { QuizService } from './quiz.service.js';
import { QuizzesService } from './quizzes.service.js';
import { Question } from './schemas/question.schema.js';
import { SharedAcademicQuestion } from './schemas/shared-academic-question.schema.js';
import { Quiz } from './schemas/quiz.schema.js';
import { QuizAttempt } from './schemas/quiz-attempt.schema.js';
import type { AcademicManagementService } from '../academic-management/academic-management.service.js';
import type { Student } from '../students/schemas/student.schema.js';
import type { ParentStudent } from '../parent-students/schemas/parent-student.schema.js';
import type { SchoolClass } from '../classes/schemas/class.schema.js';
import type { House } from '../houses/schemas/house.schema.js';
import type { CompetitionGroup } from '../houses/schemas/competition-group.schema.js';
import type { QuizEvent } from './schemas/quiz-event.schema.js';

describe('QuizService & QuizzesService', () => {
  const schoolId = new Types.ObjectId().toString();
  const userId = new Types.ObjectId().toString();
  const classId = new Types.ObjectId().toString();
  const subjectId = new Types.ObjectId().toString();
  const periodId = new Types.ObjectId().toString();
  const yearId = new Types.ObjectId().toString();

  const sharedQuestionModel = { find: vi.fn(), findById: vi.fn() };
  const gkQuestionModel = { find: vi.fn(), findById: vi.fn() };
  const questionModel = {
    findOne: vi.fn(),
    find: vi.fn(),
    countDocuments: vi.fn(),
  };
  const quizModel = {
    create: vi.fn(),
    findById: vi.fn(),
    find: vi.fn(),
    countDocuments: vi.fn(),
    updateOne: vi.fn(),
  };
  const quizRoundModel = { create: vi.fn(), find: vi.fn(), findById: vi.fn(), findOne: vi.fn(), countDocuments: vi.fn(), updateOne: vi.fn().mockResolvedValue({ modifiedCount: 1 }) };
  const attemptModel = {
    create: vi.fn(),
    findOne: vi.fn(),
    find: vi.fn(),
    findById: vi.fn(),
    deleteMany: vi.fn(),
    aggregate: vi.fn(),
    countDocuments: vi.fn(),
  };
  const studentModel = { findOne: vi.fn(), findById: vi.fn(), find: vi.fn() };
  const parentStudentModel = { find: vi.fn() };
  const classModel = { findById: vi.fn() };
  const houseModel = { find: vi.fn(), findById: vi.fn() };
  const groupModel = { find: vi.fn(), findById: vi.fn() };
  const eventModel = { findById: vi.fn(), find: vi.fn() };
  const academicManagement = { findMyTimetables: vi.fn(), findTeacherQuestionScope: vi.fn() };

  let quizService: QuizService;
  let quizzesService: QuizzesService;

  beforeEach(() => {
    vi.clearAllMocks();
    quizService = new QuizService(
      questionModel as unknown as Model<Question>,
      sharedQuestionModel as unknown as Model<SharedAcademicQuestion>,
      academicManagement as unknown as AcademicManagementService,
    );
    quizzesService = new QuizzesService(
      quizModel as unknown as Model<Quiz>,
      quizRoundModel as unknown as Model<import('./schemas/quiz-round.schema.js').QuizRound>,
      attemptModel as unknown as Model<QuizAttempt>,
      questionModel as unknown as Model<Question>,
      sharedQuestionModel as unknown as Model<import('./schemas/shared-academic-question.schema.js').SharedAcademicQuestion>,
      gkQuestionModel as unknown as Model<import('../gk/schemas/gk-question.schema.js').GkQuestion>,
      studentModel as unknown as Model<Student>,
      parentStudentModel as unknown as Model<ParentStudent>,
      classModel as unknown as Model<SchoolClass>,
      houseModel as unknown as Model<House>,
      groupModel as unknown as Model<CompetitionGroup>,
      eventModel as unknown as Model<QuizEvent>,
      academicManagement as unknown as AcademicManagementService,
    );
  });

  it('auto-picks only verified and approved Independent GK questions', async () => {
    const candidate = {
      _id: new Types.ObjectId(),
      scope: 'global',
      status: 'approved',
      verificationStatus: 'verified',
      text: 'Which city is the capital of Nepal?',
      type: 'mcq',
      options: [
        { text: 'Kathmandu', isCorrect: true },
        { text: 'Pokhara', isCorrect: false },
      ],
      correctAnswer: 'Kathmandu',
      difficulty: 'easy',
      compatibleRoundFormats: [],
    };
    gkQuestionModel.find.mockReturnValue({
      limit: vi.fn().mockReturnValue({
        lean: vi.fn().mockResolvedValue([candidate]),
      }),
    });

    const build = (quizzesService as unknown as {
      buildIndependentGkQuizQuestions: (...args: unknown[]) => Promise<unknown[]>;
    }).buildIndependentGkQuizQuestions.bind(quizzesService);

    const questions = await build(undefined, { count: 1 }, 10, []);

    expect(gkQuestionModel.find).toHaveBeenCalledWith(expect.objectContaining({
      scope: 'global',
      status: 'approved',
      verificationStatus: 'verified',
    }));
    expect(questions).toHaveLength(1);
  });

  it('rejects manually selected Independent GK questions incompatible with the round format', async () => {
    const questionId = new Types.ObjectId();
    gkQuestionModel.find.mockReturnValue({
      lean: vi.fn().mockResolvedValue([{
        _id: questionId,
        scope: 'global',
        status: 'approved',
        verificationStatus: 'verified',
        validFrom: undefined,
        validUntil: undefined,
        compatibleRoundFormats: ['rapid_fire'],
        type: 'mcq',
        text: 'Question?',
        correctAnswer: 'Answer',
      }]),
    });
    const build = (quizzesService as unknown as {
      buildIndependentGkQuizQuestions: (...args: unknown[]) => Promise<unknown[]>;
    }).buildIndependentGkQuizQuestions.bind(quizzesService);

    await expect(build([{ questionId: questionId.toString() }], undefined, 10, [], 'standard_qa'))
      .rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects automatic GK type filters that conflict with the round format', async () => {
    const build = (quizzesService as unknown as {
      buildIndependentGkQuizQuestions: (...args: unknown[]) => Promise<unknown[]>;
    }).buildIndependentGkQuizQuestions.bind(quizzesService);

    await expect(build(undefined, { count: 1, types: ['mcq'] }, 10, ['short_answer'], 'written'))
      .rejects.toBeInstanceOf(BadRequestException);
    expect(gkQuestionModel.find).not.toHaveBeenCalled();
  });

  it('rejects manually selected GK question types outside the round type allowlist', async () => {
    const questionId = new Types.ObjectId();
    gkQuestionModel.find.mockReturnValue({
      lean: vi.fn().mockResolvedValue([{
        _id: questionId,
        scope: 'global',
        status: 'approved',
        verificationStatus: 'verified',
        validFrom: undefined,
        validUntil: undefined,
        compatibleRoundFormats: [],
        type: 'mcq',
        text: 'Question?',
        correctAnswer: 'Answer',
      }]),
    });
    const build = (quizzesService as unknown as {
      buildIndependentGkQuizQuestions: (...args: unknown[]) => Promise<unknown[]>;
    }).buildIndependentGkQuizQuestions.bind(quizzesService);

    await expect(build([{ questionId: questionId.toString() }], undefined, 10, ['short_answer']))
      .rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects duplicate Independent GK question IDs in manual round selection', async () => {
    const questionId = new Types.ObjectId().toString();
    const build = (quizzesService as unknown as {
      buildIndependentGkQuizQuestions: (...args: unknown[]) => Promise<unknown[]>;
    }).buildIndependentGkQuizQuestions.bind(quizzesService);

    await expect(build([
      { questionId },
      { questionId },
    ], undefined, 10, [])).rejects.toBeInstanceOf(BadRequestException);
    expect(gkQuestionModel.find).not.toHaveBeenCalled();
  });

  it('uses score, correct answers, fewer wrong answers and submission time as ranking tie-breakers', async () => {
    const quizId = new Types.ObjectId();
    const attempts = [
      { totalScore: 80, correctCount: 8, wrongCount: 1, submittedAt: new Date('2026-12-21T10:02:00Z'), startedAt: new Date('2026-12-21T10:00:00Z'), rank: 0, save: vi.fn() },
      { totalScore: 80, correctCount: 8, wrongCount: 1, submittedAt: new Date('2026-12-21T10:05:00Z'), startedAt: new Date('2026-12-21T10:00:00Z'), rank: 0, save: vi.fn() },
      { totalScore: 80, correctCount: 7, wrongCount: 2, submittedAt: new Date('2026-12-21T10:03:00Z'), startedAt: new Date('2026-12-21T10:00:00Z'), rank: 0, save: vi.fn() },
    ];
    attemptModel.find.mockReturnValue({
      sort: vi.fn().mockResolvedValue(attempts),
    });

    await (quizzesService as unknown as { recomputeRanks: (id: Types.ObjectId) => Promise<void> })['recomputeRanks'](quizId);

    expect(attempts[0].rank).toBe(1);
    expect(attempts[1].rank).toBe(2);
    expect(attempts[2].rank).toBe(3);
    attempts.forEach((attempt) => expect(attempt.save).toHaveBeenCalledOnce());
  });

  it('advances to the next round using its actual order without replaying it', async () => {
    const quizId = new Types.ObjectId();
    const firstRoundId = new Types.ObjectId();
    const secondRoundId = new Types.ObjectId();
    const questionId = new Types.ObjectId();
    const participantIds = [new Types.ObjectId(), new Types.ObjectId()];
    const currentRound = { _id: firstRoundId, status: 'live' };
    const nextRound = {
      _id: secondRoundId,
      name: 'Final',
      order: 3,
      status: 'scheduled',
      questionCount: 0,
      correctPoints: 10,
      wrongPenalty: 0,
      timeLimitSeconds: 25,
      timeBonusPoints: 0,
      negativeMarkingEnabled: false,
      allowPass: false,
      allowSteal: false,
      passPoints: 5,
      maxPassesPerQuestion: 0,
      rotationType: 'unidirectional',
    };
    const quiz = {
      _id: quizId,
      status: 'live',
      programmeType: 'competition_event',
      createdBy: new Types.ObjectId(userId),
      organizerIds: [],
      questions: [{
        questionId,
        order: 1,
        marks: 10,
        negativeMarks: 0,
        timeLimitSeconds: 25,
        text: 'Final question?',
        type: 'short_answer',
        correctAnswer: 'Yes',
      }],
      totalMarks: 30,
      perQuestionSeconds: 30,
      rotationType: 'unidirectional',
      liveState: {
        currentQuestionIndex: 0,
        activeParticipantIndex: 0,
        rotationDirection: 1 as const,
        activeRoundId: firstRoundId,
        activeRoundIndex: 1,
      },
      save: vi.fn().mockImplementation(function (this: unknown) { return Promise.resolve(this); }),
    };
    quizModel.findById.mockResolvedValue(quiz);
    quizRoundModel.findById.mockResolvedValue(currentRound);
    quizRoundModel.findOne.mockReturnValue({ sort: vi.fn().mockResolvedValue(nextRound) });
    attemptModel.find.mockReturnValue({
      sort: vi.fn().mockReturnValue({
        select: vi.fn().mockReturnValue({
          lean: vi.fn().mockResolvedValue(participantIds.map((_id) => ({ _id }))),
        }),
      }),
    });

    await quizzesService.nextQuestion(quizId.toString(), userId, UserRole.ADMIN);

    expect(quiz.liveState.activeRoundId).toBe(secondRoundId);
    expect(quiz.liveState.activeRoundIndex).toBe(3);
    expect(quiz.liveState.currentQuestionIndex).toBe(0);
    expect(quizRoundModel.findOne).toHaveBeenCalledWith(expect.objectContaining({
      order: { $gt: 1 },
      status: { $nin: ['cancelled', 'completed'] },
    }));
  });

  it('promotes one reserve question after the active round main questions are exhausted', async () => {
    const quizId = new Types.ObjectId();
    const roundId = new Types.ObjectId();
    const reserveQuestionId = new Types.ObjectId();
    const reserveQuestion = {
      questionId: reserveQuestionId,
      order: 2,
      marks: 10,
      negativeMarks: 0,
      text: 'Reserve question?',
      type: 'short_answer',
      correctAnswer: 'Reserve answer',
    };
    const round = {
      _id: roundId,
      status: 'live',
      rotationType: 'unidirectional',
      reserveQuestions: [reserveQuestion],
      reserveQuestionIds: [reserveQuestionId],
      save: vi.fn().mockResolvedValue(undefined),
    };
    const quiz = {
      _id: quizId,
      status: 'live',
      rotationType: 'unidirectional',
      questions: [{
        questionId: new Types.ObjectId(),
        order: 1,
        marks: 10,
        negativeMarks: 0,
        text: 'Main question?',
        type: 'short_answer',
        correctAnswer: 'Main answer',
      }],
      liveState: {
        currentQuestionIndex: 0,
        activeParticipantIndex: 0,
        rotationDirection: 1 as const,
        activeRoundId: roundId,
        activeRoundIndex: 1,
      },
      save: vi.fn().mockImplementation(function (this: unknown) { return Promise.resolve(this); }),
    };
    quizModel.findById.mockResolvedValue(quiz);
    quizRoundModel.findById.mockResolvedValue(round);
    attemptModel.find.mockReturnValue({
      sort: vi.fn().mockReturnThis(),
      select: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue([{ _id: new Types.ObjectId() }]),
    });

    await quizzesService.nextQuestion(quizId.toString(), userId, UserRole.ADMIN);

    expect(quiz.questions).toHaveLength(2);
    expect(quiz.questions[1].text).toBe('Reserve question?');
    expect(quiz.liveState.currentQuestionIndex).toBe(1);
    expect(round.reserveQuestions).toHaveLength(0);
    expect(round.reserveQuestionIds).toHaveLength(0);
    expect(round.save).toHaveBeenCalledOnce();
    expect(quiz.save).toHaveBeenCalledOnce();
  });

  it('synchronizes written selection quiz marks to selection scores, not final event scores', async () => {
    const eventId = new Types.ObjectId();
    const quizId = new Types.ObjectId();
    const studentId = new Types.ObjectId();
    const event = {
      _id: eventId,
      selectionQuizId: quizId,
      selectionTotalMarks: 100,
      participants: [{
        studentId,
        name: 'Selection Candidate',
        selectionScore: 0,
        selectionScoreRecorded: false,
        score: 7,
      }],
      save: vi.fn().mockResolvedValue(undefined),
    };
    eventModel.findById.mockResolvedValue(event);
    attemptModel.find.mockReturnValue({
      lean: vi.fn().mockResolvedValue([{
        studentId,
        participantName: 'Selection Candidate',
        totalScore: 8,
      }]),
    });
    const quiz = {
      _id: quizId,
      eventId,
      totalMarks: 10,
    };

    await (quizzesService as unknown as {
      syncScoresToEvent: (value: typeof quiz) => Promise<void>;
    })['syncScoresToEvent'](quiz);

    expect(event.participants[0].selectionScore).toBe(80);
    expect(event.participants[0].selectionScoreRecorded).toBe(true);
    expect(event.participants[0].score).toBe(7);
    expect(event.save).toHaveBeenCalledOnce();
  });

  it('rejects skipping a draft round directly to completed', async () => {
    const quizId = new Types.ObjectId();
    const roundId = new Types.ObjectId();
    quizModel.findById.mockResolvedValue({
      _id: quizId,
      programmeType: 'competition_event',
      eventId: undefined,
      createdBy: new Types.ObjectId(userId),
    });
    quizRoundModel.findOne.mockResolvedValue({
      _id: roundId,
      programmeQuizId: quizId,
      status: 'draft',
      questionCategoryMode: 'mixed',
      questionCategories: [],
      allowPass: false,
      allowSteal: false,
      negativeMarkingEnabled: false,
      wrongPenalty: 0,
      save: vi.fn(),
    });

    await expect(quizzesService.updateRound(
      quizId.toString(),
      roundId.toString(),
      { status: 'completed' },
      userId,
      UserRole.ADMIN,
    )).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects round question IDs that are not in the selected question set', async () => {
    const quizId = new Types.ObjectId();
    const allowedQuestionId = new Types.ObjectId();
    const unrelatedQuestionId = new Types.ObjectId();
    quizModel.findById.mockResolvedValue({
      _id: quizId,
      programmeType: 'competition_event',
      createdBy: new Types.ObjectId(userId),
      questions: [{ questionId: allowedQuestionId }],
    });

    await expect(quizzesService.createRound(
      quizId.toString(),
      { name: 'Invalid selection', questionIds: [unrelatedQuestionId.toString()] },
      userId,
      UserRole.ADMIN,
    )).rejects.toBeInstanceOf(BadRequestException);
    expect(quizRoundModel.create).not.toHaveBeenCalled();
  });

  it('rejects round stealing when pass mechanics are disabled', async () => {
    const quizId = new Types.ObjectId();
    quizModel.findById.mockResolvedValue({
      _id: quizId,
      programmeType: 'competition_event',
      eventId: undefined,
      createdBy: new Types.ObjectId(userId),
    });

    await expect(quizzesService.createRound(
      quizId.toString(),
      { name: 'Steal round', allowPass: false, allowSteal: true },
      userId,
      UserRole.ADMIN,
    )).rejects.toBeInstanceOf(BadRequestException);
    expect(quizRoundModel.create).not.toHaveBeenCalled();
  });

  it('loads a round-specific question set and applies its scoring configuration', async () => {
    const sourceQuizId = new Types.ObjectId();
    const sourceQuestions = [
      { questionId: new Types.ObjectId(), order: 1, marks: 1, text: 'Question A', type: 'short_answer', correctAnswer: 'A' },
      { questionId: new Types.ObjectId(), order: 2, marks: 1, text: 'Question B', type: 'short_answer', correctAnswer: 'B' },
    ];
    quizModel.findById.mockReturnValue({
      select: vi.fn().mockReturnValue({
        lean: vi.fn().mockResolvedValue({ questions: sourceQuestions }),
      }),
    });
    const round = {
      _id: new Types.ObjectId(),
      name: 'Rapid Fire',
      questionQuizId: sourceQuizId,
      questionIds: [sourceQuestions[1].questionId],
      questionCount: 1,
      correctPoints: 15,
      wrongPenalty: 2,
      timeLimitSeconds: 20,
      negativeMarkingEnabled: true,
      allowPass: true,
      allowSteal: true,
      passPoints: 5,
      maxPassesPerQuestion: 2,
      rotationType: 'bidirectional',
      timeBonusPoints: 3,
      status: 'draft',
      save: vi.fn().mockResolvedValue(undefined),
    };
    const programme = {
      questions: [],
      totalMarks: 0,
      correctPoints: 10,
      passPoints: 5,
      maxPassesPerQuestion: 0,
      allowPass: false,
      allowSteal: false,
      rotationType: 'unidirectional',
      negativeMarkingEnabled: false,
      timeBonusPoints: 0,
    };

    await (quizzesService as unknown as {
      activateRoundQuestionSet: (quiz: Quiz, selectedRound: typeof round) => Promise<void>;
    })['activateRoundQuestionSet'](programme as Quiz, round);

    expect(programme.questions).toHaveLength(1);
    expect(programme.questions[0].text).toBe('Question B');
    expect(programme.questions[0].marks).toBe(15);
    expect(programme.questions[0].negativeMarks).toBe(2);
    expect(programme.questions[0].timeLimitSeconds).toBe(20);
    expect(programme.allowSteal).toBe(true);
    expect(programme.maxPassesPerQuestion).toBe(2);
    expect(programme.timeBonusPoints).toBe(3);
    expect(round.status).toBe('live');
  });

  it('locks the first accepted buzzer press and rejects later presses', async () => {
    const quizId = new Types.ObjectId();
    const attemptId = new Types.ObjectId();
    const questionId = new Types.ObjectId();
    const quiz = {
      _id: quizId,
      status: 'live',
      roundFormat: 'buzzer',
      liveState: { currentQuestionIndex: 0, buzzedAttemptId: undefined as Types.ObjectId | undefined, buzzedAt: undefined as Date | undefined },
      questions: [{ questionId }],
      save: vi.fn().mockResolvedValue(undefined),
    };
    const attempt = {
      _id: attemptId,
      userId: new Types.ObjectId(userId),
      status: 'in_progress',
      participantName: 'Test Captain',
      answers: [],
    };
    quizModel.findById.mockResolvedValue(quiz);
    quizModel.updateOne.mockResolvedValueOnce({ modifiedCount: 1 }).mockResolvedValueOnce({ modifiedCount: 0 });
    attemptModel.findOne.mockResolvedValue(attempt);
    attemptModel.find.mockReturnValue({
      sort: vi.fn().mockReturnThis(),
      select: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue([{ _id: new Types.ObjectId() }, { _id: attemptId }]),
    });

    const accepted = await quizzesService.buzz(
      quizId.toString(),
      attemptId.toString(),
      userId,
      UserRole.STUDENT,
    );
    expect(accepted.accepted).toBe(true);
    expect(quizModel.updateOne).toHaveBeenCalledWith(expect.objectContaining({ status: 'live' }), expect.objectContaining({ $set: expect.objectContaining({ 'liveState.buzzedAttemptId': attemptId, 'liveState.activeParticipantIndex': 1 }) }));

    await expect(quizzesService.buzz(
      quizId.toString(),
      attemptId.toString(),
      userId,
      UserRole.STUDENT,
    )).rejects.toBeInstanceOf(BadRequestException);
  });

  it('copies legacy event rounds idempotently without deleting the original event data', async () => {
    const eventId = new Types.ObjectId();
    const roundQuizId = new Types.ObjectId();
    const legacyRound = {
      name: 'Rapid Fire',
      status: 'scheduled',
      format: 'rapid_fire',
      questionFormat: 'mixed',
      answerMode: 'direct',
      correctPoints: 10,
      passPoints: 5,
      allowPass: true,
      quizId: roundQuizId,
    };
    eventModel.find.mockReturnValue({
      lean: vi.fn().mockResolvedValue([{ _id: eventId, rounds: [legacyRound] }]),
    });
    const programmeQuiz = {
      _id: roundQuizId,
      eventId,
    };
    quizModel.findById.mockReturnValue({
      select: vi.fn().mockReturnValue({
        lean: vi.fn().mockResolvedValue(programmeQuiz),
      }),
    });
    quizRoundModel.findOne.mockReturnValue({
      select: vi.fn().mockReturnValue({
        lean: vi.fn().mockResolvedValue(null),
      }),
    });
    quizRoundModel.create.mockResolvedValue({ _id: new Types.ObjectId() });
    quizRoundModel.countDocuments.mockResolvedValue(0);

    const result = await quizzesService.migrateLegacyEventRounds();

    expect(result).toMatchObject({ scannedEvents: 1, migrated: 1, alreadyPresent: 0, skipped: 0 });
    expect(quizRoundModel.create).toHaveBeenCalledWith(expect.objectContaining({
      programmeQuizId: roundQuizId,
      legacyEventId: eventId,
      legacyOrder: 1,
      questionQuizId: roundQuizId,
      name: 'Rapid Fire',
      order: 1,
      correctPoints: 10,
      passPoints: 5,
    }));
  });

  it('restricts subject-period quiz management to its creating teacher', () => {
    const ownerId = new Types.ObjectId();
    const quiz = {
      programmeType: 'subject_classroom',
      createdBy: ownerId,
      organizerIds: [],
    } as unknown as Quiz;
    const assertManage = (quizzesService as unknown as {
      assertCanManageQuiz: (value: Quiz, actorId: string, actorRole: UserRole) => void;
    }).assertCanManageQuiz.bind(quizzesService);

    expect(() => assertManage(quiz, ownerId.toString(), UserRole.TEACHER)).not.toThrow();
    expect(() => assertManage(quiz, userId, UserRole.TEACHER)).toThrow(ForbiddenException);
    expect(() => assertManage(quiz, ownerId.toString(), UserRole.QUIZ_COORDINATOR)).toThrow(ForbiddenException);
  });

  it.each([
    [UserRole.ADMIN, true],
    [UserRole.ACADEMIC_COORDINATOR, true],
    [UserRole.QUIZ_COORDINATOR, true],
    [UserRole.QUIZ_ORGANIZER, true],
    [UserRole.HOUSE_COORDINATOR, true],
    [UserRole.STUDENT, false],
    [UserRole.PARENT, false],
  ])('applies event quiz management permissions for role %s', (role, allowed) => {
    const quiz = {
      programmeType: 'competition_event',
      createdBy: new Types.ObjectId(new Types.ObjectId().toString()),
      organizerIds: [],
    } as unknown as Quiz;
    const assertManage = (quizzesService as unknown as {
      assertCanManageQuiz: (value: Quiz, actorId: string, actorRole: UserRole) => void;
    }).assertCanManageQuiz.bind(quizzesService);

    if (allowed) {
      expect(() => assertManage(quiz, userId, role)).not.toThrow();
    } else {
      expect(() => assertManage(quiz, userId, role)).toThrow(ForbiddenException);
    }
  });

  it('reports round qualification and applies round-level tie-break metrics', async () => {
    const quizId = new Types.ObjectId();
    const roundId = new Types.ObjectId();
    const questionId = new Types.ObjectId();
    const attemptId = new Types.ObjectId();
    const quiz = {
      _id: quizId,
      programmeType: 'competition_event',
      createdBy: new Types.ObjectId(userId),
      questions: [{ questionId, order: 1, text: 'Question?', type: 'short_answer', marks: 10 }],
      totalMarks: 10,
      passingMarks: 0,
      status: 'completed',
    };
    quizModel.findById.mockReturnValue({
      populate: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue(quiz),
    });
    const attempt = {
      _id: attemptId,
      participantName: 'Qualified Participant',
      participantType: 'student',
      totalScore: 12,
      maxScore: 12,
      percentage: 100,
      correctCount: 1,
      wrongCount: 0,
      unansweredCount: 0,
      answers: [{
        questionId,
        roundId,
        marksAwarded: 12,
        isCorrect: true,
        answeredAt: new Date('2026-12-21T10:00:05Z'),
      }],
    };
    attemptModel.find.mockReturnValue({
      populate: vi.fn().mockReturnThis(),
      sort: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue([attempt]),
    });
    quizRoundModel.find.mockReturnValue({
      sort: vi.fn().mockReturnValue({
        lean: vi.fn().mockResolvedValue([{
          _id: roundId,
          order: 1,
          name: 'Qualification Round',
          status: 'completed',
          qualificationMarks: 10,
        }]),
      }),
    });

    const results = await quizzesService.getResults(quizId.toString(), userId, UserRole.ADMIN);

    expect(results.roundResults[0].qualifiedCount).toBe(1);
    expect(results.roundResults[0].standings[0]).toMatchObject({
      rank: 1,
      score: 12,
      correctCount: 1,
      wrongCount: 0,
      qualified: true,
    });
    expect(results.leaderboard[0].roundScores[0].qualified).toBe(true);
  });

  it('limits parent result reports to linked children with result-view permission', async () => {
    const quizId = new Types.ObjectId();
    const childId = new Types.ObjectId();
    const parentId = new Types.ObjectId(userId);
    const quiz = { _id: quizId, questions: [], passingMarks: 0, totalMarks: 0, status: 'completed' };
    const quizQuery = {
      populate: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue(quiz),
    };
    quizModel.findById.mockReturnValue(quizQuery);
    parentStudentModel.find.mockReturnValue({
      select: vi.fn().mockReturnValue({
        lean: vi.fn().mockResolvedValue([{ studentId: childId }]),
      }),
    });
    const attemptsQuery = {
      populate: vi.fn().mockReturnThis(),
      sort: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue([]),
    };
    attemptModel.find.mockReturnValue(attemptsQuery);
    quizRoundModel.find.mockReturnValue({
      sort: vi.fn().mockReturnValue({
        lean: vi.fn().mockResolvedValue([]),
      }),
    });

    await quizzesService.getResults(quizId.toString(), parentId.toString(), UserRole.PARENT);

    expect(parentStudentModel.find).toHaveBeenCalledWith({
      parentUserId: parentId,
      isActive: true,
      canViewResults: true,
    });
    expect(attemptModel.find).toHaveBeenCalledWith({
      quizId,
      studentId: { $in: [childId] },
    });
  });

  it('stores a revision and resets approval when an approved question content changes', async () => {
    const qDoc = {
      _id: new Types.ObjectId(),
      schoolId: new Types.ObjectId(schoolId),
      text: 'What is 2 + 2?',
      type: 'mcq',
      options: [{ text: '3', isCorrect: false }, { text: '4', isCorrect: true }],
      correctAnswer: '4',
      subject: 'Mathematics',
      classLevel: '7',
      marks: 1,
      negativeMarks: 0,
      isApproved: true,
      approvalStatus: 'approved',
      version: 1,
      revisions: [] as unknown[],
      createdBy: new Types.ObjectId(userId),
      save: vi.fn().mockImplementation(function (this: unknown) {
        return Promise.resolve(this);
      }),
    };
    questionModel.findOne.mockResolvedValue(qDoc);
    academicManagement.findTeacherQuestionScope.mockResolvedValue([{ subject: 'Mathematics', classLevel: '7' }]);

    const updated = await quizService.update(
      qDoc._id.toString(),
      { text: 'What is 3 + 3?', correctAnswer: '6', options: [{ text: '6', isCorrect: true }], revisionNote: 'Updated math question' },
      userId,
      schoolId,
      UserRole.TEACHER,
    );

    expect(updated.version).toBe(2);
    expect(updated.revisions).toHaveLength(1);
    expect(updated.isApproved).toBe(false);
    expect(updated.approvalStatus).toBe('pending');
  });

  it('blocks a teacher from creating a subject classroom quiz outside their assigned timetable', async () => {
    academicManagement.findMyTimetables.mockResolvedValue({
      role: UserRole.TEACHER,
      schedules: [],
    });

    await expect(
      quizzesService.create(
        {
          title: 'Unauthorized Math Quiz',
          programmeType: 'subject_classroom',
          subject: 'Mathematics',
          classId,
          subjectId,
        },
        userId,
        UserRole.TEACHER,
        schoolId,
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('rejects administrators from bypassing teacher-only subject-period quiz creation', async () => {
    await expect(quizzesService.create({
      title: 'Admin Subject Quiz',
      programmeType: 'subject_classroom',
      adminException: true,
    }, userId, UserRole.ADMIN, schoolId)).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('limits teacher quiz question auto-pick to assigned subject and class', async () => {
    const qId = new Types.ObjectId();
    academicManagement.findMyTimetables.mockResolvedValue({
      schedules: [{
        classId,
        academicYearId: yearId,
        sessionType: 'regular',
        entries: [{ periodId, subjectId, dayOfWeek: 'sunday' }],
      }],
    });
    academicManagement.findTeacherQuestionScope.mockResolvedValue([
      { subject: 'Mathematics', classLevel: '7' },
    ]);
    questionModel.find.mockReturnValue({
      limit: vi.fn().mockReturnValue({
        lean: vi.fn().mockResolvedValue([{
          _id: qId,
          text: 'What is 6 × 7?',
          type: 'mcq',
          options: [{ text: '42', isCorrect: true }, { text: '36', isCorrect: false }],
          correctAnswer: '42',
          marks: 1,
          subject: 'Mathematics',
          classLevel: '7',
          difficulty: 'easy',
          visibility: 'school_wide',
        }]),
      }),
    });
    quizModel.create.mockImplementation((payload: unknown) => Promise.resolve(payload));

    await quizzesService.create({
      title: 'Period Mathematics Quiz',
      programmeType: 'subject_classroom',
      classId,
      className: '7',
      section: 'A',
      subjectId,
      subject: 'Mathematics',
      timetableSlot: {
        classId,
        className: '7',
        section: 'A',
        academicYearId: yearId,
        sessionType: 'regular',
        subjectId,
        subjectName: 'Mathematics',
        periodId,
        periodNumber: 1,
        dayOfWeek: 'sunday',
        startTime: '10:00',
        endTime: '10:45',
      },
      autoPick: { subject: 'Mathematics', classLevel: '7', count: 1 },
    }, userId, UserRole.TEACHER, schoolId);

    expect(questionModel.find).toHaveBeenCalledWith(expect.objectContaining({
      subject: 'Mathematics',
      classLevel: '7',
      $and: [{
        $or: [{ subject: 'Mathematics', classLevel: '7' }],
      }],
    }));
  });

  it('limits manually selected teacher quiz questions to assigned subject and class', async () => {
    const qId = new Types.ObjectId();
    academicManagement.findMyTimetables.mockResolvedValue({
      schedules: [{
        classId,
        academicYearId: yearId,
        sessionType: 'regular',
        entries: [{ periodId, subjectId, dayOfWeek: 'sunday' }],
      }],
    });
    academicManagement.findTeacherQuestionScope.mockResolvedValue([
      { subject: 'Science and Environment', classLevel: '7' },
    ]);
    questionModel.find.mockReturnValue({
      lean: vi.fn().mockResolvedValue([{
        _id: qId,
        text: 'Which gas do plants absorb during photosynthesis?',
        type: 'mcq',
        options: [{ text: 'Carbon dioxide', isCorrect: true }, { text: 'Oxygen', isCorrect: false }],
        correctAnswer: 'Carbon dioxide',
        marks: 1,
        subject: 'Science and Environment',
        classLevel: '7',
        difficulty: 'easy',
        visibility: 'school_wide',
        createdBy: new Types.ObjectId(userId),
      }]),
    });
    quizModel.create.mockImplementation((payload: unknown) => Promise.resolve(payload));

    await quizzesService.create({
      title: 'Period Science Quiz',
      programmeType: 'subject_classroom',
      classId,
      className: '7',
      section: 'A',
      subjectId,
      subject: 'Science and Environment',
      timetableSlot: {
        classId,
        className: '7',
        section: 'A',
        academicYearId: yearId,
        sessionType: 'regular',
        subjectId,
        subjectName: 'Science and Environment',
        periodId,
        periodNumber: 2,
        dayOfWeek: 'sunday',
        startTime: '10:45',
        endTime: '11:30',
      },
      questions: [{ questionId: qId.toString() }],
    }, userId, UserRole.TEACHER, schoolId);

    expect(questionModel.find).toHaveBeenCalledWith(expect.objectContaining({
      _id: { $in: [qId] },
      schoolId: new Types.ObjectId(schoolId),
      $and: [{
        $or: [{ subject: 'Science and Environment', classLevel: '7' }],
      }],
    }));
  });

  it('rejects non-admin users trying to set adminException', async () => {
    await expect(
      quizzesService.create(
        {
          title: 'Exception attempt',
          programmeType: 'subject_classroom',
          adminException: true,
          timetableSlot: {
            classId,
            className: '7',
            section: 'A',
            academicYearId: yearId,
            sessionType: 'regular',
            subjectId,
            subjectName: 'Math',
            periodId,
            periodNumber: 1,
            dayOfWeek: 'sunday',
            startTime: '10:00',
            endTime: '10:45',
          },
        },
        userId,
        UserRole.TEACHER,
        schoolId,
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('evaluates objective answers and applies negative marking when enabled', async () => {
    const q1 = new Types.ObjectId();
    const q2 = new Types.ObjectId();
    const quizId = new Types.ObjectId();
    const attemptId = new Types.ObjectId();

    const quizDoc = {
      _id: quizId,
      status: 'live',
      totalMarks: 4,
      negativeMarkingEnabled: true,
      questions: [
        {
          questionId: q1,
          order: 1,
          marks: 2,
          negativeMarks: 0.5,
          text: '2+2?',
          type: 'mcq',
          options: [{ text: '4', isCorrect: true }, { text: '5', isCorrect: false }],
          correctAnswer: '4',
        },
        {
          questionId: q2,
          order: 2,
          marks: 2,
          negativeMarks: 0.5,
          text: 'Earth is flat',
          type: 'true_false',
          correctAnswer: 'False',
        },
      ],
    };

    const attemptDoc = {
      _id: attemptId,
      quizId,
      userId: new Types.ObjectId(userId),
      status: 'in_progress',
      answers: [] as Array<{
        questionId: Types.ObjectId;
        answer: string;
        selectedOptions: string[];
        isCorrect?: boolean;
        marksAwarded: number;
        answeredAt: Date;
      }>,
      totalScore: 0,
      maxScore: 4,
      correctCount: 0,
      wrongCount: 0,
      unansweredCount: 2,
      percentage: 0,
      save: vi.fn().mockImplementation(function (this: unknown) {
        return Promise.resolve(this);
      }),
    };

    quizModel.findById.mockResolvedValue(quizDoc);
    attemptModel.findOne.mockResolvedValue(attemptDoc);
    attemptModel.findById.mockReturnValue({ lean: vi.fn().mockResolvedValue(attemptDoc) });
    attemptModel.find.mockReturnValue({ sort: vi.fn().mockResolvedValue([]) });

    await quizzesService.submitAnswer(
      quizId.toString(),
      { questionId: q1.toString(), answer: '4' },
      userId,
      UserRole.STUDENT,
    );
    expect(attemptDoc.totalScore).toBe(2);
    expect(attemptDoc.correctCount).toBe(1);

    await quizzesService.submitAnswer(
      quizId.toString(),
      { questionId: q2.toString(), answer: 'True' },
      userId,
      UserRole.STUDENT,
    );
    expect(attemptDoc.totalScore).toBe(1.5);
    expect(attemptDoc.wrongCount).toBe(1);
    expect(attemptDoc.unansweredCount).toBe(0);

    await expect(quizzesService.submitAnswer(
      quizId.toString(),
      { questionId: q1.toString(), answer: '4' },
      userId,
      UserRole.STUDENT,
    )).rejects.toBeInstanceOf(BadRequestException);
  });

  it('awards the configured time bonus only for a correct answer within the question limit', async () => {
    const quizId = new Types.ObjectId();
    const questionId = new Types.ObjectId();
    const attemptId = new Types.ObjectId();
    const attempt = {
      _id: attemptId,
      quizId,
      userId: new Types.ObjectId(userId),
      status: 'in_progress',
      answers: [] as Array<Record<string, unknown>>,
      totalScore: 0,
      maxScore: 13,
      correctCount: 0,
      wrongCount: 0,
      unansweredCount: 1,
      save: vi.fn().mockImplementation(function (this: unknown) { return Promise.resolve(this); }),
    };
    quizModel.findById.mockResolvedValue({
      _id: quizId,
      status: 'live',
      negativeMarkingEnabled: false,
      timeBonusPoints: 3,
      perQuestionSeconds: 30,
      questions: [{
        questionId,
        order: 1,
        marks: 10,
        negativeMarks: 0,
        timeLimitSeconds: 20,
        text: 'Capital of Nepal?',
        type: 'short_answer',
        correctAnswer: 'Kathmandu',
      }],
    });
    attemptModel.findOne.mockResolvedValue(attempt);
    attemptModel.findById.mockReturnValue({ lean: vi.fn().mockResolvedValue(attempt) });
    attemptModel.find.mockReturnValue({ sort: vi.fn().mockResolvedValue([attempt]) });

    await quizzesService.submitAnswer(
      quizId.toString(),
      { questionId: questionId.toString(), answer: 'Kathmandu', timeTakenSeconds: 8 },
      userId,
      UserRole.STUDENT,
    );

    expect(attempt.answers[0].marksAwarded).toBe(13);
    expect(attempt.totalScore).toBe(13);
  });

  it('updates quiz default marks without overwriting explicit per-question marks', async () => {
    const quizDoc = {
      _id: new Types.ObjectId(),
      programmeType: 'competition_event',
      createdBy: new Types.ObjectId(userId),
      organizerIds: [],
      status: 'draft',
      correctPoints: 10,
      totalMarks: 15,
      questions: [
        { questionId: new Types.ObjectId(), marks: 10, usesDefaultMarks: true },
        { questionId: new Types.ObjectId(), marks: 5, usesDefaultMarks: false },
      ],
      save: vi.fn().mockImplementation(function (this: unknown) { return Promise.resolve(this); }),
    };
    quizModel.findById.mockResolvedValue(quizDoc);
    attemptModel.countDocuments.mockResolvedValue(0);

    await quizzesService.update(
      String(quizDoc._id),
      { correctPoints: 12 },
      userId,
      UserRole.ADMIN,
      schoolId,
    );

    expect(quizDoc.questions[0].marks).toBe(12);
    expect(quizDoc.questions[1].marks).toBe(5);
    expect(quizDoc.totalMarks).toBe(17);
  });

  it('awards pass points to the next team that answers correctly after a handoff', async () => {
    const quizId = new Types.ObjectId();
    const questionId = new Types.ObjectId();
    const firstAttemptId = new Types.ObjectId();
    const secondAttemptId = new Types.ObjectId();
    const firstAttempt = {
      _id: firstAttemptId, quizId, status: 'in_progress', answers: [],
      totalScore: 0, maxScore: 10, correctCount: 0, wrongCount: 0, unansweredCount: 1,
      save: vi.fn().mockImplementation(function (this: unknown) { return Promise.resolve(this); }),
    };
    const secondAttempt = {
      _id: secondAttemptId, quizId, status: 'in_progress', answers: [],
      totalScore: 0, maxScore: 10, correctCount: 0, wrongCount: 0, unansweredCount: 1,
      save: vi.fn().mockImplementation(function (this: unknown) { return Promise.resolve(this); }),
    };
    const quizDoc = {
      _id: quizId, status: 'live', createdBy: new Types.ObjectId(userId), organizerIds: [],
      participationMode: 'group', rotationType: 'unidirectional', allowPass: true,
      maxPassesPerQuestion: 0, correctPoints: 10, passPoints: 5, totalMarks: 10,
      questions: [{ questionId, order: 1, marks: 10, negativeMarks: 0, type: 'short_answer', text: 'Capital?', correctAnswer: 'Kathmandu' }],
      liveState: { currentQuestionIndex: 0, activeParticipantIndex: 0, rotationDirection: 1 },
      save: vi.fn().mockImplementation(function (this: unknown) { return Promise.resolve(this); }),
    };
    quizModel.findById.mockResolvedValue(quizDoc);
    attemptModel.findOne
      .mockResolvedValueOnce(firstAttempt)
      .mockResolvedValueOnce(secondAttempt);
    attemptModel.findById.mockReturnValue({ lean: vi.fn().mockImplementation(() => Promise.resolve(secondAttempt)) });

    let findCall = 0;
    attemptModel.find.mockImplementation(() => {
      findCall += 1;
      const passedHistory = [{ _id: firstAttemptId, answers: [{ questionId, passed: true, answeredAt: new Date() }] }];
      const docs = findCall === 2 ? [] : findCall === 5 ? passedHistory : [firstAttempt, secondAttempt];
      const query: Record<string, unknown> = {
        sort: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        lean: vi.fn().mockResolvedValue(docs),
        then: (resolve: (value: unknown) => unknown) => Promise.resolve(docs).then(resolve),
      };
      return query;
    });

    await quizzesService.submitAnswer(
      quizId.toString(),
      { attemptId: firstAttemptId.toString(), questionId: questionId.toString(), passed: true },
      userId,
      UserRole.ADMIN,
    );
    expect(quizDoc.liveState.activeParticipantIndex).toBe(1);
    expect(firstAttempt.answers[0].passed).toBe(true);

    await quizzesService.submitAnswer(
      quizId.toString(),
      { attemptId: secondAttemptId.toString(), questionId: questionId.toString(), answer: 'Kathmandu' },
      userId,
      UserRole.ADMIN,
    );
    expect(secondAttempt.totalScore).toBe(5);
    expect(secondAttempt.answers[0].wasPassed).toBe(true);
    expect(String(secondAttempt.answers[0].passedFromAttemptId)).toBe(String(firstAttemptId));
  });

  it('does not allow an unrelated staff member to submit a team answer or pass', async () => {
    const quizId = new Types.ObjectId();
    const questionId = new Types.ObjectId();
    const attemptId = new Types.ObjectId();
    quizModel.findById.mockResolvedValue({
      _id: quizId,
      status: 'live',
      programmeType: 'competition_event',
      participationMode: 'group',
      allowPass: true,
      createdBy: new Types.ObjectId(),
      organizerIds: [],
      questions: [{ questionId, marks: 10, type: 'short_answer', correctAnswer: 'yes' }],
    });
    attemptModel.findOne.mockResolvedValue({
      _id: attemptId,
      quizId,
      status: 'in_progress',
      answers: [],
      save: vi.fn(),
    });

    await expect(quizzesService.submitAnswer(
      quizId.toString(),
      { attemptId: attemptId.toString(), questionId: questionId.toString(), passed: true },
      userId,
      UserRole.TEACHER,
    )).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('prevents starting a quiz that has zero questions', async () => {
    const quizId = new Types.ObjectId();
    quizModel.findById.mockResolvedValue({
      _id: quizId,
      createdBy: new Types.ObjectId(userId),
      organizerIds: [],
      questions: [],
      status: 'draft',
    });

    await expect(
      quizzesService.start(quizId.toString(), userId, UserRole.ADMIN),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
