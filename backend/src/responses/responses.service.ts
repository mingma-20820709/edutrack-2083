import {
  BadRequestException, ForbiddenException, Injectable, NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Student, StudentStatus } from '../students/schemas/student.schema.js';
import { Assignment, AssignmentStatus } from '../assignments/schemas/assignment.schema.js';
import { QuestionType } from '../questions/schemas/question.schema.js';
import { AssignmentsService } from '../assignments/assignments.service.js';
import { UserRole } from '../users/schemas/user.schema.js';
import { SubmitResponseDto } from './dto/submit-response.dto.js';
import { ResponseStatus, StudentResponse } from './schemas/response.schema.js';

@Injectable()
export class ResponsesService {
  constructor(
    @InjectModel(StudentResponse.name) private readonly responseModel: Model<StudentResponse>,
    @InjectModel(Student.name) private readonly studentModel: Model<Student>,
    @InjectModel(Assignment.name) private readonly assignmentModel: Model<Assignment>,
    private readonly assignmentsService: AssignmentsService,
  ) {}

  async submit(assignmentId: string, dto: SubmitResponseDto, userId: string) {
    if (!Types.ObjectId.isValid(assignmentId)) throw new BadRequestException('Invalid assignment ID');
    const student = await this.studentModel.findOne({
      userId: new Types.ObjectId(userId),
      status: StudentStatus.ACTIVE,
    }).select('_id currentClassId').lean();
    if (!student) throw new ForbiddenException('An active student profile linked to this login is required');

    const assignment = await this.assignmentModel.findById(assignmentId);
    if (!assignment) throw new NotFoundException('Assignment not found');
    if (assignment.status !== AssignmentStatus.PUBLISHED) {
      throw new BadRequestException('This assignment is not accepting submissions');
    }
    if (String(student.currentClassId) !== String(assignment.classId)) {
      throw new ForbiddenException('This assignment is not assigned to your current class');
    }
    if (assignment.studentIds.length && !assignment.studentIds.some((id) => String(id) === String(student._id))) {
      throw new ForbiddenException('You are not included in this assignment');
    }

    const now = new Date();
    const isLate = Boolean(assignment.dueAt && now > assignment.dueAt);
    if (isLate && !assignment.allowLateSubmission) {
      throw new BadRequestException('The submission deadline has passed');
    }

    const allowedQuestionIds = new Set(assignment.questions.map((item) => String(item.questionId)));
    const answerIds = dto.answers.map((answer) => answer.questionId);
    if (answerIds.some((id) => !allowedQuestionIds.has(id))) {
      throw new BadRequestException('Answers may only be submitted for questions in this assignment');
    }
    if (allowedQuestionIds.size !== answerIds.length) {
      throw new BadRequestException('Submit an answer for every question in the assignment');
    }

    const assignmentQuestionById = new Map(
      assignment.questions.map((question) => [String(question.questionId), question]),
    );
    for (const answer of dto.answers) {
      const question = assignmentQuestionById.get(answer.questionId)!;
      const selectedKeys = answer.selectedOptionKeys ?? [];
      if (question.questionType === QuestionType.MCQ) {
        const validKeys = new Set(question.options.map((option) => option.key.toUpperCase()));
        if (!selectedKeys.length || selectedKeys.some((key) => !validKeys.has(key.toUpperCase()))) {
          throw new BadRequestException('Select one or more valid options for every multiple-choice question');
        }
      } else if (question.questionType === QuestionType.TRUE_FALSE) {
        const value = answer.answerText?.trim().toLowerCase();
        const selectedValue = selectedKeys[0]?.toLowerCase();
        if (!['true', 'false'].includes(value ?? '') && !['true', 'false'].includes(selectedValue ?? '')) {
          throw new BadRequestException('Provide true or false for every true/false question');
        }
      } else if (
        !answer.answerText?.trim() &&
        !answer.answerLatex?.trim() &&
        !selectedKeys.length &&
        !(answer.mediaUrls?.length)
      ) {
        throw new BadRequestException('Provide an answer or attachment for every question');
      }
    }

    let response = await this.responseModel.findOne({
      assignmentId: new Types.ObjectId(assignmentId),
      studentId: student._id,
    });
    if (!response) {
      response = new this.responseModel({
        assignmentId: new Types.ObjectId(assignmentId),
        studentId: student._id,
        status: ResponseStatus.DRAFT,
        answers: [],
        attempts: [],
        attemptCount: 0,
      });
    }
    if (response.attemptCount >= assignment.maxAttempts) {
      throw new BadRequestException('You have reached the maximum number of submission attempts');
    }

    const answers = dto.answers.map((answer) => ({
      questionId: new Types.ObjectId(answer.questionId),
      answerText: answer.answerText,
      answerLatex: answer.answerLatex,
      selectedOptionKeys: answer.selectedOptionKeys ?? [],
      mediaUrls: answer.mediaUrls ?? [],
    }));
    const attemptNumber = response.attemptCount + 1;
    response.answers = answers as never;
    response.attempts.push({
      attemptNumber,
      submittedAt: now,
      isLate,
      answers: answers as never,
    } as never);
    response.attemptCount = attemptNumber;
    response.status = ResponseStatus.SUBMITTED;
    response.submittedAt = now;
    response.isLate = isLate;
    return response.save();
  }

