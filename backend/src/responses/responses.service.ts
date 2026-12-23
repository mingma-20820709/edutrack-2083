import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { UserRole, ACADEMIC_STAFF_ROLES, TEACHING_STAFF_ROLES } from '../users/schemas/user.schema.js';
import { Student, StudentStatus } from '../students/schemas/student.schema.js';
import { Teacher } from '../teachers/schemas/teacher.schema.js';
import { TeacherAssignment } from '../teacher-assignments/schemas/teacher-assignment.schema.js';
import { Assignment, AssignmentStatus } from '../assignments/schemas/assignment.schema.js';
import { QuestionAssessmentMode } from '../questions/schemas/question.schema.js';
import { StudentResponse, ResponseStatus } from './schemas/response.schema.js';
import { SubmitResponseDto } from './dto/submit-response.dto.js';
import { QuerySubmissionsDto } from './dto/query-submissions.dto.js';

export interface ResponseActor {
  userId: string;
  role: UserRole;
}

@Injectable()
export class ResponsesService {
  constructor(
    @InjectModel(StudentResponse.name)
    private readonly responseModel: Model<StudentResponse>,
    @InjectModel(Student.name)
    private readonly studentModel: Model<Student>,
    @InjectModel(Assignment.name)
    private readonly assignmentModel: Model<Assignment>,
    @InjectModel(Teacher.name)
    private readonly teacherModel: Model<Teacher>,
    @InjectModel(TeacherAssignment.name)
    private readonly teacherAssignmentModel: Model<TeacherAssignment>,
  ) {}

  async findAssigned(actor: ResponseActor) {
    const student = await this.findStudent(actor.userId);
    const assignments = await this.assignmentModel.find({
      studentIds: student._id,
      status: { $in: [AssignmentStatus.PUBLISHED, AssignmentStatus.CLOSED] },
    })
      .select('-studentIds -createdBy -publishedBy -questions.answerKey -questions.explanation -questions.markingRubric')
      .populate('subjectId', 'code name')
      .populate('topicId', 'title chapterNumber')
      .populate('classId', 'className section')
      .populate('periodId', 'periodNumber startTime endTime sessionType')
      .sort({ dueAt: 1, assignedAt: -1 })
      .lean();

    const responses = await this.responseModel.find({
      studentId: student._id,
      assignmentId: { $in: assignments.map((item) => item._id) },
    }).select('assignmentId status attemptCount lastSubmittedAt attempts.submittedAt attempts.isLate attempts.evaluationId').lean();
    const responseMap = new Map(responses.map((item) => [item.assignmentId.toString(), item]));

    return assignments.map((assignment) => {
      const response = responseMap.get(assignment._id.toString());
      const expired = this.isSubmissionExpired(assignment);
      const latestAttempt = response?.attempts?.[response.attempts.length - 1];
      const ownRecord = (assignment.studentRecords ?? []).find((record) => record.studentId.toString() === student._id.toString());
      const questionTextById = new Map((assignment.questions ?? []).map((question) => [question.questionId.toString(), question.questionText]));
      const teacherRecord = ownRecord ? {
        completion: ownRecord.completion,
        timeliness: ownRecord.timeliness,
        participation: ownRecord.participation,
        handwriting: ownRecord.handwriting,
        bookStatus: ownRecord.bookStatus,
        remarks: ownRecord.remarks,
        questionObservations: (ownRecord.questionObservations ?? []).map((observation) => ({
          questionText: questionTextById.get(observation.questionId.toString()) ?? 'Question',
          criterionResults: observation.criterionResults,
          remark: observation.remark,
        })),
      } : undefined;
      const safeAssignment = { ...assignment, studentRecords: undefined };
      return {
        ...safeAssignment,
        teacherRecord,
        submission: response ? {
          status: response.status,
          attemptCount: response.attemptCount,
          lastSubmittedAt: response.lastSubmittedAt,
          isLate: latestAttempt?.isLate ?? false,
          isEvaluated: Boolean(latestAttempt?.evaluationId),
        } : {
          status: expired ? 'missing' : 'pending',
          attemptCount: 0,
          lastSubmittedAt: null,
          isLate: false,
          isEvaluated: false,
        },
      };
    });
  }

