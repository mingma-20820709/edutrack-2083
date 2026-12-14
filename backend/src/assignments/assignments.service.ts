import {
  BadRequestException, ForbiddenException, Injectable, NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types, type QueryFilter } from 'mongoose';
import { ACADEMIC_STAFF_ROLES, UserRole } from '../users/schemas/user.schema.js';
import { SchoolClass } from '../classes/schemas/class.schema.js';
import { AcademicYear, AcademicYearStatus } from '../academic-years/schemas/academic-year.schema.js';
import { Subject } from '../subjects/schemas/subject.schema.js';
import { Topic } from '../topics/schemas/topic.schema.js';
import { Question, QuestionStatus } from '../questions/schemas/question.schema.js';
import { Student, StudentStatus } from '../students/schemas/student.schema.js';
import { Teacher } from '../teachers/schemas/teacher.schema.js';
import { TeacherAssignment } from '../teacher-assignments/schemas/teacher-assignment.schema.js';
import { CreateAssignmentDto } from './dto/create-assignment.dto.js';
import { QueryAssignmentsDto } from './dto/query-assignments.dto.js';
import { UpdateAssignmentDto } from './dto/update-assignment.dto.js';
import {
  Assignment, AssignmentKind, AssignmentQuestion, AssignmentStatus,
} from './schemas/assignment.schema.js';

@Injectable()
export class AssignmentsService {
  constructor(
    @InjectModel(Assignment.name) private readonly assignmentModel: Model<Assignment>,
    @InjectModel(SchoolClass.name) private readonly classModel: Model<SchoolClass>,
    @InjectModel(AcademicYear.name) private readonly academicYearModel: Model<AcademicYear>,
    @InjectModel(Subject.name) private readonly subjectModel: Model<Subject>,
    @InjectModel(Topic.name) private readonly topicModel: Model<Topic>,
    @InjectModel(Question.name) private readonly questionModel: Model<Question>,
    @InjectModel(Student.name) private readonly studentModel: Model<Student>,
    @InjectModel(Teacher.name) private readonly teacherModel: Model<Teacher>,
    @InjectModel(TeacherAssignment.name) private readonly teacherAssignmentModel: Model<TeacherAssignment>,
  ) {}

