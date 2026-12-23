import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types, type QueryFilter } from 'mongoose';
import { ACADEMIC_STAFF_ROLES, TEACHING_STAFF_ROLES, UserRole } from '../users/schemas/user.schema.js';
import { SchoolClass } from '../classes/schemas/class.schema.js';
import { Subject } from '../subjects/schemas/subject.schema.js';
import { Topic } from '../topics/schemas/topic.schema.js';
import { AcademicYear } from '../academic-years/schemas/academic-year.schema.js';
import { Student, StudentStatus } from '../students/schemas/student.schema.js';
import { StudentWeakness } from '../weaknesses/schemas/student-weakness.schema.js';
import { Enrollment, EnrollmentStatus } from '../enrollments/schemas/enrollment.schema.js';
import { Teacher } from '../teachers/schemas/teacher.schema.js';
import { TeacherAssignment } from '../teacher-assignments/schemas/teacher-assignment.schema.js';
import { AssessmentObservationValue, CurriculumQuestion, QuestionAssessmentMode, QuestionAssessmentCriterion, QuestionDifficulty, QuestionStatus } from '../questions/schemas/question.schema.js';
import {
  Assignment,
  AssignmentKind,
  AssignmentQuestionSnapshot,
  AssignmentStatus,
} from './schemas/assignment.schema.js';
import { CreateAssignmentDto } from './dto/create-assignment.dto.js';
import { UpdateAssignmentDto } from './dto/update-assignment.dto.js';
import { QueryAssignmentsDto } from './dto/query-assignments.dto.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { NotificationCategory } from '../notifications/schemas/notification.schema.js';
import { AcademicPeriod, AcademicSessionType } from '../academic-management/schemas/period.schema.js';
import { Timetable, TimetableStatus, TimetableDay } from '../academic-management/schemas/timetable.schema.js';

export interface AssignmentActor {
  userId: string;
  role: UserRole;
}

@Injectable()
export class AssignmentsService {
  constructor(
    @InjectModel(Assignment.name)
    private readonly assignmentModel: Model<Assignment>,
    @InjectModel(SchoolClass.name)
    private readonly classModel: Model<SchoolClass>,
    @InjectModel(Subject.name)
    private readonly subjectModel: Model<Subject>,
    @InjectModel(Topic.name)
    private readonly topicModel: Model<Topic>,
    @InjectModel(AcademicYear.name)
    private readonly academicYearModel: Model<AcademicYear>,
    @InjectModel(Student.name)
    private readonly studentModel: Model<Student>,
    @InjectModel(Enrollment.name)
    private readonly enrollmentModel: Model<Enrollment>,
    @InjectModel(Teacher.name)
    private readonly teacherModel: Model<Teacher>,
    @InjectModel(TeacherAssignment.name)
    private readonly teacherAssignmentModel: Model<TeacherAssignment>,
    @InjectModel(CurriculumQuestion.name)
    private readonly questionModel: Model<CurriculumQuestion>,
    @InjectModel(AcademicPeriod.name)
    private readonly periodModel: Model<AcademicPeriod>,
    @InjectModel(Timetable.name)
    private readonly timetableModel: Model<Timetable>,
    @InjectModel(StudentWeakness.name)
    private readonly weaknessModel: Model<StudentWeakness>,
    private readonly notificationsService: NotificationsService,
  ) {}

  createClasswork(dto: CreateAssignmentDto & { sessionDate: string }, actor: AssignmentActor) {
    return this.create(AssignmentKind.CLASSWORK, dto, actor);
  }

  createHomework(dto: CreateAssignmentDto & { dueAt: string }, actor: AssignmentActor) {
    return this.create(AssignmentKind.HOMEWORK, dto, actor);
  }

