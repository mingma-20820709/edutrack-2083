import {
  BadRequestException, Injectable, NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AssignmentsService } from '../assignments/assignments.service.js';
import { Assignment } from '../assignments/schemas/assignment.schema.js';
import { StudentResponse, ResponseStatus } from '../responses/schemas/response.schema.js';
import { UserRole } from '../users/schemas/user.schema.js';
import { EvaluateResponseDto } from './dto/evaluate-response.dto.js';
import { Evaluation } from './schemas/evaluation.schema.js';

@Injectable()
export class EvaluationsService {
  constructor(
    @InjectModel(Evaluation.name) private readonly evaluationModel: Model<Evaluation>,
    @InjectModel(StudentResponse.name) private readonly responseModel: Model<StudentResponse>,
    @InjectModel(Assignment.name) private readonly assignmentModel: Model<Assignment>,
    private readonly assignmentsService: AssignmentsService,
  ) {}

  async evaluate(responseId: string, dto: EvaluateResponseDto, userId: string, role: UserRole) {
    if (!Types.ObjectId.isValid(responseId)) throw new BadRequestException('Invalid response ID');
    const response = await this.responseModel.findById(responseId);
    if (!response) throw new NotFoundException('Student response not found');
    if (response.status !== ResponseStatus.SUBMITTED) {
      throw new BadRequestException('Only submitted responses can be evaluated');
    }
    const assignment = await this.assignmentModel.findById(response.assignmentId);
    if (!assignment) throw new NotFoundException('Assignment not found');
    await this.assignmentsService.assertCanManageClassSubject(
      userId, role, String(assignment.classId), String(assignment.subjectId), String(assignment.academicYearId),
    );

    const submittedIds = new Set(response.answers.map((answer) => String(answer.questionId)));
    const assignmentQuestions = new Map(assignment.questions.map((item) => [
      String(item.questionId), item.marks,
    ]));
    const evaluatedIds = new Set(dto.questionResults.map((item) => item.questionId));
    if ([...evaluatedIds].some((id) => !submittedIds.has(id) || !assignmentQuestions.has(id))) {
      throw new BadRequestException('Evaluation may only include questions answered in this submission');
    }

    for (const item of dto.questionResults) {
      const maximum = assignmentQuestions.get(item.questionId);
      if (maximum === undefined || item.marksAwarded > maximum) {
        throw new BadRequestException(`Marks for question ${item.questionId} cannot exceed ${maximum ?? 0}`);
      }
    }
    if (evaluatedIds.size !== submittedIds.size) {
      throw new BadRequestException('Evaluate every answered question before completing the evaluation');
    }

    const marksAwarded = dto.questionResults.reduce((sum, item) => sum + item.marksAwarded, 0);
    const totalMarks = dto.questionResults.reduce(
      (sum, item) => sum + (assignmentQuestions.get(item.questionId) ?? 0), 0,
    );
    const previous = await this.evaluationModel.findOne({ responseId: response._id, isLatest: true });
    const revision = previous ? previous.revision + 1 : 1;
    if (previous) {
      previous.isLatest = false;
      await previous.save();
    }

    const evaluation = await this.evaluationModel.create({
      responseId: response._id,
      assignmentId: assignment._id,
      studentId: response.studentId,
      evaluatedBy: new Types.ObjectId(userId),
      revision,
      submissionAttempt: response.attemptCount,
      questionResults: dto.questionResults.map((item) => ({
        questionId: new Types.ObjectId(item.questionId),
        marksAwarded: item.marksAwarded,
        feedback: item.feedback,
        weaknessTags: item.weaknessTags ?? [],
        strengths: item.strengths ?? [],
      })),
      marksAwarded,
      totalMarks,
      overallFeedback: dto.overallFeedback,
      nextSteps: dto.nextSteps ?? [],
      isLatest: true,
      evaluatedAt: new Date(),
    });
    response.latestEvaluationId = evaluation._id as Types.ObjectId;
    response.status = ResponseStatus.RETURNED;
    await response.save();
    return evaluation;
  }

  async history(responseId: string, userId: string, role: UserRole) {
    if (!Types.ObjectId.isValid(responseId)) throw new BadRequestException('Invalid response ID');
    const response = await this.responseModel.findById(responseId);
    if (!response) throw new NotFoundException('Student response not found');
    const assignment = await this.assignmentModel.findById(response.assignmentId);
    if (!assignment) throw new NotFoundException('Assignment not found');
    await this.assignmentsService.assertCanManageClassSubject(
      userId, role, String(assignment.classId), String(assignment.subjectId), String(assignment.academicYearId),
    );
    return this.evaluationModel.find({ responseId: response._id })
      .populate('evaluatedBy', 'displayName username')
      .sort({ revision: -1 }).lean();
  }
}