  async create(kind: AssignmentKind, dto: CreateAssignmentDto, userId: string, role: UserRole) {
    await this.assertCanManageClassSubject(userId, role, dto.classId, dto.subjectId, dto.academicYearId);
    if (kind === AssignmentKind.HOMEWORK && !dto.dueAt) {
      throw new BadRequestException('Homework requires a due date');
    }
    if (kind === AssignmentKind.CLASSWORK && !dto.sessionDate) {
      throw new BadRequestException('Classwork requires a class session date');
    }
    const [schoolClass, subject, topic, academicYear] = await Promise.all([
      this.classModel.findById(dto.classId).lean(),
      this.subjectModel.findById(dto.subjectId).lean(),
      dto.topicId ? this.topicModel.findById(dto.topicId).lean() : Promise.resolve(null),
      this.academicYearModel.findById(dto.academicYearId).lean(),
    ]);
    if (!schoolClass || !schoolClass.isActive) throw new BadRequestException('Select an active class section');
    if (!subject || !subject.isActive) throw new BadRequestException('Select an active subject');
    if (!academicYear || academicYear.status === AcademicYearStatus.COMPLETED) {
      throw new BadRequestException('Select an upcoming or active academic year');
    }
    if (schoolClass.academicYear !== academicYear.name) {
      throw new BadRequestException('The academic year must match the selected class section');
    }
    if (!subject.classIds.some((id) => String(id) === dto.classId)) {
      throw new BadRequestException('The selected subject is not allocated to this class section');
    }
    if (dto.topicId && (!topic || !topic.isActive || String(topic.subjectId) !== dto.subjectId)) {
      throw new BadRequestException('The selected topic must belong to the selected subject');
    }

    const questionIds = [...new Set(dto.questionIds)];
    const questions = await this.questionModel.find({
      _id: { $in: questionIds.map((id) => new Types.ObjectId(id)) },
      subjectId: new Types.ObjectId(dto.subjectId),
      status: QuestionStatus.PUBLISHED,
      $or: [
        { classIds: { $size: 0 } },
        { classIds: new Types.ObjectId(dto.classId) },
      ],
      ...(dto.topicId ? { topicId: new Types.ObjectId(dto.topicId) } : {}),
    }).select('_id version marks questionText questionType questionLatex options media difficulty +answerKey +explanation +markingRubric').lean();
    if (questions.length !== questionIds.length) {
      throw new BadRequestException('Every question must be published, belong to the selected subject/topic, and be available to this class');
    }

    const students = await this.studentModel.find({
      currentClassId: new Types.ObjectId(dto.classId),
      status: StudentStatus.ACTIVE,
      ...((dto.studentIds ?? []).length ? { _id: { $in: dto.studentIds.map((id) => new Types.ObjectId(id)) } } : {}),
    }).select('_id').lean();
    if (!students.length) throw new BadRequestException('No active students are enrolled in the selected class section');
    if ((dto.studentIds ?? []).length && students.length !== questionUniqueCount(dto.studentIds)) {
      throw new BadRequestException('Every selected student must be active and belong to the selected class section');
    }

    const assignedAt = new Date(dto.assignedAt);
    const dueAt = dto.dueAt ? new Date(dto.dueAt) : undefined;
    if (dueAt && dueAt < assignedAt) throw new BadRequestException('Due date cannot be earlier than the assigned date');
    const totalMarks = questions.reduce((sum, question) => sum + question.marks, 0);
    const questionById = new Map(questions.map((question) => [String(question._id), question]));
    const orderedQuestions: AssignmentQuestion[] = questionIds.map((id, order) => {
      const question = questionById.get(id)!;
      return {
        questionId: new Types.ObjectId(id),
        questionVersion: question.version,
        marks: question.marks,
        order,
        questionText: question.questionText,
        questionType: question.questionType,
        questionLatex: question.questionLatex,
        options: question.options,
        media: question.media,
        difficulty: question.difficulty,
        answerKey: question.answerKey,
        explanation: question.explanation,
        markingRubric: question.markingRubric,
      } as AssignmentQuestion;
    });

    return this.assignmentModel.create({
      kind,
      title: dto.title,
      instructions: dto.instructions,
      classId: new Types.ObjectId(dto.classId),
      subjectId: new Types.ObjectId(dto.subjectId),
      topicId: dto.topicId ? new Types.ObjectId(dto.topicId) : undefined,
      academicYearId: new Types.ObjectId(dto.academicYearId),
      studentIds: students.map((student) => student._id),
      questions: orderedQuestions,
      totalMarks,
      assignedAt,
      dueAt,
      sessionDate: dto.sessionDate ? new Date(dto.sessionDate) : undefined,
      allowLateSubmission: dto.allowLateSubmission ?? true,
      maxAttempts: dto.maxAttempts ?? 1,
      status: AssignmentStatus.DRAFT,
      createdBy: new Types.ObjectId(userId),
    });
  }

  async findAll(query: QueryAssignmentsDto, userId: string, role: UserRole) {
    const filter: QueryFilter<Assignment> = {};
    if (query.kind) filter.kind = query.kind;
    if (query.status) filter.status = query.status;
    if (query.classId) filter.classId = new Types.ObjectId(query.classId);
    if (query.subjectId) filter.subjectId = new Types.ObjectId(query.subjectId);
    if (query.academicYearId) filter.academicYearId = new Types.ObjectId(query.academicYearId);
    if (role === UserRole.TEACHER) {
      const teacher = await this.teacherModel.findOne({ userId: new Types.ObjectId(userId), isActive: true }).select('_id').lean();
      if (!teacher) throw new ForbiddenException('Active teacher profile not found');
      const assignments = await this.teacherAssignmentModel.find({ teacherId: teacher._id, isActive: true }).select('classId subjectId academicYearId').lean();
      filter.$or = assignments.map((item) => ({ classId: item.classId, subjectId: item.subjectId, academicYearId: item.academicYearId }));
      if (!assignments.length) return this.emptyPage(query);
    } else if (!(ACADEMIC_STAFF_ROLES as readonly UserRole[]).includes(role)) {
      throw new ForbiddenException('Only teaching or academic staff can manage assignments');
    }

    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const [data, total] = await Promise.all([
      this.assignmentModel.find(filter)
        .populate('classId', 'className section')
        .populate('subjectId', 'code name')
        .populate('topicId', 'title')
        .populate('createdBy', 'displayName username')
        .sort({ assignedAt: -1, _id: -1 })
        .skip((page - 1) * limit).limit(limit).lean(),
      this.assignmentModel.countDocuments(filter),
    ]);
    return {
      data,
      pagination: {
        total, page, limit, totalPages: Math.ceil(total / limit),
        hasNextPage: page * limit < total, hasPreviousPage: page > 1,
      },
    };
  }

  async findOne(id: string, userId: string, role: UserRole) {
    const assignment = await this.findAssignment(id);
    await this.assertCanManageClassSubject(userId, role, String(assignment.classId), String(assignment.subjectId), String(assignment.academicYearId));
    return assignment.populate([
      { path: 'classId', select: 'className section' },
      { path: 'subjectId', select: 'code name' },
      { path: 'topicId', select: 'title' },
    ]);
  }