  private async create(kind: AssignmentKind, dto: CreateAssignmentDto & { sessionDate?: string; dueAt?: string }, actor: AssignmentActor) {
    this.assertObjectId(dto.classId);
    this.assertObjectId(dto.subjectId);
    this.assertObjectId(dto.academicYearId);
    this.assertObjectId(dto.periodId);
    if (!Object.values(AcademicSessionType).includes(dto.sessionType as AcademicSessionType)) throw new BadRequestException('Invalid timetable session type');
    if (!Object.values(TimetableDay).includes(dto.dayOfWeek as TimetableDay)) throw new BadRequestException('Invalid timetable day');
    if (dto.topicId) this.assertObjectId(dto.topicId);

    const [schoolClass, subject, academicYear] = await Promise.all([
      this.classModel.findOne({ _id: dto.classId, isActive: true }).lean(),
      this.subjectModel.findOne({ _id: dto.subjectId, isActive: true }).lean(),
      this.academicYearModel.findById(dto.academicYearId).lean(),
    ]);
    if (!schoolClass) throw new NotFoundException('Active class and section not found');
    if (!subject) throw new NotFoundException('Active subject not found');
    if (!academicYear) throw new NotFoundException('Academic year not found');
    if (schoolClass.academicYear !== academicYear.name) {
      throw new BadRequestException('The selected class does not belong to the selected academic year');
    }
    if (subject.classIds.length > 0 && !subject.classIds.some((id) => id.toString() === dto.classId)) {
      throw new BadRequestException('The selected subject is not allocated to this class');
    }

    if (dto.topicId) {
      const topic = await this.topicModel.findOne({
        _id: new Types.ObjectId(dto.topicId),
        subjectId: new Types.ObjectId(dto.subjectId),
        isActive: true,
      }).select('_id').lean();
      if (!topic) {
        throw new BadRequestException('The selected topic must be active and belong to the selected subject');
      }
    }

    await this.assertTeacherAssignment(actor, dto.classId, dto.subjectId, dto.academicYearId);
    const period = await this.periodModel.findOne({
      _id: new Types.ObjectId(dto.periodId),
      academicYearId: new Types.ObjectId(dto.academicYearId),
      sessionType: dto.sessionType,
      isActive: true,
    } as never).select('_id periodNumber').lean();
    if (!period) throw new BadRequestException('Select an active period in the selected academic year and session');
    const timetable = await this.timetableModel.findOne({
      classId: new Types.ObjectId(dto.classId),
      academicYearId: new Types.ObjectId(dto.academicYearId),
      sessionType: dto.sessionType,
      status: TimetableStatus.PUBLISHED,
    } as never).select('entries').lean() as unknown as {
      entries: Array<{
        dayOfWeek: TimetableDay;
        periodId: Types.ObjectId;
        subjectId: Types.ObjectId;
        teacherId: Types.ObjectId;
      }>;
    } | null;
    if (!timetable) throw new BadRequestException('The selected class has no published timetable for this session');
    const timetableEntry = timetable.entries.find((entry) =>
      entry.dayOfWeek === dto.dayOfWeek &&
      entry.periodId.toString() === dto.periodId &&
      entry.subjectId.toString() === dto.subjectId,
    );
    if (!timetableEntry) throw new BadRequestException('The selected subject is not scheduled for this class, day and period');
    if (TEACHING_STAFF_ROLES.includes(actor.role as (typeof TEACHING_STAFF_ROLES)[number])) {
      const teacher = await this.findTeacher(actor.userId);
      if (timetableEntry.teacherId.toString() !== teacher._id.toString()) {
        throw new ForbiddenException('Only the teacher assigned to this timetable period can give its classwork or homework');
      }
    }

    const assignedAt = dto.assignedAt ? new Date(dto.assignedAt) : new Date();
    const sessionDate = kind === AssignmentKind.CLASSWORK && dto.sessionDate
      ? new Date(dto.sessionDate)
      : undefined;
    const dueAt = kind === AssignmentKind.HOMEWORK && dto.dueAt
      ? new Date(dto.dueAt)
      : undefined;
    if (kind === AssignmentKind.CLASSWORK && !sessionDate) {
      throw new BadRequestException('A classwork session date is required');
    }
    if (kind === AssignmentKind.HOMEWORK && !dueAt) {
      throw new BadRequestException('A homework due date is required');
    }
    if (dueAt && dueAt < assignedAt) {
      throw new BadRequestException('Homework due date cannot be earlier than its assigned date');
    }
    const activityDate = kind === AssignmentKind.CLASSWORK ? sessionDate! : assignedAt;
    const expectedDay = (['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'] as const)[activityDate.getUTCDay()];
    if (expectedDay !== dto.dayOfWeek) throw new BadRequestException('The selected weekday does not match the activity date');

    const roster = await this.enrollmentModel.find({
      classId: new Types.ObjectId(dto.classId),
      academicYearId: new Types.ObjectId(dto.academicYearId),
      status: EnrollmentStatus.ACTIVE,
    }).select('studentId').lean();
    const rosterIds = [...new Set(roster.map((row) => row.studentId.toString()))];
    if (rosterIds.length === 0) {
      throw new BadRequestException('There are no actively enrolled students in this class and academic year');
    }

    if (dto.studentIds && new Set(dto.studentIds).size !== dto.studentIds.length) {
      throw new BadRequestException('Duplicate student IDs are not allowed');
    }
    const selectedIds = dto.studentIds?.length
      ? [...dto.studentIds]
      : rosterIds;
    const rosterSet = new Set(rosterIds);
    if (selectedIds.some((id) => !rosterSet.has(id))) {
      throw new BadRequestException('Every selected student must have an active enrollment in the selected class and academic year');
    }
    const activeStudentCount = await this.studentModel.countDocuments({
      _id: { $in: selectedIds.map((id) => new Types.ObjectId(id)) },
      status: StudentStatus.ACTIVE,
    });
    if (activeStudentCount !== selectedIds.length) {
      throw new BadRequestException('One or more selected students are inactive');
    }

    let supportWeaknessId: Types.ObjectId | undefined;
    let supportInterventionId: string | undefined;
    if (dto.supportInterventionId && !dto.supportWeaknessId) {
      throw new BadRequestException('An intervention link requires a learning-support record');
    }
    if (dto.supportWeaknessId) {
      this.assertObjectId(dto.supportWeaknessId);
      if (kind !== AssignmentKind.CLASSWORK) {
        throw new BadRequestException('Learning-support interventions must be created as classwork');
      }
      if (selectedIds.length !== 1) {
        throw new BadRequestException('A learning-support intervention must target exactly one student');
      }
      const weakness = await this.weaknessModel.findOne({
        _id: new Types.ObjectId(dto.supportWeaknessId),
        studentId: new Types.ObjectId(selectedIds[0]),
        classId: new Types.ObjectId(dto.classId),
        subjectId: new Types.ObjectId(dto.subjectId),
      }).select('_id supportPlan').lean();
      if (!weakness) {
        throw new BadRequestException('The selected learning-support record must belong to the targeted student, class and subject');
      }
      supportWeaknessId = weakness._id;
      if (dto.supportInterventionId) {
        const plan = weakness.supportPlan as { status?: string; baseline?: unknown; interventions?: Array<{ id: string; status: string }> } | undefined;
        const intervention = plan?.interventions?.find((item) => item.id === dto.supportInterventionId);
        if (!intervention || !['planned', 'active'].includes(intervention.status) || plan?.status === 'closed') {
          throw new BadRequestException('Select an active or planned intervention belonging to this learning-support record');
        }
        if (!plan?.baseline) {
          throw new BadRequestException('Record the student baseline before assigning intervention-linked practice');
        }
        supportInterventionId = intervention.id;
      }
    }

    const requestedQuestionIds = dto.questionIds ?? [];
    const manualQuestions = dto.manualQuestions ?? [];
    if (kind === AssignmentKind.HOMEWORK && requestedQuestionIds.length === 0 && manualQuestions.length === 0) {
      throw new BadRequestException('Homework requires at least one question from the bank or a manually added question');
    }
    const questionIds = [...new Set(requestedQuestionIds)];
    if (questionIds.length !== requestedQuestionIds.length) {
      throw new BadRequestException('Duplicate question IDs are not allowed');
    }
    questionIds.forEach((id) => this.assertObjectId(id));
    const questions = await this.questionModel.find({
      _id: { $in: questionIds.map((id) => new Types.ObjectId(id)) },
      subjectId: new Types.ObjectId(dto.subjectId),
      status: QuestionStatus.PUBLISHED,
    }).select('+answerKey +explanation +markingRubric').lean();

    if (questions.length !== questionIds.length) {
      throw new BadRequestException('Every selected question must be published and belong to the selected subject');
    }

    const questionMap = new Map(questions.map((question) => [question._id.toString(), question]));
    const orderedQuestions = questionIds.map((id) => questionMap.get(id)!);
    for (const question of orderedQuestions) {
      if (question.classIds.length > 0 && !question.classIds.some((id) => id.toString() === dto.classId)) {
        throw new BadRequestException('A selected question is not available for this class');
      }
      if (dto.topicId && question.topicId.toString() !== dto.topicId) {
        throw new BadRequestException('All selected questions must belong to the selected topic');
      }
    }

    const bankSnapshots: AssignmentQuestionSnapshot[] = orderedQuestions.map((question) => ({
      questionId: question._id,
      source: 'question_bank',
      questionVersion: question.version,
      questionType: question.questionType,
      assessmentMode: question.assessmentMode ?? QuestionAssessmentMode.WRITE_ONLY,
      assessmentCriteria: question.assessmentCriteria ?? [],
      questionText: question.questionText,
      questionLatex: question.questionLatex,
      options: question.options ?? [],
      media: question.media ?? [],
      difficulty: question.difficulty,
      marks: question.marks,
      negativeMarks: question.negativeMarks ?? 0,
      answerKey: question.answerKey,
      explanation: question.explanation,
      markingRubric: question.markingRubric,
    }));
    const manualSnapshots: AssignmentQuestionSnapshot[] = manualQuestions.map((question) => ({
      questionId: new Types.ObjectId(),
      source: 'manual',
      questionVersion: 1,
      questionType: question.questionType,
      assessmentMode: question.assessmentMode ?? QuestionAssessmentMode.WRITE_ONLY,
      assessmentCriteria: question.assessmentCriteria ?? [],
      questionText: question.questionText.trim(),
      questionLatex: question.questionLatex?.trim() || undefined,
      options: [],
      media: [],
      difficulty: question.difficulty ?? QuestionDifficulty.MEDIUM,
      marks: question.marks,
      negativeMarks: 0,
    }));
    const snapshots: AssignmentQuestionSnapshot[] = [...bankSnapshots, ...manualSnapshots];

    const totalMarks = snapshots.reduce((sum, question) => sum + (question.assessmentMode === QuestionAssessmentMode.READ_ONLY ? 0 : question.marks), 0);
    const created = await this.assignmentModel.create({
      kind,
      title: dto.title.trim(),
      instructions: dto.instructions?.trim(),
      classId: new Types.ObjectId(dto.classId),
      subjectId: new Types.ObjectId(dto.subjectId),
      topicId: dto.topicId ? new Types.ObjectId(dto.topicId) : undefined,
      supportWeaknessId,
      supportInterventionId,
      periodId: new Types.ObjectId(dto.periodId),
      sessionType: dto.sessionType as AcademicSessionType,
      dayOfWeek: dto.dayOfWeek as TimetableDay,
      academicYearId: new Types.ObjectId(dto.academicYearId),
      studentIds: selectedIds.map((id) => new Types.ObjectId(id)),
      questions: snapshots,
      status: AssignmentStatus.DRAFT,
      assignedAt,
      sessionDate,
      dueAt,
      allowLateSubmission: dto.allowLateSubmission ?? false,
      maxAttempts: dto.maxAttempts ?? 1,
      createdBy: new Types.ObjectId(actor.userId),
      totalMarks,
    });
    return this.toSafeAssignment(created);
  }


