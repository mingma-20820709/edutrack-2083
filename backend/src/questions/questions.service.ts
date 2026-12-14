import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types, type QueryFilter } from 'mongoose';
import { ACADEMIC_STAFF_ROLES, UserRole } from '../users/schemas/user.schema.js';
import { Subject } from '../subjects/schemas/subject.schema.js';
import { Topic } from '../topics/schemas/topic.schema.js';
import { SchoolClass } from '../classes/schemas/class.schema.js';
import { Teacher } from '../teachers/schemas/teacher.schema.js';
import { TeacherAssignment } from '../teacher-assignments/schemas/teacher-assignment.schema.js';
import { CreateQuestionDto } from './dto/create-question.dto.js';
import { QueryQuestionsDto } from './dto/query-questions.dto.js';
import { UpdateQuestionDto } from './dto/update-question.dto.js';
import {
  Question,
  QuestionRevision,
  QuestionStatus,
  QuestionType,
} from './schemas/question.schema.js';

@Injectable()
export class QuestionsService {
  constructor(
    @InjectModel(Question.name) private readonly questionModel: Model<Question>,
    @InjectModel(Subject.name) private readonly subjectModel: Model<Subject>,
    @InjectModel(Topic.name) private readonly topicModel: Model<Topic>,
    @InjectModel(SchoolClass.name) private readonly classModel: Model<SchoolClass>,
    @InjectModel(Teacher.name) private readonly teacherModel: Model<Teacher>,
    @InjectModel(TeacherAssignment.name) private readonly assignmentModel: Model<TeacherAssignment>,
  ) {}

  async create(dto: CreateQuestionDto, userId: string, role: UserRole) {
    await this.validateCurriculum(dto.subjectId, dto.topicId, dto.classIds ?? []);
    if (role === UserRole.TEACHER) {
      await this.assertTeacherAssignment(userId, dto.subjectId, dto.classIds ?? []);
    } else if (!(ACADEMIC_STAFF_ROLES as readonly UserRole[]).includes(role)) {
      throw new ForbiddenException('You cannot create questions');
    }

    this.validateQuestionShape(dto.questionType, dto.options ?? [], dto.answerKey);
    try {
      return await this.questionModel.create({
        ...dto,
        subjectId: new Types.ObjectId(dto.subjectId),
        topicId: new Types.ObjectId(dto.topicId),
        classIds: (dto.classIds ?? []).map((id) => new Types.ObjectId(id)),
        createdBy: new Types.ObjectId(userId),
        status: QuestionStatus.DRAFT,
        version: 1,
      });
    } catch (error) {
      this.handleDuplicate(error);
    }
  }

