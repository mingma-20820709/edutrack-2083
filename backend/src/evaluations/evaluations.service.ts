import {
  BadRequestException, Injectable, NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AssignmentsService } from '../assignments/assignments.service.js';
import { Assignment, AssignmentKind } from '../assignments/schemas/assignment.schema.js';
import { StudentResponse, ResponseStatus } from '../responses/schemas/response.schema.js';
import { UserRole } from '../users/schemas/user.schema.js';
import { EvaluateResponseDto } from './dto/evaluate-response.dto.js';
import { Evaluation } from './schemas/evaluation.schema.js';
import { WeaknessesService } from '../weaknesses/weaknesses.service.js';
import { WeaknessSeverity, WeaknessSourceType } from '../weaknesses/schemas/weakness.schema.js';

@Injectable()
export class EvaluationsService {
  constructor(
    @InjectModel(Evaluation.name) private readonly evaluationModel: Model<Evaluation>,
    @InjectModel(StudentResponse.name) private readonly responseModel: Model<StudentResponse>,
    @InjectModel(Assignment.name) private readonly assignmentModel: Model<Assignment>,
    private readonly assignmentsService: AssignmentsService,
    private readonly weaknessesService: WeaknessesService,
  ) {}

  async evaluate(responseId: string, dto: EvaluateResponseDto, userId: string, role: UserRole) {
    if (!Types.ObjectId.isValid(responseId)) throw new BadRequestException('Invalid response ID');
    const response = await this.responseModel.findById(responseId);
    if (!response) throw new NotFoundException('Student response not found');
    if (response.status !== ResponseStatus.SUBMITTED) throw new BadRequestException('Only submitted responses can be evaluated');
    const assignment = await this.assignmentModel.findById(response.assignmentId).select('+questions.answerKey');
    if (!assignment) throw new NotFoundException('Assignment not found');
    await this.assignmentsService.assertCanManageClassSubject(userId, role, String(assignment.classId), String(assignment.subjectId), String(assignment.academicYearId));

    const submittedIds = new Set(response.answers.map((answer) => String(answer.questionId)));
    const answerByQuestion = new Map(response.answers.map((answer) => [String(answer.questionId), answer]));
    const assignmentQuestions = new Map(assignment.questions.map((item) => [String(item.questionId), item]));
    const evaluatedIds = new Set(dto.questionResults.map((item) => item.questionId.toLowerCase()));
    if ([...evaluatedIds].some((id) => !submittedIds.has(id) || !assignmentQuestions.has(id))) throw new BadRequestException('Evaluation may only include questions answered in this submission');
    if (evaluatedIds.size !== submittedIds.size) throw new BadRequestException('Evaluate every answered question before completing the evaluation');

    const gradedResults = dto.questionResults.map((item) => {
      const questionId = item.questionId.toLowerCase();
      const question = assignmentQuestions.get(questionId)!;
      const answer = answerByQuestion.get(questionId)!;
      let marksAwarded = item.marksAwarded;
      let autoMarked = false;
      if (marksAwarded === undefined) {
        if (question.questionType === 'mcq') {
          const expected = question.answerKey?.optionKeys;
          if (!Array.isArray(expected) || !expected.length) throw new BadRequestException('The saved question version has no valid MCQ answer key');
          const actualKeys = [...(answer.selectedOptionKeys ?? [])].map((key) => key.toUpperCase()).sort();
          const expectedKeys = expected.map((key) => String(key).toUpperCase()).sort();
          marksAwarded = actualKeys.length === expectedKeys.length && actualKeys.every((key, index) => key === expectedKeys[index]) ? question.marks : 0;
          autoMarked = true;
        } else if (question.questionType === 'true_false') {
          const expected = question.answerKey?.value;
          const actual = answer.answerText?.trim().toLowerCase() || answer.selectedOptionKeys?.[0]?.trim().toLowerCase();
          if ((typeof expected !== 'boolean' && expected !== 'true' && expected !== 'false') || !actual) throw new BadRequestException('The saved true/false question version has no valid answer key or student answer');
          marksAwarded = String(expected).toLowerCase() === actual ? question.marks : 0;
          autoMarked = true;
        } else {
          throw new BadRequestException('Enter marks manually for written, mathematical, diagram and practical answers');
        }
      }
      if (marksAwarded < 0 || marksAwarded > question.marks) throw new BadRequestException(`Marks for question ${questionId} must be between 0 and ${question.marks}`);
      return { ...item, questionId, marksAwarded, autoMarked };
    });

    const marksAwarded = gradedResults.reduce((sum, item) => sum + item.marksAwarded, 0);
    const totalMarks = gradedResults.reduce((sum, item) => sum + (assignmentQuestions.get(item.questionId)?.marks ?? 0), 0);
    const previous = await this.evaluationModel.findOne({ responseId: response._id, isLatest: true });
    const revision = previous ? previous.revision + 1 : 1;
    if (previous) { previous.isLatest = false; await previous.save(); }

    const evaluation = await this.evaluationModel.create({
      responseId: response._id, assignmentId: assignment._id, studentId: response.studentId,
      evaluatedBy: new Types.ObjectId(userId), revision, submissionAttempt: response.attemptCount,
      questionResults: gradedResults.map((item) => ({
        questionId: new Types.ObjectId(item.questionId), marksAwarded: item.marksAwarded,
        feedback: item.feedback, weaknessTags: item.weaknessTags ?? [], strengths: item.strengths ?? [], autoMarked: item.autoMarked,
      })),
      marksAwarded, totalMarks, overallFeedback: dto.overallFeedback, nextSteps: dto.nextSteps ?? [],
      isLatest: true, evaluatedAt: new Date(),
    });
    response.latestEvaluationId = evaluation._id as Types.ObjectId;
    response.status = ResponseStatus.RETURNED;
    await response.save();

    const observedAt = new Date().toISOString();
    await Promise.all(gradedResults.flatMap((item) => [...new Set((item.weaknessTags ?? []).map((tag) => tag.trim().slice(0, 100)).filter(Boolean))].map((tag) =>
      this.weaknessesService.create(String(response.studentId), {
        subjectId: String(assignment.subjectId),
        topicId: assignment.topicId ? String(assignment.topicId) : undefined,
        questionId: item.questionId,
        sourceType: assignment.kind === AssignmentKind.CLASSWORK ? WeaknessSourceType.CLASSWORK : WeaknessSourceType.HOMEWORK,
        sourceId: String(assignment._id),
        submissionAttempt: response.attemptCount,
        weaknessCode: tag,
        description: `Observed learning gap: ${tag}`,
        severity: WeaknessSeverity.MEDIUM,
        observedAt,
      }, userId, role),
    )));
    return evaluation;
  }

  async history(responseId: string, userId: string, role: UserRole) {
    if (!Types.ObjectId.isValid(responseId)) throw new BadRequestException('Invalid response ID');
    const response = await this.responseModel.findById(responseId);
    if (!response) throw new NotFoundException('Student response not found');
    const assignment = await this.assignmentModel.findById(response.assignmentId);
    if (!assignment) throw new NotFoundException('Assignment not found');
    await this.assignmentsService.assertCanManageClassSubject(userId, role, String(assignment.classId), String(assignment.subjectId), String(assignment.academicYearId));
    return this.evaluationModel.find({ responseId: response._id }).populate('evaluatedBy', 'displayName username').sort({ revision: -1 }).lean();
  }
}