  async myResponse(assignmentId: string, userId: string) {
    if (!Types.ObjectId.isValid(assignmentId)) throw new BadRequestException('Invalid assignment ID');
    const student = await this.studentModel.findOne({ userId: new Types.ObjectId(userId) }).select('_id').lean();
    if (!student) throw new ForbiddenException('Student profile not found');
    const response = await this.responseModel.findOne({
      assignmentId: new Types.ObjectId(assignmentId),
      studentId: student._id,
    }).populate('latestEvaluationId').lean();
    if (!response) return null;
    const latestEvaluation = response.latestEvaluationId as unknown as { submissionAttempt?: number } | undefined;
    return {
      ...response,
      evaluationStatus: latestEvaluation && latestEvaluation.submissionAttempt === response.attemptCount
        ? 'evaluated'
        : response.status === ResponseStatus.SUBMITTED || response.status === ResponseStatus.RETURNED
          ? 'awaiting_evaluation'
          : 'not_submitted',
    };
  }

  async assignedActivities(userId: string) {
    const student = await this.studentModel.findOne({
      userId: new Types.ObjectId(userId),
      status: StudentStatus.ACTIVE,
    }).select('_id currentClassId').lean();
    if (!student) throw new ForbiddenException('An active student profile linked to this login is required');

    const now = new Date();
    const assignments = await this.assignmentModel.find({
      classId: student.currentClassId,
      studentIds: student._id,
      status: { $in: [AssignmentStatus.PUBLISHED, AssignmentStatus.CLOSED] },
      assignedAt: { $lte: now },
    }).select('-studentIds -createdBy -publishedBy')
      .populate('subjectId', 'code name')
      .populate('topicId', 'title')
      .sort({ assignedAt: -1 }).lean();

    const responses = await this.responseModel.find({
      studentId: student._id,
      assignmentId: { $in: assignments.map((item) => item._id) },
    }).populate('latestEvaluationId').lean();
    const byAssignment = new Map(responses.map((item) => [String(item.assignmentId), item]));

    return assignments.map((assignment) => {
      const response = byAssignment.get(String(assignment._id));
      const isOverdue = Boolean(assignment.dueAt && now > assignment.dueAt);
      const submissionStatus = response
        ? response.isLate ? 'submitted_late' : 'submitted'
        : assignment.status === AssignmentStatus.CLOSED || isOverdue ? 'missing' : 'pending';
      return {
        ...assignment,
        questions: assignment.questions.map((question) => ({
          ...question,
          questionId: String(question.questionId),
        })),
        submissionStatus,
        response: response ?? null,
        evaluationStatus: response?.latestEvaluationId && (response.latestEvaluationId as unknown as { submissionAttempt?: number }).submissionAttempt === response.attemptCount
          ? 'evaluated' : response ? 'awaiting_evaluation' : 'not_submitted',
      };
    });
  }