  async findAll(query: QueryQuestionsDto, userId: string, role: UserRole) {
    const filter: QueryFilter<Question> = {};
    if (query.subjectId) filter.subjectId = new Types.ObjectId(query.subjectId);
    if (query.topicId) filter.topicId = new Types.ObjectId(query.topicId);
    if (query.classId) {
      filter.$or = [
        { classIds: { $size: 0 } },
        { classIds: new Types.ObjectId(query.classId) },
      ];
    }
    if (query.questionType) filter.questionType = query.questionType;
    if (query.difficulty) filter.difficulty = query.difficulty;
    if (query.status) filter.status = query.status;
    if (query.isRandomizable !== undefined) filter.isRandomizable = query.isRandomizable;
    if (query.tag) filter.tags = query.tag;

    if (query.search?.trim()) {
      const escaped = this.escapeRegex(query.search.trim());
      filter.$and = [
        ...(filter.$and ?? []),
        {
          $or: [
            { questionText: { $regex: escaped, $options: 'i' } },
            { questionCode: { $regex: escaped, $options: 'i' } },
            { tags: { $regex: escaped, $options: 'i' } },
          ],
        },
      ];
    }

    if (role === UserRole.TEACHER) {
      const access = await this.getTeacherAccess(userId);
      if (!access.subjectIds.length) return this.emptyPage(query.page, query.limit);
      filter.$and = [
        ...(filter.$and ?? []),
        { subjectId: { $in: access.subjectIds } },
        {
          $or: [
            { classIds: { $size: 0 } },
            { classIds: { $in: access.classIds } },
          ],
        },
        {
          $or: [
            { status: QuestionStatus.PUBLISHED },
            { createdBy: new Types.ObjectId(userId) },
          ],
        },
      ];
    } else if (!(ACADEMIC_STAFF_ROLES as readonly UserRole[]).includes(role)) {
      throw new ForbiddenException('You cannot view the question bank');
    }

    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const [data, total] = await Promise.all([
      this.questionModel.find(filter)
        .select('+answerKey +explanation +markingRubric')
        .populate('subjectId', 'code name')
        .populate('topicId', 'title nodeType')
        .populate('classIds', 'className section academicYear')
        .populate('createdBy', 'displayName username')
        .sort({ updatedAt: -1, _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      this.questionModel.countDocuments(filter),
    ]);

    return {
      data,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        hasNextPage: page * limit < total,
        hasPreviousPage: page > 1,
      },
    };
  }

  async findOne(id: string, userId: string, role: UserRole) {
    this.validateObjectId(id);
    const question = await this.questionModel.findById(id)
      .select('+answerKey +explanation +markingRubric +revisions')
      .populate('subjectId', 'code name')
      .populate('topicId', 'title nodeType')
      .populate('classIds', 'className section academicYear')
      .populate('createdBy', 'displayName username')
      .lean();
    if (!question) throw new NotFoundException('Question not found');

    if (role === UserRole.TEACHER) {
      await this.assertTeacherCanAccessQuestion(userId, question.subjectId, question.classIds);
      if (
        question.status !== QuestionStatus.PUBLISHED &&
        String((question.createdBy as { _id?: unknown })?._id ?? question.createdBy) !== userId
      ) {
        throw new ForbiddenException('You can view unpublished questions only when you created them');
      }
    } else if (!(ACADEMIC_STAFF_ROLES as readonly UserRole[]).includes(role)) {
      throw new ForbiddenException('You cannot view this question');
    }
    return question;
  }

  async update(id: string, dto: UpdateQuestionDto, userId: string, role: UserRole) {
    this.validateObjectId(id);
    const question = await this.questionModel.findById(id)
      .select('+answerKey +explanation +markingRubric +revisions');
    if (!question) throw new NotFoundException('Question not found');

    const isAcademic = (ACADEMIC_STAFF_ROLES as readonly UserRole[]).includes(role);
    if (!isAcademic && (role !== UserRole.TEACHER || String(question.createdBy) !== userId)) {
      throw new ForbiddenException('You can edit only questions you created');
    }

    const subjectId = dto.subjectId ?? String(question.subjectId);
    const topicId = dto.topicId ?? String(question.topicId);
    const classIds = dto.classIds ?? question.classIds.map(String);
    await this.validateCurriculum(subjectId, topicId, classIds);
    if (role === UserRole.TEACHER) {
      await this.assertTeacherAssignment(userId, subjectId, classIds);
    }

    const nextType = dto.questionType ?? question.questionType;
    const nextOptions = dto.options ?? question.options;
    const nextAnswerKey = dto.answerKey ?? question.answerKey;
    this.validateQuestionShape(nextType, nextOptions, nextAnswerKey);

    const contentChanged = [
      'questionText', 'questionLatex', 'questionType', 'options',
      'answerKey', 'explanation', 'markingRubric', 'marks', 'negativeMarks',
    ].some((key) => dto[key as keyof UpdateQuestionDto] !== undefined);

    if (contentChanged) {
      question.revisions.push({
        version: question.version,
        questionText: question.questionText,
        questionType: question.questionType,
        questionLatex: question.questionLatex,
        options: question.options,
        answerKey: question.answerKey,
        explanation: question.explanation,
        markingRubric: question.markingRubric,
        editedBy: new Types.ObjectId(userId),
        editedAt: new Date(),
        changeNote: dto.changeNote,
      } as QuestionRevision);
      question.version += 1;
      if (question.status === QuestionStatus.PUBLISHED) {
        question.status = QuestionStatus.DRAFT;
        question.publishedBy = undefined;
        question.publishedAt = undefined;
      }
    }

    const { changeNote: _changeNote, ...updates } = dto;
    Object.assign(question, updates, {
      subjectId: new Types.ObjectId(subjectId),
      topicId: new Types.ObjectId(topicId),
      classIds: classIds.map((classId) => new Types.ObjectId(classId)),
      updatedBy: new Types.ObjectId(userId),
    });
    return question.save();
  }

  async publish(id: string, userId: string, role: UserRole) {
    if (!(ACADEMIC_STAFF_ROLES as readonly UserRole[]).includes(role)) {
      throw new ForbiddenException('Only academic staff can publish questions');
    }
    this.validateObjectId(id);
    const question = await this.questionModel.findById(id).select('+answerKey');
    if (!question) throw new NotFoundException('Question not found');
    this.validateQuestionShape(question.questionType, question.options, question.answerKey, true);
    await this.validateCurriculum(
      String(question.subjectId),
      String(question.topicId),
      question.classIds.map(String),
    );
    question.status = QuestionStatus.PUBLISHED;
    question.publishedBy = new Types.ObjectId(userId);
    question.publishedAt = new Date();
    return question.save();
  }

  async archive(id: string, userId: string, role: UserRole) {
    this.validateObjectId(id);
    const question = await this.questionModel.findById(id);
    if (!question) throw new NotFoundException('Question not found');
    const isAcademic = (ACADEMIC_STAFF_ROLES as readonly UserRole[]).includes(role);
    if (!isAcademic && (role !== UserRole.TEACHER || String(question.createdBy) !== userId)) {
      throw new ForbiddenException('You can archive only questions you created');
    }
    question.status = QuestionStatus.ARCHIVED;
    return question.save();
  }

  private async validateCurriculum(subjectId: string, topicId: string, classIds: string[]) {
    const [subject, topic] = await Promise.all([
      this.subjectModel.findById(subjectId).lean(),
      this.topicModel.findById(topicId).lean(),
    ]);
    if (!subject || !subject.isActive) throw new BadRequestException('Select an active subject');
    if (!topic || !topic.isActive || String(topic.subjectId) !== subjectId) {
      throw new BadRequestException('The selected topic must be active and belong to the selected subject');
    }

    if (classIds.length) {
      const ids = [...new Set(classIds)];
      const classes = await this.classModel.find({ _id: { $in: ids }, isActive: true }).lean();
      if (classes.length !== ids.length) throw new BadRequestException('Select only active class sections');
      const offered = new Set(subject.classIds.map(String));
      if (classes.some((item) => !offered.has(String(item._id)))) {
        throw new BadRequestException('The subject is not allocated to every selected class section');
      }
    }
  }

  private async getTeacherAccess(userId: string) {
    const teacher = await this.teacherModel.findOne({
      userId: new Types.ObjectId(userId),
      isActive: true,
    }).select('_id').lean();
    if (!teacher) throw new ForbiddenException('Active teacher profile not found');
    const assignments = await this.assignmentModel.find({
      teacherId: teacher._id,
      isActive: true,
    }).select('subjectId classId').lean();
    return {
      subjectIds: [...new Map(assignments.map((item) => [String(item.subjectId), item.subjectId])).values()],
      classIds: [...new Map(assignments.map((item) => [String(item.classId), item.classId])).values()],
    };
  }

  private async assertTeacherAssignment(userId: string, subjectId: string, classIds: string[]) {
    const access = await this.getTeacherAccess(userId);
    if (!access.subjectIds.some((id) => String(id) === subjectId)) {
      throw new ForbiddenException('You are not assigned to teach this subject');
    }
    if (classIds.some((id) => !access.classIds.some((assigned) => String(assigned) === id))) {
      throw new ForbiddenException('You are not assigned to every selected class section');
    }
  }

  private async assertTeacherCanAccessQuestion(userId: string, subjectRef: unknown, classRefs: unknown) {
    const subjectId = String((subjectRef as { _id?: unknown })?._id ?? subjectRef);
    const classIds = Array.isArray(classRefs)
      ? classRefs.map((item) => String((item as { _id?: unknown })?._id ?? item))
      : [];
    await this.assertTeacherAssignment(userId, subjectId, classIds);
  }

  private validateQuestionShape(
    type: QuestionType,
    options: Array<{ key: string; text: string }>,
    answerKey?: Record<string, unknown>,
    requireComplete = false,
  ) {
    if (type === QuestionType.MCQ) {
      if (options.length === 1 || (requireComplete && options.length < 2)) {
        throw new BadRequestException('MCQ questions require at least two options');
      }
      const keys = options.map((option) => option.key.trim().toUpperCase());
      if (new Set(keys).size !== keys.length) {
        throw new BadRequestException('MCQ option keys must be unique');
      }
      const selected = answerKey?.optionKeys;
      if (selected !== undefined && (
        !Array.isArray(selected) ||
        !selected.length ||
        selected.some((key) => !keys.includes(String(key).toUpperCase()))
      )) {
        throw new BadRequestException('MCQ answerKey.optionKeys must identify existing option keys');
      }
      if (requireComplete && (!Array.isArray(selected) || !selected.length)) {
        throw new BadRequestException('Set at least one correct MCQ option before publishing');
      }
    }

    if (type === QuestionType.TRUE_FALSE && answerKey) {
      const value = answerKey.value;
      if (typeof value !== 'boolean' && value !== 'true' && value !== 'false') {
        throw new BadRequestException('True/false answerKey.value must be true or false');
      }
    }
    if (type === QuestionType.TRUE_FALSE && requireComplete && !answerKey) {
      throw new BadRequestException('Set the true/false answer before publishing');
    }
    if (
      requireComplete &&
      type !== QuestionType.MCQ &&
      type !== QuestionType.TRUE_FALSE &&
      (!answerKey || Object.keys(answerKey).length === 0)
    ) {
      throw new BadRequestException('Provide structured answer information before publishing this question');
    }
  }

  private escapeRegex(value: string) {
    return value.replace(/[.*+?^|()[\]{}\\]/g, '\\$&');
  }

  private validateObjectId(id: string) {
    if (!Types.ObjectId.isValid(id)) throw new BadRequestException('Invalid question ID');
  }

  private emptyPage(page = 1, limit = 20) {
    return {
      data: [],
      pagination: {
        total: 0,
        page,
        limit,
        totalPages: 0,
        hasNextPage: false,
        hasPreviousPage: false,
      },
    };
  }

  private handleDuplicate(error: unknown): never {
    if (error && typeof error === 'object' && Reflect.get(error, 'code') === 11000) {
      throw new ConflictException('A question with this code already exists in this school');
    }
    throw error;
  }
}
