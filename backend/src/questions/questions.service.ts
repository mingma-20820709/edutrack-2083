import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types, type QueryFilter } from 'mongoose';
import { ACADEMIC_STAFF_ROLES, UserRole } from '../users/schemas/user.schema.js';
import { SchoolClass } from '../classes/schemas/class.schema.js';
import { Subject } from '../subjects/schemas/subject.schema.js';
import { Topic } from '../topics/schemas/topic.schema.js';
import { Teacher } from '../teachers/schemas/teacher.schema.js';
import { TeacherAssignment } from '../teacher-assignments/schemas/teacher-assignment.schema.js';
import {
  CurriculumQuestion,
  QuestionStatus,
  QuestionType,
} from './schemas/question.schema.js';
import { CreateQuestionDto } from './dto/create-question.dto.js';
import { UpdateQuestionDto } from './dto/update-question.dto.js';
import { QueryQuestionsDto } from './dto/query-questions.dto.js';

export interface QuestionActor {
  userId: string;
  role: UserRole;
}

@Injectable()
export class QuestionsService {
  constructor(
    @InjectModel(CurriculumQuestion.name)
    private readonly questionModel: Model<CurriculumQuestion>,
    @InjectModel(Subject.name)
    private readonly subjectModel: Model<Subject>,
    @InjectModel(Topic.name)
    private readonly topicModel: Model<Topic>,
    @InjectModel(SchoolClass.name)
    private readonly classModel: Model<SchoolClass>,
    @InjectModel(Teacher.name)
    private readonly teacherModel: Model<Teacher>,
    @InjectModel(TeacherAssignment.name)
    private readonly teacherAssignmentModel: Model<TeacherAssignment>,
  ) {}

  async create(dto: CreateQuestionDto, actor: QuestionActor) {
    const subject = await this.findActiveSubject(dto.subjectId);
    await this.assertTopic(dto.topicId, dto.subjectId);
    const classIds = this.normalizeIds(dto.classIds ?? []);

    if (actor.role === UserRole.TEACHER && classIds.length === 0) {
      throw new BadRequestException(
        'Teachers must select at least one assigned class for a question',
      );
    }

    await this.assertClasses(classIds);
    await this.assertTeacherAccess(actor, dto.subjectId, classIds);

    const payload = {
      ...dto,
      subjectId: new Types.ObjectId(dto.subjectId),
      topicId: new Types.ObjectId(dto.topicId),
      classIds: classIds.map((id) => new Types.ObjectId(id)),
      options: dto.options ?? [],
      media: dto.media ?? [],
      tags: (dto.tags ?? []).map((tag) => tag.trim()).filter(Boolean),
      createdBy: new Types.ObjectId(actor.userId),
      status: QuestionStatus.DRAFT,
      version: 1,
    };

    this.validateQuestionContent(payload);
    return this.questionModel.create(payload);
  }

