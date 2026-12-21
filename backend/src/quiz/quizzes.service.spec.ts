import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { Types } from 'mongoose';
import type { Model } from 'mongoose';
import { UserRole } from '../users/schemas/user.schema.js';
import { QuizService } from './quiz.service.js';
import { QuizzesService } from './quizzes.service.js';
import { Question } from './schemas/question.schema.js';
import { Quiz } from './schemas/quiz.schema.js';
import { QuizAttempt } from './schemas/quiz-attempt.schema.js';
import type { AcademicManagementService } from '../academic-management/academic-management.service.js';
import type { Student } from '../students/schemas/student.schema.js';
import type { ParentStudent } from '../parent-students/schemas/parent-student.schema.js';
import type { SchoolClass } from '../classes/schemas/class.schema.js';
import type { House } from '../houses/schemas/house.schema.js';
import type { CompetitionGroup } from '../houses/schemas/competition-group.schema.js';
import type { QuizEvent } from '../events/schemas/event.schema.js';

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
  };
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
  const eventModel = { findById: vi.fn() };
  const academicManagement = { findMyTimetables: vi.fn(), findTeacherQuestionScope: vi.fn() };

  let quizService: QuizService;
  let quizzesService: QuizzesService;

  beforeEach(() => {
    vi.clearAllMocks();
    quizService = new QuizService(questionModel as unknown as Model<Question>);
    quizzesService = new QuizzesService(
      quizModel as unknown as Model<Quiz>,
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

  it('stores a revision and resets approval when an approved question content changes', async () => {
    const qDoc = {
      _id: new Types.ObjectId(),
      schoolId: new Types.ObjectId(schoolId),
      text: 'What is 2 + 2?',
      type: 'mcq',
      options: [{ text: '3', isCorrect: false }, { text: '4', isCorrect: true }],
      correctAnswer: '4',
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

  it('allows an admin to grant an exception for a subject classroom quiz and snapshots questions', async () => {
    const qId = new Types.ObjectId();
    classModel.findById.mockReturnValue({
      lean: vi.fn().mockResolvedValue({ className: '7', section: 'A' }),
    });
    questionModel.find.mockReturnValue({
      lean: vi.fn().mockResolvedValue([
        {
          _id: qId,
          text: 'Capital of Nepal?',
          type: 'mcq',
          options: [{ text: 'Kathmandu', isCorrect: true }, { text: 'Pokhara', isCorrect: false }],
          correctAnswer: 'Kathmandu',
          marks: 2,
          negativeMarks: 0.5,
          subject: 'General Knowledge',
          difficulty: 'easy',
          visibility: 'school_wide',
          createdBy: new Types.ObjectId(userId),
        },
      ]),
    });
    quizModel.create.mockImplementation((payload: unknown) => Promise.resolve(payload));

    const created = await quizzesService.create(
      {
        title: 'Class 7A Special GK Quiz',
        programmeType: 'subject_classroom',
        classId,
        adminException: true,
        questions: [{ questionId: qId.toString() }],
      },
      userId,
      UserRole.ADMIN,
      schoolId,
    );

    expect(created.totalMarks).toBe(10);
    expect(created.questions[0].marks).toBe(10);
    expect(created.adminException).toBe(true);
    expect(created.questions).toHaveLength(1);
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
