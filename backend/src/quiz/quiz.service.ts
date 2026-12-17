import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import { ACADEMIC_STAFF_ROLES, UserRole } from '../users/schemas/user.schema.js';
import { Question } from './schemas/question.schema.js';
import { SharedAcademicQuestion } from './schemas/shared-academic-question.schema.js';
import { AcademicManagementService } from '../academic-management/academic-management.service.js';
import {
  ApproveQuestionDto,
  CreateQuestionDto,
  QueryQuestionsDto,
  UpdateQuestionDto,
} from './dto/index.js';

@Injectable()
export class QuizService {
  constructor(
    @InjectModel(Question.name)
    private readonly questionModel: Model<Question>,
    @InjectModel(SharedAcademicQuestion.name)
    private readonly sharedQuestionModel: Model<SharedAcademicQuestion>,
    private readonly academicManagement: AcademicManagementService,
  ) {}

  private resolveCorrectAnswer(
    type: string,
    options?: Array<{ text: string; isCorrect?: boolean }>,
    correctAnswer?: string,
  ): string {
    const trimmed = correctAnswer?.trim();
    if (trimmed) return trimmed;
    if ((type === 'mcq' || type === 'multiple_choice' || type === 'image_based' || type === 'audio_based') && options?.length) {
      const correct = options.filter((o) => o.isCorrect).map((o) => o.text.trim()).filter(Boolean);
      if (correct.length) return correct.join(', ');
    }
    throw new BadRequestException('Provide a correct answer or mark at least one option as correct');
  }

  private async assertTeacherQuestionAccess(userId: string, subject: string, classLevel: string) {
    const scope = await this.academicManagement.findTeacherQuestionScope(userId);
    if (!scope.some((item) => item.subject === subject && item.classLevel === classLevel)) {
      throw new ForbiddenException('Teachers can manage questions only for their currently assigned subjects and classes');
    }
  }

  async create(
    dto: CreateQuestionDto,
    userId: string,
    schoolId: string,
    role?: UserRole,
  ) {
    if (role === UserRole.TEACHER) {
      await this.assertTeacherQuestionAccess(userId, dto.subject, dto.classLevel);
    }
    const correctAnswer = this.resolveCorrectAnswer(dto.type, dto.options, dto.correctAnswer);
    const approvalStatus = dto.approvalStatus === 'draft' ? 'draft' : 'pending';
    const question = new this.questionModel({
      ...dto,
      correctAnswer,
      schoolId: new Types.ObjectId(schoolId),
      eventId: dto.eventId ? new Types.ObjectId(dto.eventId) : undefined,
      createdBy: new Types.ObjectId(userId),
      isApproved: false,
      approvalStatus,
      version: 1,
      revisions: [],
    });
    return question.save();
  }

  async findAll(
    schoolId: string,
    query: QueryQuestionsDto,
    userId?: string,
    role?: UserRole,
  ) {
    const filter: Record<string, unknown> = { schoolId: new Types.ObjectId(schoolId) };

    if (query.subject) filter.subject = query.subject;
    if (query.classLevel) filter.classLevel = query.classLevel;
    if (query.topic) filter.topic = query.topic;
    if (query.category) filter.category = query.category;
    if (query.type) filter.type = query.type;
    if (query.difficulty) filter.difficulty = query.difficulty;
    if (query.language) filter.language = query.language;
    if (query.visibility) filter.visibility = query.visibility;
    if (query.approvalStatus) filter.approvalStatus = query.approvalStatus;
    if (query.eventId) filter.eventId = new Types.ObjectId(query.eventId);
    if (query.isApproved !== undefined) filter.isApproved = query.isApproved;

    if (query.search?.trim()) {
      const escaped = query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { text: { $regex: escaped, $options: 'i' } },
        { textNepali: { $regex: escaped, $options: 'i' } },
        { topic: { $regex: escaped, $options: 'i' } },
        { subject: { $regex: escaped, $options: 'i' } },
      ];
    }