  async saveClassworkStudentRecords(id: string, records: Array<{
    studentId: string; completion?: string; timeliness?: string; participation?: string;
    handwriting?: string; bookStatus?: string; remarks?: string;
    questionObservations?: Array<{ questionId: string; criterionResults?: Array<{ criterion: QuestionAssessmentCriterion; value: AssessmentObservationValue; remark?: string }>; remark?: string }>;
  }>, actor: AssignmentActor) {
    this.assertObjectId(id);
    const assignment = await this.assignmentModel.findById(id);
    if (!assignment) throw new NotFoundException('Classwork not found');
    if (![AssignmentKind.CLASSWORK, AssignmentKind.HOMEWORK].includes(assignment.kind)) throw new BadRequestException('Student performance records are available only for classwork or homework');
    await this.assertAssignmentTeachingAccess(assignment, actor);
    const allowed = new Set(assignment.studentIds.map((studentId) => studentId.toString()));
    const seen = new Set<string>();
    const choices = {
      completion: ['completed', 'partial', 'not_completed'],
      timeliness: ['on_time', 'late', 'not_applicable'],
      participation: ['did_work', 'did_not_work', 'assisted'],
      handwriting: ['good', 'satisfactory', 'needs_improvement', 'not_assessed'],
      bookStatus: ['has_book', 'no_book', 'not_required'],
    } as const;
    for (const record of records) {
      this.assertObjectId(record.studentId);
      if (!allowed.has(record.studentId)) throw new BadRequestException('A student is not assigned to this classwork');
      if (seen.has(record.studentId)) throw new BadRequestException('Duplicate student performance record');
      seen.add(record.studentId);
      for (const key of Object.keys(choices) as Array<keyof typeof choices>) {
        const value = record[key];
        if (value !== undefined && !choices[key].includes(value as never)) throw new BadRequestException('Invalid ' + key + ' value');
      }
      if ((record.remarks?.length ?? 0) > 1000) throw new BadRequestException('Student remarks cannot exceed 1000 characters');
      const questionIds = new Set<string>();
      const assignedQuestions = new Map(assignment.questions.map((question) => [question.questionId.toString(), question]));
      for (const observation of record.questionObservations ?? []) {
        this.assertObjectId(observation.questionId);
        if (!assignedQuestions.has(observation.questionId)) throw new BadRequestException('A question observation must belong to this assignment');
        if (questionIds.has(observation.questionId)) throw new BadRequestException('A question can have only one observation per student');
        questionIds.add(observation.questionId);
        if ((observation.remark?.length ?? 0) > 1000) throw new BadRequestException('Question observation remarks cannot exceed 1000 characters');
        const allowedCriteria = new Set(assignedQuestions.get(observation.questionId)?.assessmentCriteria ?? []);
        const seenCriteria = new Set<string>();
        for (const criterionResult of observation.criterionResults ?? []) {
          if (!allowedCriteria.has(criterionResult.criterion)) throw new BadRequestException('An observation criterion is not configured for this question');
          if (seenCriteria.has(criterionResult.criterion)) throw new BadRequestException('A question criterion can be recorded only once');
          seenCriteria.add(criterionResult.criterion);
          if (!Object.values(AssessmentObservationValue).includes(criterionResult.value)) throw new BadRequestException('Invalid assessment observation value');
          if ((criterionResult.remark?.length ?? 0) > 1000) throw new BadRequestException('Criterion remarks cannot exceed 1000 characters');
        }
      }
    }
    for (const record of records) {
      const existing = assignment.studentRecords.find((item) => item.studentId.toString() === record.studentId);
      const values = {
        completion: record.completion ?? 'not_completed',
        timeliness: record.timeliness ?? 'on_time',
        participation: record.participation ?? 'did_work',
        handwriting: record.handwriting ?? 'not_assessed',
        bookStatus: record.bookStatus ?? 'not_required',
        remarks: record.remarks?.trim(),
        ...(record.questionObservations !== undefined ? { questionObservations: record.questionObservations.map((observation) => ({
          questionId: new Types.ObjectId(observation.questionId),
          criterionResults: (observation.criterionResults ?? []).map((item) => ({ criterion: item.criterion, value: item.value, remark: item.remark?.trim() })),
          remark: observation.remark?.trim(),
        })) } : {}),
        updatedBy: new Types.ObjectId(actor.userId),
        updatedAt: new Date(),
      };
      if (existing) Object.assign(existing, values);
      else assignment.studentRecords.push({ studentId: new Types.ObjectId(record.studentId), ...values } as never);
    }
    await assignment.save();
    return {
      assignmentId: assignment._id,
      records: assignment.studentRecords.map((item) => ({
        studentId: item.studentId.toString(), completion: item.completion,
        timeliness: item.timeliness, participation: item.participation,
        handwriting: item.handwriting, bookStatus: item.bookStatus,
        remarks: item.remarks, updatedAt: item.updatedAt,
      })),
    };
  }