  async summaryForAssignment(assignmentId: string, userId: string, role: UserRole) {
    const roster = await this.listForAssignment(assignmentId, userId, role);
    const summary = {
      totalAssigned: roster.length,
      submitted: 0,
      evaluated: 0,
      awaitingEvaluation: 0,
      late: 0,
      missing: 0,
      pending: 0,
      averageMarks: 0,
      averagePercentage: 0,
      completionRate: 0,
      evaluationRate: 0,
    };
    let evaluatedMarks = 0;
    let evaluatedTotal = 0;

    for (const item of roster) {
      if (item.submissionStatus === 'missing') {
        summary.missing += 1;
        continue;
      }
      if (item.submissionStatus === 'pending') {
        summary.pending += 1;
        continue;
      }
      summary.submitted += 1;
      const response = item.response as unknown as {
        latestEvaluationId?: { marksAwarded?: number; totalMarks?: number; submissionAttempt?: number };
        attemptCount?: number;
      } | null;
      if (response?.isLate) summary.late += 1;
      const evaluation = response?.latestEvaluationId;
      if (evaluation && evaluation.submissionAttempt === response?.attemptCount) {
        summary.evaluated += 1;
        evaluatedMarks += evaluation.marksAwarded ?? 0;
        evaluatedTotal += evaluation.totalMarks ?? 0;
      } else {
        summary.awaitingEvaluation += 1;
      }
    }

    summary.averageMarks = summary.evaluated ? Number((evaluatedMarks / summary.evaluated).toFixed(2)) : 0;
    summary.averagePercentage = evaluatedTotal
      ? Number((evaluatedMarks / evaluatedTotal * 100).toFixed(2))
      : 0;
    summary.completionRate = summary.totalAssigned
      ? Number((summary.submitted / summary.totalAssigned * 100).toFixed(2))
      : 0;
    summary.evaluationRate = summary.totalAssigned
      ? Number((summary.evaluated / summary.totalAssigned * 100).toFixed(2))
      : 0;
    return summary;
  }

  async listForAssignment(assignmentId: string, userId: string, role: UserRole) {
    const assignment = await this.assignmentsService.findAssignment(assignmentId);
    await this.assignmentsService.assertCanManageClassSubject(
      userId, role, String(assignment.classId), String(assignment.subjectId), String(assignment.academicYearId),
    );
    const [students, responses] = await Promise.all([
      this.studentModel.find({
        _id: { $in: assignment.studentIds },
      }).select('admissionNumber firstName middleName lastName').lean(),
      this.responseModel.find({ assignmentId: new Types.ObjectId(assignmentId) })
        .populate('latestEvaluationId')
        .sort({ submittedAt: -1 }).lean(),
    ]);
    const responseByStudent = new Map(responses.map((item) => [String(item.studentId), item]));
    const now = new Date();
    return students.map((student) => {
      const response = responseByStudent.get(String(student._id));
      const latestEvaluation = response?.latestEvaluationId as unknown as { submissionAttempt?: number } | undefined;
      const isEvaluated = Boolean(latestEvaluation && latestEvaluation.submissionAttempt === response?.attemptCount);
      const submissionStatus = response
        ? isEvaluated ? 'evaluated' : response.isLate ? 'submitted_late' : 'submitted'
        : assignment.status === AssignmentStatus.CLOSED || (assignment.dueAt && now > assignment.dueAt) ? 'missing' : 'pending';
      return { student, response: response ?? null, submissionStatus };
    });
  }
}