    // Teachers see only the subject/class combinations assigned to them
    // in the current academic year. The browser's filters are never trusted
    // as an authorization boundary.
    const andFilters: Record<string, unknown>[] = [];
    if (role === UserRole.TEACHER && userId) {
      const scope = await this.academicManagement.findTeacherQuestionScope(userId);
      andFilters.push(scope.length
        ? { $or: scope.map((item) => ({ subject: item.subject, classLevel: item.classLevel })) }
        : { _id: { $exists: false } });
    }

    // Private questions are visible only to their creator or academic staff.
    if (
      userId &&
      role &&
      !(ACADEMIC_STAFF_ROLES as readonly UserRole[]).includes(role)
    ) {
      andFilters.push({
        $or: [
          { visibility: { $ne: 'private' } },
          { createdBy: new Types.ObjectId(userId) },
        ],
      });
    }
    if (andFilters.length) filter.$and = andFilters;

    const page = Math.max(parseInt(String(query.page ?? 1), 10) || 1, 1);
    const limit = Math.min(
      Math.max(parseInt(String(query.limit ?? 20), 10) || 20, 1),
      100,
    );
    const skip = (page - 1) * limit;

    const sortField = query.sortBy ?? 'createdAt';
    const sortDir = query.sortOrder === 'asc' ? 1 : -1;

    const [data, total] = await Promise.all([
      this.questionModel
        .find(filter)
        .sort({ [sortField]: sortDir, _id: -1 })
        .skip(skip)
        .limit(limit)
        .populate('createdBy', 'displayName username')
        .populate('approvedBy', 'displayName username')
        .lean(),
      this.questionModel.countDocuments(filter),
    ]);

    // Attach only this school's sharing workflow state to its own question rows.
    // Reviewer/source metadata remains confined to the platform review endpoint.
    const shareRecords = data.length
      ? await this.sharedQuestionModel.find({
          sourceSchoolId: new Types.ObjectId(schoolId),
          sourceQuestionId: { $in: data.map((question) => question._id) },
          sourceVersion: { $in: data.map((question) => question.version ?? 1) },
        }).select('sourceQuestionId sourceVersion status reviewNote reviewedAt').lean()
      : [];
    const shareByKey = new Map(
      shareRecords.map((record) => [`${String(record.sourceQuestionId)}:${record.sourceVersion}`, record]),
    );
    const dataWithSharing = data.map((question) => {
      const share = shareByKey.get(`${String(question._id)}:${question.version ?? 1}`);
      return {
        ...question,
        sharingStatus: share?.status,
        sharingReviewNote: share?.status === 'rejected' ? share.reviewNote : undefined,
        sharingReviewedAt: share?.reviewedAt,
      };
    });

