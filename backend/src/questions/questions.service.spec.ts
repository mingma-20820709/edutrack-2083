import {
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { QuestionsService } from './questions.service.js';
import {
  QuestionStatus,
  QuestionType,
} from './schemas/question.schema.js';
import { UserRole } from '../users/schemas/user.schema.js';

describe('QuestionsService', () => {
  const subjectModel = { findOne: vi.fn() };
  const topicModel = { findOne: vi.fn() };
  const classModel = { find: vi.fn() };
  const teacherModel = { findOne: vi.fn() };
  const teacherAssignmentModel = {
    find: vi.fn(),
    exists: vi.fn(),
  };
  const questionModel = {
    create: vi.fn(),
    findById: vi.fn(),
  };

  let service: QuestionsService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new QuestionsService(
      questionModel as never,
      subjectModel as never,
      topicModel as never,
      classModel as never,
      teacherModel as never,
      teacherAssignmentModel as never,
    );
  });

  const activeSubject = () => ({
    lean: vi.fn().mockResolvedValue({ _id: '507f1f77bcf86cd799439011' }),
  });
  const activeTopic = () => ({
    lean: vi.fn().mockResolvedValue({ _id: '507f1f77bcf86cd799439012' }),
  });

  it('creates a draft question and normalizes its tags', async () => {
    subjectModel.findOne.mockReturnValue(activeSubject());
    topicModel.findOne.mockReturnValue(activeTopic());
    const created = { _id: 'question-id', status: QuestionStatus.DRAFT };
    questionModel.create.mockResolvedValue(created);

    const result = await service.create({
      subjectId: '507f1f77bcf86cd799439011',
      topicId: '507f1f77bcf86cd799439012',
      questionType: QuestionType.SHORT_ANSWER,
      questionText: 'Explain place value.',
      tags: [' place-value ', 'number-sense'],
    }, {
      userId: '507f1f77bcf86cd799439013',
      role: UserRole.ADMIN,
    });

    expect(result).toBe(created);
    expect(questionModel.create).toHaveBeenCalledWith(expect.objectContaining({
      status: QuestionStatus.DRAFT,
      version: 1,
      tags: ['place-value', 'number-sense'],
    }));
  });

  it('does not allow a teacher to attach a question to an unassigned class', async () => {
    subjectModel.findOne.mockReturnValue(activeSubject());
    topicModel.findOne.mockReturnValue(activeTopic());
    classModel.find.mockReturnValue({
      select: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue([
        { _id: '507f1f77bcf86cd799439014' },
        { _id: '507f1f77bcf86cd799439015' },
      ]),
    });
    teacherModel.findOne.mockReturnValue({
      select: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue({ _id: '507f1f77bcf86cd799439016' }),
    });
    teacherAssignmentModel.find.mockReturnValue({
      select: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue([
        { classId: '507f1f77bcf86cd799439014' },
      ]),
    });

    await expect(service.create({
      subjectId: '507f1f77bcf86cd799439011',
      topicId: '507f1f77bcf86cd799439012',
      classIds: [
        '507f1f77bcf86cd799439014',
        '507f1f77bcf86cd799439015',
      ],
      questionType: QuestionType.SHORT_ANSWER,
      questionText: 'Explain place value.',
    }, {
      userId: '507f1f77bcf86cd799439017',
      role: UserRole.TEACHER,
    })).rejects.toBeInstanceOf(ForbiddenException);

    expect(questionModel.create).not.toHaveBeenCalled();
  });

  it('requires an answer key before publishing an objective question', async () => {
    const question = {
      subjectId: { toString: () => '507f1f77bcf86cd799439011' },
      classIds: [],
      questionType: QuestionType.MCQ,
      options: [{ key: 'A' }, { key: 'B' }],
      answerKey: undefined,
      marks: 1,
      negativeMarks: 0,
    };
    questionModel.findById.mockReturnValue({
      select: vi.fn().mockResolvedValue(question),
    });

    await expect(service.publish('507f1f77bcf86cd799439018', {
      userId: '507f1f77bcf86cd799439017',
      role: UserRole.ADMIN,
    })).rejects.toBeInstanceOf(BadRequestException);
  });
});
