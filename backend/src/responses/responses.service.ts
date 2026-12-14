import {
  BadRequestException, ForbiddenException, Injectable, NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Student, StudentStatus } from '../students/schemas/student.schema.js';
import { Assignment, AssignmentStatus } from '../assignments/schemas/assignment.schema.js';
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
    const student = await this.studentModel.findOne({ userId: new Types.ObjectId(userId) }).select('_id').lean();
    if (!student) throw new ForbiddenException('Student profile not found');
    const response = await this.responseModel.findOne({
      assignmentId: new Types.ObjectId(assignmentId),
      studentId: student._id,
    }).populate('latestEvaluationId').lean();
    if (!response) return null;
    return response;
  }

  async listForAssignment(assignmentId: string, userId: string, role: UserRole) {
    const assignment = await this.assignmentsService.findAssignment(assignmentId);
    await this.assignmentsService.assertCanManageClassSubject(
      userId, role, String(assignment.classId), String(assignment.subjectId),
    );
    return this.responseModel.find({ assignmentId: new Types.ObjectId(assignmentId) })
      .populate('studentId', 'admissionNumber firstName middleName lastName')
      .populate('latestEvaluationId')
      .sort({ submittedAt: -1 }).lean();
  }
}