    return {
      data: dataWithSharing,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        hasNextPage: skip + data.length < total,
        hasPreviousPage: page > 1,
      },
    };
  }

  async findOne(id: string, schoolId: string, userId?: string, role?: UserRole) {
    if (!isValidObjectId(id)) {
      throw new BadRequestException('Invalid question ID');
    }
    const question = await this.questionModel.findOne({
      _id: new Types.ObjectId(id),
      schoolId: new Types.ObjectId(schoolId),
    });
    if (!question) {
      throw new NotFoundException('Question not found');
    }
    if (role === UserRole.TEACHER && userId) {
      await this.assertTeacherQuestionAccess(userId, question.subject, question.classLevel);
    }
    return question;
  }

  async update(
    id: string,
    dto: UpdateQuestionDto,
    userId: string,
    schoolId: string,
    role?: UserRole,
  ) {
    const question = await this.findOne(id, schoolId);

    if (role === UserRole.TEACHER) {
      await this.assertTeacherQuestionAccess(userId, question.subject, question.classLevel);
    }

    if (
      role &&
      !(ACADEMIC_STAFF_ROLES as readonly UserRole[]).includes(role) &&
      String(question.createdBy) !== userId
    ) {
      throw new ForbiddenException('You can edit only questions you created');
    }

    const contentChanged =
      dto.text !== undefined ||
      dto.textNepali !== undefined ||
      dto.correctAnswer !== undefined ||
      dto.correctAnswerNepali !== undefined ||
      dto.explanation !== undefined ||
      dto.explanationNepali !== undefined ||
      dto.type !== undefined ||
      dto.options !== undefined ||
      dto.marks !== undefined ||
      dto.negativeMarks !== undefined;

    if (contentChanged) {
      question.revisions = question.revisions || [];
      question.revisions.push({
        version: question.version ?? 1,
        text: question.text,
        textNepali: question.textNepali,
        type: question.type,
        options: question.options,
        correctAnswer: question.correctAnswer,
        correctAnswerNepali: question.correctAnswerNepali,
        explanation: question.explanation,
        explanationNepali: question.explanationNepali,
        marks: question.marks ?? 1,
        negativeMarks: question.negativeMarks ?? 0,
        editedBy: new Types.ObjectId(userId),
        editedAt: new Date(),
        note: dto.revisionNote,
      });
      question.version = (question.version ?? 1) + 1;
    }

    if (question.isApproved && contentChanged) {
      question.isApproved = false;
      question.approvalStatus = 'pending';
      question.approvedBy = undefined;
      question.approvedAt = undefined;
    }

    const { revisionNote: _note, eventId, approvalStatus, ...rest } = dto;
    Object.assign(question, rest);
    if (eventId !== undefined) {
      question.eventId = eventId ? new Types.ObjectId(eventId) : undefined;
    }

    const nextType = dto.type ?? question.type;
    const nextOptions = dto.options ?? question.options;
    const nextCorrect = dto.correctAnswer !== undefined ? dto.correctAnswer : question.correctAnswer;
    question.correctAnswer = this.resolveCorrectAnswer(nextType, nextOptions, nextCorrect);

    if (approvalStatus && !question.isApproved) {
      question.approvalStatus = approvalStatus;
    }

    return question.save();
  }

  async approve(
    id: string,
    dto: ApproveQuestionDto,
    approverId: string,
    schoolId: string,
  ) {
    const question = await this.findOne(id, schoolId);
    question.isApproved = dto.isApproved;
    question.approvalStatus = dto.isApproved ? 'approved' : (dto.rejectionReason ? 'rejected' : 'pending');
    question.rejectionReason = dto.isApproved ? undefined : dto.rejectionReason;
    question.approvedBy = new Types.ObjectId(approverId);
    question.approvedAt = new Date();
    return question.save();
  }

  async submitForSharing(id: string, schoolId: string, userId: string, role: UserRole) {
    if (!isValidObjectId(id)) throw new BadRequestException('Invalid question ID');
    const question = await this.questionModel.findOne({
      _id: new Types.ObjectId(id),
      schoolId: new Types.ObjectId(schoolId),
    });
    if (!question) throw new NotFoundException('Question not found');
    if (!question.isApproved || question.approvalStatus !== 'approved') {
      throw new BadRequestException('Only school-approved academic questions can be submitted to the shared library');
    }
    const isAcademicStaff = (ACADEMIC_STAFF_ROLES as readonly UserRole[]).includes(role);
    if (!isAcademicStaff && String(question.createdBy) !== userId) {
      throw new ForbiddenException('You can share only questions you created');
    }

    const key = { sourceQuestionId: question._id, sourceVersion: question.version ?? 1 };
    const existing = await this.sharedQuestionModel.findOne(key);
    if (existing?.status === 'approved' || existing?.status === 'pending') return existing;
    const snapshot = {
      sourceQuestionId: question._id,
      sourceSchoolId: new Types.ObjectId(schoolId),
      submittedBy: new Types.ObjectId(userId),
      sourceVersion: question.version ?? 1,
      text: question.text,
      textNepali: question.textNepali,
      type: question.type,
      options: question.options ?? [],
      correctAnswer: question.correctAnswer,
      correctAnswerNepali: question.correctAnswerNepali,
      explanation: question.explanation,
      explanationNepali: question.explanationNepali,
      category: question.category,
      subject: question.subject,
      classLevel: question.classLevel,
      topic: question.topic,
      difficulty: question.difficulty,
      language: question.language,
      marks: question.marks ?? 1,
      negativeMarks: question.negativeMarks ?? 0,
      timeLimitSeconds: question.timeLimitSeconds,
      mediaUrl: question.mediaUrl,
      mediaType: question.mediaType,
      status: 'pending' as const,
      reviewedBy: undefined,
      reviewedAt: undefined,
      reviewNote: undefined,
    };
    if (existing) {
      Object.assign(existing, snapshot);
      return existing.save();
    }
    return new this.sharedQuestionModel(snapshot).save();
  }

  async findSharedQuestions(query: QueryQuestionsDto, role: UserRole) {
    const isPlatformAdmin = role === UserRole.PLATFORM_ADMIN;
    const filter: Record<string, unknown> = {
      status: isPlatformAdmin ? (query.approvalStatus ?? 'pending') : 'approved',
    };
    if (query.subject) filter.subject = query.subject;
    if (query.classLevel) filter.classLevel = query.classLevel;
    if (query.topic) filter.topic = query.topic;
    if (query.type) filter.type = query.type;
    if (query.difficulty) filter.difficulty = query.difficulty;
    if (query.language) filter.language = query.language;
    if (query.search?.trim()) {
      const escaped = query.search.trim().replace(/[.*+?^\${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { text: { $regex: escaped, $options: 'i' } },
        { textNepali: { $regex: escaped, $options: 'i' } },
        { category: { $regex: escaped, $options: 'i' } },
        { subject: { $regex: escaped, $options: 'i' } },
        { topic: { $regex: escaped, $options: 'i' } },
      ];
    }
    const page = Math.max(Number(query.page ?? 1), 1);
    const limit = Math.min(Math.max(Number(query.limit ?? 20), 1), 100);
    const skip = (page - 1) * limit;
    const dataQuery = this.sharedQuestionModel.find(filter)
      .select(isPlatformAdmin ? '' : '-sourceSchoolId -sourceQuestionId -submittedBy -reviewedBy -reviewNote')
      .sort({ createdAt: -1, _id: -1 }).skip(skip).limit(limit);
    if (isPlatformAdmin) {
      dataQuery
        .populate('submittedBy', 'displayName username')
        .populate('sourceSchoolId', 'name code');
    }
    const [data, total] = await Promise.all([
      dataQuery.lean(),
      this.sharedQuestionModel.countDocuments(filter),
    ]);
    return {
      data,
      pagination: {
        total, page, limit, totalPages: Math.ceil(total / limit),
        hasNextPage: skip + data.length < total, hasPreviousPage: page > 1,
      },
    };
  }

  async reviewSharedQuestion(id: string, dto: ApproveQuestionDto, reviewerId: string) {
    if (!dto.isApproved && !dto.rejectionReason?.trim()) {
      throw new BadRequestException('A review note is required when rejecting a shared question');
    }
    if (!isValidObjectId(id)) throw new BadRequestException('Invalid shared question ID');
    const question = await this.sharedQuestionModel.findById(id);
    if (!question) throw new NotFoundException('Shared academic question not found');
    question.status = dto.isApproved ? 'approved' : 'rejected';
    question.reviewedBy = new Types.ObjectId(reviewerId);
    question.reviewedAt = new Date();
    question.reviewNote = dto.isApproved ? undefined : dto.rejectionReason;
    return question.save();
  }

  async remove(id: string, schoolId: string) {
    const question = await this.findOne(id, schoolId);
    if (question.isApproved) {
      throw new BadRequestException(
        'Cannot delete an approved question. Revoke approval first.',
      );
    }
    return question.deleteOne();
  }
}
