import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import type { INestApplication } from '@nestjs/common';
import { Types, type Model } from 'mongoose';
import { AppModule } from '../src/app.module.js';
import { QuizzesService } from '../src/quiz/quizzes.service.js';
import { Quiz } from '../src/quiz/schemas/quiz.schema.js';
import { QuizRound } from '../src/quiz/schemas/quiz-round.schema.js';
import { QuizAttempt } from '../src/quiz/schemas/quiz-attempt.schema.js';
import { UserRole } from '../src/users/schemas/user.schema.js';
import { withSchoolId } from '../src/schools/school-context.js';

describe('Quiz round execution (isolated MongoDB e2e)', () => {
  let app: INestApplication;
  let quizzes: QuizzesService;
  let quizModel: Model<Quiz>;
  let roundModel: Model<QuizRound>;
  let attemptModel: Model<QuizAttempt>;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleFixture.createNestApplication();
    await app.init();
    quizzes = app.get(QuizzesService);
    quizModel = app.get<Model<Quiz>>(getModelToken(Quiz.name));
    roundModel = app.get<Model<QuizRound>>(getModelToken(QuizRound.name));
    attemptModel = app.get<Model<QuizAttempt>>(getModelToken(QuizAttempt.name));
  });

  afterAll(async () => {
    await app?.close();
  });

  it('starts the programme with its linked round question set and round scoring rules', async () => {
    await withSchoolId(new Types.ObjectId().toString(), async () => {
    const actorId = new Types.ObjectId();
    const sourceQuestionId = new Types.ObjectId();
    const sourceQuiz = await quizModel.create({
      title: 'E2E Round Question Set',
      programmeType: 'competition_event',
      participationMode: 'individual',
      createdBy: actorId,
      questions: [{
        questionId: sourceQuestionId,
        order: 1,
        marks: 1,
        negativeMarks: 0,
        text: 'What is 5 + 5?',
        type: 'short_answer',
        correctAnswer: '10',
      }],
      totalMarks: 1,
      status: 'draft',
      approvalStatus: 'approved',
    });
    const programme = await quizModel.create({
      title: 'E2E Multi-round Competition',
      programmeType: 'competition_event',
      participationMode: 'individual',
      createdBy: actorId,
      questions: [],
      totalMarks: 0,
      status: 'draft',
      approvalStatus: 'approved',
      candidateStudentIds: [],
      houseIds: [],
      groupIds: [],
    });
    await roundModel.create({
      programmeQuizId: programme._id,
      name: 'First Round',
      order: 1,
      format: 'buzzer',
      answerMode: 'buzzer',
      status: 'draft',
      questionCount: 1,
      questionQuizId: sourceQuiz._id,
      correctPoints: 15,
      negativeMarkingEnabled: true,
      wrongPenalty: 2,
      timeLimitSeconds: 20,
      timeBonusPoints: 3,
      allowPass: true,
      allowSteal: true,
      passPoints: 5,
      rotationType: 'unidirectional',
    });
    await attemptModel.create({
      quizId: programme._id,
      participantType: 'student',
      participantName: 'E2E Participant',
      status: 'registered',
      maxScore: 0,
    });

    const started = await quizzes.start(programme._id.toString(), actorId.toString(), UserRole.ADMIN);
    const round = await roundModel.findOne({ programmeQuizId: programme._id }).lean();

    expect(started.status).toBe('live');
    expect(started.questions).toHaveLength(1);
    expect(started.questions[0].text).toBe('What is 5 + 5?');
    expect(started.questions[0].marks).toBe(15);
    expect(started.questions[0].negativeMarks).toBe(2);
    expect(started.questions[0].timeLimitSeconds).toBe(20);
    expect(started.totalMarks).toBe(18);
    expect(started.roundFormat).toBe('buzzer');
    expect(started.answerMode).toBe('buzzer');
    expect(started.allowSteal).toBe(true);
    expect(started.timeBonusPoints).toBe(3);
    expect(round?.status).toBe('live');

    await attemptModel.deleteMany({ quizId: programme._id });
    await roundModel.deleteMany({ programmeQuizId: programme._id });
    await quizModel.deleteMany({ _id: { $in: [sourceQuiz._id, programme._id] } });
    });
  });

  it('runs a main question, promotes a reserve, then activates the next round', async () => {
    await withSchoolId(new Types.ObjectId().toString(), async () => {
      const actorId = new Types.ObjectId();
      const programme = await quizModel.create({
        title: 'E2E Reserve and Round Transition',
        programmeType: 'competition_event',
        participationMode: 'individual',
        createdBy: actorId,
        questions: [],
        totalMarks: 0,
        status: 'draft',
        approvalStatus: 'approved',
        candidateStudentIds: [],
        houseIds: [],
        groupIds: [],
      });
      const firstMainId = new Types.ObjectId();
      const firstReserveId = new Types.ObjectId();
      const secondQuestionId = new Types.ObjectId();
      const firstSource = await quizModel.create({
        title: 'E2E First Round Bank',
        programmeType: 'competition_event',
        participationMode: 'individual',
        createdBy: actorId,
        questions: [
          { questionId: firstMainId, order: 1, marks: 1, negativeMarks: 0, text: 'First main?', type: 'short_answer', correctAnswer: 'Main' },
          { questionId: firstReserveId, order: 2, marks: 1, negativeMarks: 0, text: 'First reserve?', type: 'short_answer', correctAnswer: 'Reserve' },
        ],
        totalMarks: 2,
        status: 'draft',
        approvalStatus: 'approved',
      });
      const secondSource = await quizModel.create({
        title: 'E2E Second Round Bank',
        programmeType: 'competition_event',
        participationMode: 'individual',
        createdBy: actorId,
        questions: [{
          questionId: secondQuestionId,
          order: 1,
          marks: 1,
          negativeMarks: 0,
          text: 'Second round?',
          type: 'short_answer',
          correctAnswer: 'Next',
        }],
        totalMarks: 1,
        status: 'draft',
        approvalStatus: 'approved',
      });
      const firstRound = await roundModel.create({
        programmeQuizId: programme._id,
        name: 'Opening Round',
        order: 1,
        format: 'standard_qa',
        answerMode: 'direct',
        status: 'draft',
        questionCount: 1,
        questionQuizId: firstSource._id,
        questionIds: [firstMainId],
        reserveQuestionIds: [firstReserveId],
        reserveQuestions: [{
          questionId: firstReserveId,
          order: 2,
          marks: 1,
          negativeMarks: 0,
          text: 'First reserve?',
          type: 'short_answer',
          correctAnswer: 'Reserve',
        }],
        correctPoints: 10,
        negativeMarkingEnabled: false,
        timeLimitSeconds: 20,
        allowPass: true,
        allowSteal: false,
        passPoints: 5,
        rotationType: 'unidirectional',
      });
      const secondRound = await roundModel.create({
        programmeQuizId: programme._id,
        name: 'Final Round',
        order: 2,
        format: 'rapid_fire',
        answerMode: 'direct',
        status: 'scheduled',
        questionCount: 1,
        questionQuizId: secondSource._id,
        questionIds: [secondQuestionId],
        correctPoints: 20,
        negativeMarkingEnabled: false,
        timeLimitSeconds: 15,
        allowPass: false,
        allowSteal: false,
        passPoints: 5,
        rotationType: 'unidirectional',
      });
      await attemptModel.create({
        quizId: programme._id,
        participantType: 'student',
        participantName: 'E2E Finalist',
        status: 'registered',
        maxScore: 0,
      });

      const started = await quizzes.start(programme._id.toString(), actorId.toString(), UserRole.ADMIN);
      expect(started.status).toBe('live');
      expect(started.questions).toHaveLength(1);
      expect(started.questions[0].text).toBe('First main?');
      expect(String(started.liveState.activeRoundId)).toBe(String(firstRound._id));

      const afterReserve = await quizzes.nextQuestion(programme._id.toString(), actorId.toString(), UserRole.ADMIN);
      expect(afterReserve.questions).toHaveLength(2);
      expect(afterReserve.questions[1].text).toBe('First reserve?');
      expect(afterReserve.liveState.currentQuestionIndex).toBe(1);
      const savedFirstRound = await roundModel.findById(firstRound._id).lean();
      expect(savedFirstRound?.reserveQuestions).toHaveLength(0);

      const afterTransition = await quizzes.nextQuestion(programme._id.toString(), actorId.toString(), UserRole.ADMIN);
      expect(afterTransition.questions).toHaveLength(1);
      expect(afterTransition.questions[0].text).toBe('Second round?');
      expect(afterTransition.roundFormat).toBe('rapid_fire');
      expect(String(afterTransition.liveState.activeRoundId)).toBe(String(secondRound._id));
      const savedRounds = await roundModel.find({ programmeQuizId: programme._id }).lean();
      expect(savedRounds.find((round) => String(round._id) === String(firstRound._id))?.status).toBe('completed');
      expect(savedRounds.find((round) => String(round._id) === String(secondRound._id))?.status).toBe('live');

      await attemptModel.deleteMany({ quizId: programme._id });
      await roundModel.deleteMany({ programmeQuizId: programme._id });
      await quizModel.deleteMany({ _id: { $in: [firstSource._id, secondSource._id, programme._id] } });
    });
  });

  });
});