  async update(id: string, dto: UpdateAssignmentDto, userId: string, role: UserRole) {
    const assignment = await this.findAssignment(id);
    await this.assertCanManageClassSubject(
      userId, role, String(assignment.classId), String(assignment.subjectId), String(assignment.academicYearId),
    );
    if (assignment.status !== AssignmentStatus.DRAFT) {
      throw new BadRequestException('Only draft activities can be edited');
    }

    const assignedAt = dto.assignedAt ? new Date(dto.assignedAt) : assignment.assignedAt;
    const dueAt = dto.dueAt ? new Date(dto.dueAt) : assignment.dueAt;
    if (dueAt && dueAt < assignedAt) {
      throw new BadRequestException('Due date cannot be earlier than the assigned date');
    }
    if (assignment.kind === AssignmentKind.HOMEWORK && !dueAt) {
      throw new BadRequestException('Homework requires a due date');
    }
    if (assignment.kind === AssignmentKind.CLASSWORK && !(dto.sessionDate || assignment.sessionDate)) {
      throw new BadRequestException('Classwork requires a class session date');
    }

    if (dto.title !== undefined) assignment.title = dto.title;
    if (dto.instructions !== undefined) assignment.instructions = dto.instructions;
    assignment.assignedAt = assignedAt;
    if (dto.dueAt) assignment.dueAt = dueAt;
    if (dto.sessionDate) assignment.sessionDate = new Date(dto.sessionDate);
    if (dto.allowLateSubmission !== undefined) assignment.allowLateSubmission = dto.allowLateSubmission;
    if (dto.maxAttempts !== undefined) assignment.maxAttempts = dto.maxAttempts;
    return assignment.save();
  }

  async publish(id: string, userId: string, role: UserRole) {
    const assignment = await this.findAssignment(id);
    await this.assertCanManageClassSubject(userId, role, String(assignment.classId), String(assignment.subjectId), String(assignment.academicYearId));
    if (assignment.status !== AssignmentStatus.DRAFT) {
      throw new BadRequestException('Only draft assignments can be published');
    }
    if (!assignment.questions.length) throw new BadRequestException('Add at least one question before publishing');
    assignment.status = AssignmentStatus.PUBLISHED;
    assignment.publishedBy = new Types.ObjectId(userId);
    assignment.publishedAt = new Date();
    return assignment.save();
  }

  async close(id: string, userId: string, role: UserRole) {
    const assignment = await this.findAssignment(id);
    await this.assertCanManageClassSubject(userId, role, String(assignment.classId), String(assignment.subjectId), String(assignment.academicYearId));
    if (assignment.status !== AssignmentStatus.PUBLISHED) {
      throw new BadRequestException('Only published assignments can be closed');
    }
    assignment.status = AssignmentStatus.CLOSED;
    assignment.closedAt = new Date();
    return assignment.save();
  }

  async findAssignment(id: string) {
    if (!Types.ObjectId.isValid(id)) throw new BadRequestException('Invalid assignment ID');
    const assignment = await this.assignmentModel.findById(id)
      .select('+questions.answerKey +questions.explanation +questions.markingRubric');
    if (!assignment) throw new NotFoundException('Assignment not found');
    return assignment;
  }

  async assertCanManageClassSubject(userId: string, role: UserRole, classId: string, subjectId: string, academicYearId?: string) {
    if ((ACADEMIC_STAFF_ROLES as readonly UserRole[]).includes(role)) return;
    if (role !== UserRole.TEACHER) throw new ForbiddenException('You cannot manage this assignment');
    const teacher = await this.teacherModel.findOne({
      userId: new Types.ObjectId(userId), isActive: true,
    }).select('_id').lean();
    if (!teacher) throw new ForbiddenException('Active teacher profile not found');
    const assigned = await this.teacherAssignmentModel.exists({
      teacherId: teacher._id,
      classId: new Types.ObjectId(classId),
      subjectId: new Types.ObjectId(subjectId),
      ...(academicYearId ? { academicYearId: new Types.ObjectId(academicYearId) } : {}),
      isActive: true,
    });
    if (!assigned) throw new ForbiddenException('You are not assigned to this class section and subject');
  }

  private emptyPage(query: QueryAssignmentsDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    return { data: [], pagination: { total: 0, page, limit, totalPages: 0, hasNextPage: false, hasPreviousPage: false } };
  }
}

function questionUniqueCount(ids: string[]) {
  return new Set(ids).size;
}