  async findAll(query: QueryAssignmentsDto, actor: AssignmentActor) {
    const filter: QueryFilter<Assignment> = {};
    if (query.classId) filter.classId = new Types.ObjectId(query.classId);
    if (query.subjectId) filter.subjectId = new Types.ObjectId(query.subjectId);
    if (query.academicYearId) filter.academicYearId = new Types.ObjectId(query.academicYearId);
    if (query.periodId) filter.periodId = new Types.ObjectId(query.periodId);
    if (query.dayOfWeek) filter.dayOfWeek = query.dayOfWeek as TimetableDay;
    if (query.kind) filter.kind = query.kind;
    if (query.status) filter.status = query.status;
    if (query.dueFrom || query.dueTo) {
      const dateRange = {
        ...(query.dueFrom ? { $gte: new Date(query.dueFrom) } : {}),
        ...(query.dueTo ? { $lte: new Date(query.dueTo) } : {}),
      };
      if (query.kind === AssignmentKind.HOMEWORK) filter.assignedAt = dateRange;
      else filter.dueAt = dateRange;
    }

    if (TEACHING_STAFF_ROLES.includes(actor.role as (typeof TEACHING_STAFF_ROLES)[number])) {
      const teacher = await this.findTeacher(actor.userId);
      const assigned = await this.teacherAssignmentModel.find({
        teacherId: teacher._id,
        isActive: true,
      }).select('classId subjectId academicYearId').lean();
      if (assigned.length === 0) return this.emptyPage(query);
      const matchingAssignments = assigned.filter((item) =>
        (!query.classId || item.classId.toString() === query.classId) &&
        (!query.subjectId || item.subjectId.toString() === query.subjectId) &&
        (!query.academicYearId || item.academicYearId.toString() === query.academicYearId),
      );
      if (matchingAssignments.length === 0) return this.emptyPage(query);
      const tuples = new Map(
        matchingAssignments.map((item) => [
          [item.classId.toString(), item.subjectId.toString(), item.academicYearId.toString()].join(':'),
          {
            classId: new Types.ObjectId(item.classId.toString()),
            subjectId: new Types.ObjectId(item.subjectId.toString()),
            academicYearId: new Types.ObjectId(item.academicYearId.toString()),
          },
        ]),
      );
      filter.$or = [...tuples.values()];
    } else {
      this.assertAcademicStaff(actor);
    }

    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const [rows, total] = await Promise.all([
      this.assignmentModel.find(filter)
        .select('-questions.answerKey -questions.explanation -questions.markingRubric')
        .populate('classId', 'className section academicYear')
        .populate('subjectId', 'code name')
        .populate('academicYearId', 'name')
        .sort({ assignedAt: -1, _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      this.assignmentModel.countDocuments(filter),
    ]);
    return {
      data: rows,
      pagination: {
        total, page, limit,
        totalPages: Math.ceil(total / limit),
        hasNextPage: page * limit < total,
        hasPreviousPage: page > 1,
      },
    };
  }

  async findOne(id: string, actor: AssignmentActor) {
    this.assertObjectId(id);
    const assignment = await this.assignmentModel.findById(id)
      .select('-questions.answerKey -questions.explanation -questions.markingRubric')
      .lean();
    if (!assignment) throw new NotFoundException('Assignment not found');
    await this.assertAssignmentTeachingAccess(assignment, actor);
    const populated = await this.assignmentModel.findById(id)
      .select('-questions.answerKey -questions.explanation -questions.markingRubric')
      .populate('classId', 'className section academicYear')
      .populate('subjectId', 'code name')
      .populate('academicYearId', 'name')
      .populate('periodId', 'periodNumber startTime endTime')
      .lean();
    return populated;
  }

  async updateDraft(id: string, dto: UpdateAssignmentDto, actor: AssignmentActor) {
    this.assertObjectId(id);
    const assignment = await this.assignmentModel.findById(id);
    if (!assignment) throw new NotFoundException('Assignment not found');
    await this.assertAssignmentAccess(assignment, actor);
    if (assignment.status !== AssignmentStatus.DRAFT) {
      throw new ConflictException('Only draft assignments can be edited');
    }

    if (dto.title !== undefined) assignment.title = dto.title.trim();
    if (dto.instructions !== undefined) assignment.instructions = dto.instructions.trim();
    if (dto.assignedAt !== undefined) assignment.assignedAt = new Date(dto.assignedAt);
    if (dto.sessionDate !== undefined) {
      if (assignment.kind !== AssignmentKind.CLASSWORK) {
        throw new BadRequestException('Session date applies only to classwork');
      }
      assignment.sessionDate = new Date(dto.sessionDate);
    }
    if (dto.dueAt !== undefined) {
      if (assignment.kind !== AssignmentKind.HOMEWORK) {
        throw new BadRequestException('Due date applies only to homework');
      }
      assignment.dueAt = new Date(dto.dueAt);
    }
    if (dto.allowLateSubmission !== undefined) assignment.allowLateSubmission = dto.allowLateSubmission;
    if (dto.maxAttempts !== undefined) assignment.maxAttempts = dto.maxAttempts;

    if (assignment.kind === AssignmentKind.HOMEWORK && assignment.dueAt && assignment.dueAt < assignment.assignedAt) {
      throw new BadRequestException('Homework due date cannot be earlier than its assigned date');
    }
    return this.toSafeAssignment(await assignment.save());
  }

  async publish(id: string, actor: AssignmentActor) {
    this.assertObjectId(id);
    const assignment = await this.assignmentModel.findById(id);
    if (!assignment) throw new NotFoundException('Assignment not found');
    await this.assertAssignmentAccess(assignment, actor);
    if (assignment.status !== AssignmentStatus.DRAFT) {
      throw new ConflictException('Only draft assignments can be published');
    }
    if (assignment.studentIds.length === 0 || (assignment.kind === AssignmentKind.HOMEWORK && assignment.questions.length === 0)) {
      throw new BadRequestException('An assignment needs students, and homework also needs at least one question');
    }
    assignment.status = AssignmentStatus.PUBLISHED;
    assignment.publishedBy = new Types.ObjectId(actor.userId);
    assignment.publishedAt = new Date();
    const published = await assignment.save();
    await this.notificationsService.notifyStudents(assignment.studentIds, {
      category: NotificationCategory.ASSIGNMENT,
      title: assignment.kind === AssignmentKind.HOMEWORK ? 'New homework assigned' : 'New classwork assigned',
      message: `New ${assignment.kind} “${assignment.title}” is available.${assignment.dueAt ? ` Due ${assignment.dueAt.toISOString().slice(0, 10)}.` : ''}`,
      entityType: 'assignment',
      entityId: assignment._id,
      actorUserId: new Types.ObjectId(actor.userId),
      metadata: { kind: assignment.kind, dueAt: assignment.dueAt?.toISOString() },
    });
    return this.toSafeAssignment(published);
  }

  async close(id: string, actor: AssignmentActor) {
    this.assertObjectId(id);
    const assignment = await this.assignmentModel.findById(id);
    if (!assignment) throw new NotFoundException('Assignment not found');
    await this.assertAssignmentAccess(assignment, actor);
    if (assignment.status !== AssignmentStatus.PUBLISHED) {
      throw new ConflictException('Only published assignments can be closed');
    }
    assignment.status = AssignmentStatus.CLOSED;
    assignment.closedAt = new Date();
    return this.toSafeAssignment(await assignment.save());
  }

  private async assertAssignmentTeachingAccess(assignment: Pick<Assignment, 'classId' | 'subjectId' | 'academicYearId'>, actor: AssignmentActor) {
    if (TEACHING_STAFF_ROLES.includes(actor.role as (typeof TEACHING_STAFF_ROLES)[number])) {
      await this.assertTeacherAssignment(
        actor,
        assignment.classId.toString(),
        assignment.subjectId.toString(),
        assignment.academicYearId.toString(),
      );
      return;
    }
    this.assertAcademicStaff(actor);
  }

  private async assertAssignmentAccess(assignment: Pick<Assignment, 'classId' | 'subjectId' | 'academicYearId' | 'createdBy'>, actor: AssignmentActor) {
    if (TEACHING_STAFF_ROLES.includes(actor.role as (typeof TEACHING_STAFF_ROLES)[number])) {
      if (assignment.createdBy.toString() !== actor.userId) {
        throw new ForbiddenException('You can only manage assignments that you created');
      }
      await this.assertTeacherAssignment(
        actor,
        assignment.classId.toString(),
        assignment.subjectId.toString(),
        assignment.academicYearId.toString(),
      );
      return;
    }
    this.assertAcademicStaff(actor);
  }

  private async assertTeacherAssignment(actor: AssignmentActor, classId: string, subjectId: string, academicYearId: string) {
    if (!TEACHING_STAFF_ROLES.includes(actor.role as (typeof TEACHING_STAFF_ROLES)[number])) {
      this.assertAcademicStaff(actor);
      return;
    }
    const teacher = await this.findTeacher(actor.userId);
    const exists = await this.teacherAssignmentModel.exists({
      teacherId: teacher._id,
      classId: new Types.ObjectId(classId),
      subjectId: new Types.ObjectId(subjectId),
      academicYearId: new Types.ObjectId(academicYearId),
      isActive: true,
    });
    if (!exists) throw new ForbiddenException('You are not assigned to this class, subject and academic year');
  }

  private async findTeacher(userId: string) {
    const teacher = await this.teacherModel.findOne({
      userId: new Types.ObjectId(userId),
      isActive: true,
    }).select('_id').lean();
    if (!teacher) throw new ForbiddenException('Active teacher profile not found');
    return teacher;
  }

  private assertAcademicStaff(actor: AssignmentActor) {
    if (!ACADEMIC_STAFF_ROLES.includes(actor.role as (typeof ACADEMIC_STAFF_ROLES)[number])) {
      throw new ForbiddenException('You cannot manage assignments');
    }
  }

  private assertObjectId(id: string) {
    if (!Types.ObjectId.isValid(id)) throw new BadRequestException('Invalid ID format');
  }

  private toSafeAssignment(value: unknown) {
    const source = value as { toObject?: () => unknown };
    const plain = (
      typeof source?.toObject === 'function'
        ? source.toObject()
        : value
    ) as Record<string, unknown>;
    if (Array.isArray(plain.questions)) {
      plain.questions = plain.questions.map((question) => {
        const item = { ...(question as Record<string, unknown>) };
        delete item.answerKey;
        delete item.explanation;
        delete item.markingRubric;
        return item;
      });
    }
    return plain;
  }

  private emptyPage(query: QueryAssignmentsDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    return {
      data: [],
      pagination: { total: 0, page, limit, totalPages: 0, hasNextPage: false, hasPreviousPage: page > 1 },
    };
  }
}