  async submit(assignmentId: string, dto: SubmitResponseDto, actor: ResponseActor) {
    this.assertObjectId(assignmentId);
    const student = await this.findStudent(actor.userId);
    const assignment = await this.assignmentModel.findOne({
      _id: assignmentId,
      studentIds: student._id,
    }).select('-questions.answerKey -questions.explanation -questions.markingRubric');

    if (!assignment) throw new NotFoundException('Assignment not found for this student');
    if (assignment.status !== AssignmentStatus.PUBLISHED) {
      throw new ConflictException('This assignment is not accepting submissions');
    }

    const now = new Date();
    const isLate = Boolean(assignment.dueAt && now > assignment.dueAt);
    if (isLate && !assignment.allowLateSubmission) {
      throw new ConflictException('The submission deadline has passed');
    }

    this.validateAnswers(assignment.questions, dto);
    let response = await this.responseModel.findOne({
      assignmentId: assignment._id,
      studentId: student._id,
    });

    const nextAttempt = (response?.attemptCount ?? 0) + 1;
    if (nextAttempt > assignment.maxAttempts) {
      throw new ConflictException('The maximum number of submission attempts has been reached');
    }

    const attempt = {
      attemptNumber: nextAttempt,
      answers: dto.answers.map((answer) => ({
        questionId: new Types.ObjectId(answer.questionId),
        answerText: answer.answerText?.trim(),
        answerLatex: answer.answerLatex?.trim(),
        selectedOptionKeys: answer.selectedOptionKeys ?? [],
        attachmentUrl: answer.attachmentUrl?.trim(),
      })),
      startedAt: now,
      submittedAt: now,
      isLate,
    };

    if (!response) {
      try {
        response = await this.responseModel.create({
          assignmentId: assignment._id,
          studentId: student._id,
          attempts: [attempt],
          attemptCount: 1,
          status: ResponseStatus.SUBMITTED,
          lastSubmittedAt: now,
        });
      } catch (error) {
        if (this.isDuplicateKey(error)) {
          throw new ConflictException('A submission was saved at the same time. Refresh and check your submission history.');
        }
        throw error;
      }
    } else {
      response.attempts.push(attempt);
      response.attemptCount = nextAttempt;
      response.status = ResponseStatus.SUBMITTED;
      response.lastSubmittedAt = now;
      response.latestEvaluationId = undefined;
      await response.save();
    }

    return {
      id: response._id,
      assignmentId: response.assignmentId,
      status: response.status,
      attemptCount: response.attemptCount,
      submittedAt: response.lastSubmittedAt,
      isLate,
      answers: attempt.answers,
    };
  }

  async findMine(assignmentId: string, actor: ResponseActor) {
    this.assertObjectId(assignmentId);
    const student = await this.findStudent(actor.userId);
    const response = await this.responseModel.findOne({
      assignmentId: new Types.ObjectId(assignmentId),
      studentId: student._id,
    }).populate({
      path: 'attempts.evaluationId',
      select: 'questionResults totalMarks marksAwarded percentage overallFeedback nextSteps evaluatedAt submissionAttempt',
    }).lean();
    if (!response) throw new NotFoundException('No submission exists for this assignment');
    return response;
  }