  async findAll(query: QueryQuestionsDto, actor: QuestionActor) {
    const filter: QueryFilter<CurriculumQuestion> = {};
    if (query.subjectId) filter.subjectId = new Types.ObjectId(query.subjectId);
    if (query.topicId) filter.topicId = new Types.ObjectId(query.topicId);
    if (query.questionType) filter.questionType = query.questionType;
    if (query.difficulty) filter.difficulty = query.difficulty;
    if (query.status) filter.status = query.status;

    if (query.search?.trim()) {
      const escaped = query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.questionText = { $regex: escaped, $options: 'i' };
    }

    if (actor.role === UserRole.TEACHER) {
      const teacher = await this.findTeacher(actor.userId);
      const assignments = await this.teacherAssignmentModel
        .find({ teacherId: teacher._id, isActive: true })
        .select('subjectId classId')
        .lean();
      const subjectIds = [...new Set(assignments.map((item) => item.subjectId.toString()))];
      const classIds = [...new Set(assignments.map((item) => item.classId.toString()))];
      const allowedSubjectIds = query.subjectId
        ? subjectIds.filter((id) => id === query.subjectId)
        : subjectIds;

      if (allowedSubjectIds.length === 0) {
        return this.emptyPage(query);
      }
      filter.subjectId = { $in: allowedSubjectIds.map((id) => new Types.ObjectId(id)) };

      const visibleClassIds = query.classId
        ? classIds.filter((id) => id === query.classId)
        : classIds;
      if (query.classId && visibleClassIds.length === 0) {
        return this.emptyPage(query);
      }
      filter.$and = [
        {
          $or: [
            { classIds: { $size: 0 } },
            { classIds: { $in: visibleClassIds.map((id) => new Types.ObjectId(id)) } },
          ],
        },
      ];
    } else if (query.classId) {
      filter.$or = [
        { classIds: { $size: 0 } },
        { classIds: new Types.ObjectId(query.classId) },
      ];
    }

    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const [data, total] = await Promise.all([
      this.questionModel.find(filter)
        .select('-answerKey -explanation -markingRubric')
        .populate('subjectId', 'code name')
        .populate('topicId', 'title chapterNumber')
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

  async findOne(id: string, actor: QuestionActor) {
    this.assertObjectId(id);
    const question = await this.questionModel.findById(id)
      .select('+answerKey +explanation +markingRubric')
      .populate('subjectId', 'code name')
      .populate('topicId', 'title chapterNumber')
      .lean();

    if (!question) throw new NotFoundException('Question not found');
    await this.assertTeacherAccess(
      actor,
      question.subjectId instanceof Types.ObjectId
        ? question.subjectId.toString()
        : String((question.subjectId as { _id: Types.ObjectId })._id),
      question.classIds.map((item) => item.toString()),
    );
    return question;
  }

  async update(id: string, dto: UpdateQuestionDto, actor: QuestionActor) {
    this.assertObjectId(id);
    const question = await this.questionModel.findById(id)
      .select('+answerKey +explanation +markingRubric');
    if (!question) throw new NotFoundException('Question not found');

    await this.assertTeacherAccess(actor, question.subjectId.toString(), question.classIds.map((item) => item.toString()));

    const subjectId = dto.subjectId ?? question.subjectId.toString();
    const topicId = dto.topicId ?? question.topicId.toString();
    await this.findActiveSubject(subjectId);
    await this.assertTopic(topicId, subjectId);

    const classIds = dto.classIds === undefined
      ? question.classIds.map((item) => item.toString())
      : this.normalizeIds(dto.classIds);
    await this.assertClasses(classIds);
    await this.assertTeacherAccess(actor, subjectId, classIds);

    const previous = question.toObject();
    Object.assign(question, dto);
    question.subjectId = new Types.ObjectId(subjectId);
    question.topicId = new Types.ObjectId(topicId);
    question.classIds = classIds.map((item) => new Types.ObjectId(item));
    if (dto.tags !== undefined) {
      question.tags = dto.tags.map((tag) => tag.trim()).filter(Boolean);
    }
    question.updatedBy = new Types.ObjectId(actor.userId);

    this.validateQuestionContent(question);
    const contentChanged = [
      'subjectId', 'topicId', 'classIds', 'questionType', 'questionText',
      'questionLatex', 'options', 'media', 'answerKey', 'explanation',
      'markingRubric', 'difficulty', 'marks', 'negativeMarks', 'tags',
    ].some((key) => JSON.stringify((previous as Record<string, unknown>)[key]) !==
      JSON.stringify((question.toObject() as Record<string, unknown>)[key]));

    if (contentChanged) {
      question.version += 1;
      if (question.status === QuestionStatus.PUBLISHED) {
        question.status = QuestionStatus.DRAFT;
      }
    }
    return question.save();
  }

  async publish(id: string, actor: QuestionActor) {
    this.assertObjectId(id);
    const question = await this.questionModel.findById(id)
      .select('+answerKey +markingRubric');
    if (!question) throw new NotFoundException('Question not found');
    await this.assertTeacherAccess(actor, question.subjectId.toString(), question.classIds.map((item) => item.toString()));
    this.validateQuestionContent(question);

    if (
      [QuestionType.MCQ, QuestionType.TRUE_FALSE, QuestionType.FILL_BLANK]
        .includes(question.questionType) &&
      (!question.answerKey || Object.keys(question.answerKey).length === 0)
    ) {
      throw new BadRequestException('An answer key is required before publishing this question');
    }
    if (question.questionType === QuestionType.MCQ && question.options.length < 2) {
      throw new BadRequestException('An MCQ requires at least two options');
    }

    question.status = QuestionStatus.PUBLISHED;
    question.updatedBy = new Types.ObjectId(actor.userId);
    return question.save();
  }

  async archive(id: string, actor: QuestionActor) {
    this.assertObjectId(id);
    const question = await this.questionModel.findById(id);
    if (!question) throw new NotFoundException('Question not found');
    await this.assertTeacherAccess(actor, question.subjectId.toString(), question.classIds.map((item) => item.toString()));
    question.status = QuestionStatus.ARCHIVED;
    question.updatedBy = new Types.ObjectId(actor.userId);
    return question.save();
  }

  private async findActiveSubject(id: string) {
    this.assertObjectId(id);
    const subject = await this.subjectModel.findOne({ _id: id, isActive: true }).lean();
    if (!subject) throw new NotFoundException('Active subject not found');
    return subject;
  }

  private async assertTopic(topicId: string, subjectId: string) {
    this.assertObjectId(topicId);
    const topic = await this.topicModel.findOne({
      _id: topicId,
      subjectId: new Types.ObjectId(subjectId),
      isActive: true,
    }).lean();
    if (!topic) throw new BadRequestException('Topic does not belong to the selected active subject');
  }

  private async assertClasses(classIds: string[]) {
    if (classIds.length === 0) return;
    const found = await this.classModel.find({
      _id: { $in: classIds.map((id) => new Types.ObjectId(id)) },
      isActive: true,
    }).select('_id').lean();
    if (found.length !== classIds.length) {
      throw new BadRequestException('One or more selected classes are invalid or inactive');
    }
  }

  private async assertTeacherAccess(actor: QuestionActor, subjectId: string, classIds: string[]) {
    if (actor.role !== UserRole.TEACHER) {
      if (!ACADEMIC_STAFF_ROLES.includes(actor.role as (typeof ACADEMIC_STAFF_ROLES)[number])) {
        throw new ForbiddenException('You cannot manage curriculum questions');
      }
      return;
    }

    const teacher = await this.findTeacher(actor.userId);
    const filter: Record<string, unknown> = {
      teacherId: teacher._id,
      subjectId: new Types.ObjectId(subjectId),
      isActive: true,
    };
    if (classIds.length > 0) {
      filter.classId = { $in: classIds.map((id) => new Types.ObjectId(id)) };
    }
    const assigned = await this.teacherAssignmentModel.exists(filter);
    if (!assigned) {
      throw new ForbiddenException('You are not assigned to this subject and class');
    }
  }

  private async findTeacher(userId: string) {
    const teacher = await this.teacherModel.findOne({
      userId: new Types.ObjectId(userId),
      isActive: true,
    }).select('_id').lean();
    if (!teacher) throw new ForbiddenException('Active teacher profile not found');
    return teacher;
  }

  private normalizeIds(values: string[]) {
    const unique = [...new Set(values)];
    unique.forEach((id) => this.assertObjectId(id));
    return unique;
  }

  private assertObjectId(id: string) {
    if (!Types.ObjectId.isValid(id)) throw new BadRequestException('Invalid ID format');
  }

  private validateQuestionContent(question: {
    questionType: QuestionType;
    options?: Array<{ key: string }>;
    marks?: number;
    negativeMarks?: number;
  }) {
    if (question.questionType === QuestionType.MCQ) {
      const options = question.options ?? [];
      const keys = options.map((option) => option.key.trim().toLowerCase());
      if (keys.length > 0 && (keys.length < 2 || new Set(keys).size !== keys.length)) {
        throw new BadRequestException('MCQ options must contain at least two unique option keys');
      }
    }
    if (
      question.marks !== undefined &&
      question.negativeMarks !== undefined &&
      question.negativeMarks > question.marks
    ) {
      throw new BadRequestException('Negative marks cannot exceed the question marks');
    }
  }

  private emptyPage(query: QueryQuestionsDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    return {
      data: [],
      pagination: { total: 0, page, limit, totalPages: 0, hasNextPage: false, hasPreviousPage: page > 1 },
    };
  }
}