  async findSubmissions(assignmentId: string, query: QuerySubmissionsDto, actor: ResponseActor) {
    const assignment = await this.findAssignmentForStaff(assignmentId, actor);
    const page = query.page ?? 1;
    const limit = query.limit ?? 50;
    const [students, total] = await Promise.all([
      this.studentModel.find({ _id: { $in: assignment.studentIds } })
        .select('admissionNumber firstName middleName lastName nameNepali')
        .sort({ admissionNumber: 1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      this.studentModel.countDocuments({ _id: { $in: assignment.studentIds } }),
    ]);
    const responses = await this.responseModel.find({
      assignmentId: assignment._id,
      studentId: { $in: students.map((item) => item._id) },
    }).select('studentId status attemptCount lastSubmittedAt attempts.attemptNumber attempts.submittedAt attempts.isLate attempts.evaluationId attempts.answers').lean();
    const responseMap = new Map(responses.map((item) => [item.studentId.toString(), item]));

    const data = students.map((student) => {
      const response = responseMap.get(student._id.toString());
      const latest = response?.attempts?.[response.attempts.length - 1];
      const evaluated = Boolean(latest?.evaluationId);
      const missing = !response && this.isSubmissionExpired(assignment);
      return {
        student,
        responseId: response?._id ?? null,
        status: missing ? 'missing' : response ? (evaluated ? 'evaluated' : latest?.isLate ? 'late' : 'submitted') : 'pending',
        attemptCount: response?.attemptCount ?? 0,
        submittedAt: response?.lastSubmittedAt ?? null,
        isLate: latest?.isLate ?? false,
        isEvaluated: evaluated,
        submissionAttempt: latest?.attemptNumber ?? null,
        answers: latest?.answers ?? [],
      };
    });
    return {
      data,
      pagination: {
        total, page, limit,
        totalPages: Math.ceil(total / limit),
        hasNextPage: page * limit < total,
        hasPreviousPage: page > 1,
      },
    };
  }

  async getSummary(assignmentId: string, actor: ResponseActor) {
    const assignment = await this.findAssignmentForStaff(assignmentId, actor);
    const [assigned, responses] = await Promise.all([
      this.studentModel.countDocuments({ _id: { $in: assignment.studentIds } }),
      this.responseModel.find({ assignmentId: assignment._id })
        .select('status attempts.submittedAt attempts.isLate attempts.evaluationId')
        .lean(),
    ]);
    const submitted = responses.filter((item) => item.attempts?.length > 0).length;
    const evaluated = responses.filter((item) => {
      const latest = item.attempts?.[item.attempts.length - 1];
      return Boolean(latest?.evaluationId);
    }).length;
    const late = responses.filter((item) => item.attempts?.[item.attempts.length - 1]?.isLate).length;
    const missing = this.isSubmissionExpired(assignment) ? Math.max(0, assigned - submitted) : 0;
    const pending = Math.max(0, assigned - submitted - missing);
    return {
      assignmentId: assignment._id,
      assigned,
      submitted,
      evaluated,
      awaitingEvaluation: Math.max(0, submitted - evaluated),
      late,
      missing,
      pending,
      completionRate: assigned === 0 ? 0 : Number(((submitted / assigned) * 100).toFixed(2)),
      evaluationRate: submitted === 0 ? 0 : Number(((evaluated / submitted) * 100).toFixed(2)),
    };
  }

  private validateAnswers(questions: Assignment['questions'], dto: SubmitResponseDto) {
    const expected = new Map(questions.map((question) => [question.questionId.toString(), question]));
    const submittedIds = dto.answers.map((answer) => answer.questionId);
    if (new Set(submittedIds).size !== submittedIds.length) {
      throw new BadRequestException('Each question can be answered only once per submission');
    }
    if (submittedIds.length !== expected.size || submittedIds.some((id) => !expected.has(id))) {
      throw new BadRequestException('A final submission must include an answer for every assigned question');
    }

    for (const answer of dto.answers) {
      const question = expected.get(answer.questionId)!;
      const hasText = Boolean(answer.answerText?.trim() || answer.answerLatex?.trim());
      const hasAttachment = Boolean(answer.attachmentUrl?.trim());
      if (question.assessmentMode === QuestionAssessmentMode.READ_ONLY) continue;
      if (question.questionType === 'mcq') {
        const keys = answer.selectedOptionKeys ?? [];
        if (keys.length === 0 || new Set(keys).size !== keys.length) {
          throw new BadRequestException('Select at least one valid option for every multiple-choice question');
        }
        const allowed = new Set(question.options.map((option) => option.key));
        if (keys.some((key) => !allowed.has(key))) {
          throw new BadRequestException('A selected option does not belong to its question');
        }
      } else if (question.questionType === 'true_false') {
        const normalized = answer.answerText?.trim().toLowerCase();
        if (!normalized || !['true', 'false', 'सही', 'गलत'].includes(normalized)) {
          throw new BadRequestException('True/false answers must be true or false');
        }
      } else if (!hasText && !hasAttachment) {
        throw new BadRequestException('Every written, mathematical, diagram or practical question needs an answer or attachment');
      }
    }
  }

  private async findStudent(userId: string) {
    if (!Types.ObjectId.isValid(userId)) throw new ForbiddenException('Invalid student account');
    const student = await this.studentModel.findOne({
      userId: new Types.ObjectId(userId),
      status: StudentStatus.ACTIVE,
    }).select('_id').lean();
    if (!student) throw new ForbiddenException('This account is not linked to an active student profile');
    return student;
  }

  private async findAssignmentForStaff(id: string, actor: ResponseActor) {
    this.assertObjectId(id);
    const assignment = await this.assignmentModel.findById(id);
    if (!assignment) throw new NotFoundException('Assignment not found');
    if (TEACHING_STAFF_ROLES.includes(actor.role as (typeof TEACHING_STAFF_ROLES)[number])) {
      if (assignment.createdBy.toString() !== actor.userId) {
        throw new ForbiddenException('You can only evaluate submissions for assignments that you created');
      }
      const teacher = await this.teacherModel.findOne({
        userId: new Types.ObjectId(actor.userId),
        isActive: true,
      }).select('_id').lean();
      if (!teacher) throw new ForbiddenException('Active teacher profile not found');
      const allowed = await this.teacherAssignmentModel.exists({
        teacherId: teacher._id,
        classId: assignment.classId,
        subjectId: assignment.subjectId,
        academicYearId: assignment.academicYearId,
        isActive: true,
      });
      if (!allowed) throw new ForbiddenException('You are not assigned to this class, subject and academic year');
    } else if (!ACADEMIC_STAFF_ROLES.includes(actor.role as (typeof ACADEMIC_STAFF_ROLES)[number])) {
      throw new ForbiddenException('You cannot view student submissions');
    }
    return assignment;
  }

  private isSubmissionExpired(assignment: Pick<Assignment, 'status' | 'dueAt' | 'allowLateSubmission'>) {
    if (assignment.status === AssignmentStatus.CLOSED) return true;
    return Boolean(
      assignment.dueAt &&
      !assignment.allowLateSubmission &&
      new Date() > assignment.dueAt,
    );
  }

  private assertObjectId(id: string) {
    if (!Types.ObjectId.isValid(id)) throw new BadRequestException('Invalid ID format');
  }

  private isDuplicateKey(error: unknown) {
    return Boolean(error && typeof error === 'object' && Reflect.get(error, 'code') === 11000);
  }
}
