import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ACADEMIC_STAFF_ROLES, UserRole } from '../users/schemas/user.schema.js';
import { Teacher } from '../teachers/schemas/teacher.schema.js';
import { TeacherAssignment } from '../teacher-assignments/schemas/teacher-assignment.schema.js';
import { Assignment } from '../assignments/schemas/assignment.schema.js';
import { AssessmentObservationValue, QuestionAssessmentMode, QuestionType } from '../questions/schemas/question.schema.js';
import { StudentResponse, ResponseStatus } from '../responses/schemas/response.schema.js';
import { EvaluateResponseDto } from './dto/evaluate-response.dto.js';
import { Evaluation } from './schemas/evaluation.schema.js';
import { WeaknessesService } from '../weaknesses/weaknesses.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { NotificationCategory } from '../notifications/schemas/notification.schema.js';

export interface EvaluationActor {
  userId: string;
  role: UserRole;
}

@Injectable()
export class EvaluationsService {
  constructor(
    @InjectModel(Evaluation.name)
    private readonly evaluationModel: Model<Evaluation>,
    @InjectModel(StudentResponse.name)
    private readonly responseModel: Model<StudentResponse>,
    @InjectModel(Assignment.name)
    private readonly assignmentModel: Model<Assignment>,
    @InjectModel(Teacher.name)
    private readonly teacherModel: Model<Teacher>,
    @InjectModel(TeacherAssignment.name)
    private readonly teacherAssignmentModel: Model<TeacherAssignment>,
    private readonly weaknessesService: WeaknessesService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async evaluate(responseId: string, dto: EvaluateResponseDto, actor: EvaluationActor) {
    this.assertObjectId(responseId);
    const response = await this.responseModel.findById(responseId);
    if (!response) throw new NotFoundException('Student response not found');
    const assignment = await this.assignmentModel.findById(response.assignmentId)
      .select('+questions.answerKey +questions.explanation +questions.markingRubric');
    if (!assignment) throw new NotFoundException('Assignment not found');
    await this.assertAssignmentAccess(assignment, actor);

    const attemptIndex = response.attempts.findIndex(
      (attempt) => attempt.attemptNumber === response.attemptCount,
    );
    if (attemptIndex < 0) throw new BadRequestException('The response has no current submission attempt');
    const attempt = response.attempts[attemptIndex];
    if (!attempt.submittedAt) throw new BadRequestException('Only submitted responses can be evaluated');

    const expectedQuestions = new Map(
      assignment.questions.map((question) => [question.questionId.toString(), question]),
    );
    const providedIds = dto.questionResults.map((item) => item.questionId);
    if (new Set(providedIds).size !== providedIds.length) {
      throw new BadRequestException('A question can be evaluated only once');
    }
    if (
      providedIds.length !== expectedQuestions.size ||
      providedIds.some((id) => !expectedQuestions.has(id))
    ) {
      throw new BadRequestException('Every assigned question must have an evaluation result');
    }

    const answerMap = new Map(attempt.answers.map((answer) => [answer.questionId.toString(), answer]));
    const resultMap = new Map(dto.questionResults.map((result) => [result.questionId, result]));
    const questionResults = assignment.questions.map((question) => {
      const answer = answerMap.get(question.questionId.toString());
      const input = resultMap.get(question.questionId.toString());
      if (!answer || !input) throw new BadRequestException('A submitted answer or evaluation result is missing');

      let marksAwarded = input.marksAwarded;
      let autoMarked = false;
      if (marksAwarded === undefined && question.assessmentMode === QuestionAssessmentMode.READ_ONLY) {
        marksAwarded = 0;
      } else if (marksAwarded === undefined) {
        const automatic = this.autoMark(question, answer);
        if (automatic === null) {
          throw new BadRequestException(
            'Teacher marks are required for this question or its answer key is not configured in a supported format',
          );
        }
        marksAwarded = automatic;
        autoMarked = true;
      }
      if (marksAwarded > question.marks || marksAwarded < -(question.negativeMarks ?? 0)) {
        throw new BadRequestException('Awarded marks must be within the configured question mark range');
      }

      const allowedCriteria = new Set(question.assessmentCriteria ?? []);
      const seenCriteria = new Set<string>();
      const criterionResults = (input.criterionResults ?? []).map((item) => {
        if (!allowedCriteria.has(item.criterion)) {
          throw new BadRequestException('An assessment result contains a criterion not configured for this question');
        }
        if (seenCriteria.has(item.criterion)) throw new BadRequestException('A question criterion can be recorded only once');
        seenCriteria.add(item.criterion);
        if (!Object.values(AssessmentObservationValue).includes(item.value)) {
          throw new BadRequestException('Invalid assessment observation value');
        }
        return { criterion: item.criterion, value: item.value, remark: item.remark?.trim() };
      });

      return {
        questionId: question.questionId,
        marksAwarded,
        maxMarks: question.marks,
        autoMarked,
        criterionResults,
        feedback: input.feedback?.trim(),
        weaknessTags: [...new Set((input.weaknessTags ?? []).map((tag) => tag.trim()).filter(Boolean))],
        strengths: [...new Set((input.strengths ?? []).map((tag) => tag.trim()).filter(Boolean))],
      };
    });

    const marksAwarded = questionResults.reduce((sum, result) => sum + result.marksAwarded, 0);
    const totalMarks = assignment.totalMarks;
    const percentage = totalMarks > 0
      ? Number(((marksAwarded / totalMarks) * 100).toFixed(2))
      : 0;
    const revision = await this.evaluationModel.countDocuments({
      responseId: response._id,
      submissionAttempt: attempt.attemptNumber,
    }) + 1;

    const evaluation = await this.evaluationModel.create({
      responseId: response._id,
      assignmentId: assignment._id,
      studentId: response.studentId,
      submissionAttempt: attempt.attemptNumber,
      revision,
      questionResults,
      totalMarks,
      marksAwarded,
      percentage,
      overallFeedback: dto.overallFeedback?.trim(),
      nextSteps: dto.nextSteps?.trim(),
      evaluatedBy: new Types.ObjectId(actor.userId),
      evaluatedAt: new Date(),
    });

    response.attempts[attemptIndex].evaluationId = evaluation._id;
    response.latestEvaluationId = evaluation._id;
    response.status = ResponseStatus.RETURNED;
    try {
      await response.save();
    } catch (error) {
      await this.evaluationModel.deleteOne({ _id: evaluation._id });
      throw error;
    }

    const weaknessTags = questionResults.flatMap((result) => result.weaknessTags);
    await this.weaknessesService.recordEvaluation({
      studentId: response.studentId,
      classId: assignment.classId,
      subjectId: assignment.subjectId,
      topicId: assignment.topicId,
      evaluationId: evaluation._id,
      evaluatedBy: new Types.ObjectId(actor.userId),
      tags: weaknessTags,
    });
    if (assignment.supportWeaknessId) {
      await this.weaknessesService.recordLinkedPracticeResult(assignment.supportWeaknessId, {
        percentage,
        marksAwarded,
        totalMarks,
        assignmentId: assignment._id,
        interventionId: assignment.supportInterventionId,
      }, actor);
    }
    await this.notificationsService.notifyStudents([response.studentId], {
      category: NotificationCategory.EVALUATION,
      title: 'Your work has been evaluated',
      message: `Your submission for “${assignment.title}” has been checked. Your marks and feedback are available.`,
      entityType: 'evaluation',
      entityId: evaluation._id,
      actorUserId: new Types.ObjectId(actor.userId),
      parentPermission: 'canViewResults',
      metadata: { assignmentId: assignment._id.toString(), percentage },
    });

    return evaluation;
  }

  async history(responseId: string, actor: EvaluationActor) {
    this.assertObjectId(responseId);
    const response = await this.responseModel.findById(responseId);
    if (!response) throw new NotFoundException('Student response not found');
    const assignment = await this.assignmentModel.findById(response.assignmentId);
    if (!assignment) throw new NotFoundException('Assignment not found');
    await this.assertAssignmentAccess(assignment, actor);
    return this.evaluationModel.find({ responseId: response._id })
      .sort({ submissionAttempt: -1, revision: -1 })
      .populate('evaluatedBy', 'displayName username')
      .lean();
  }

  private autoMark(
    question: Assignment['questions'][number],
    answer: StudentResponse['attempts'][number]['answers'][number],
  ): number | null {
    const key = question.answerKey as Record<string, unknown> | undefined;
    if (!key) return null;

    if (question.questionType === QuestionType.MCQ) {
      const raw = key.correctOptionKeys ?? key.correctOptionKey ?? key.answer ?? key.correctAnswer;
      const expected = Array.isArray(raw)
        ? raw.map((item) => String(item).trim().toLowerCase())
        : typeof raw === 'string'
          ? [raw.trim().toLowerCase()]
          : [];
      if (expected.length === 0) return null;
      const actual = (answer.selectedOptionKeys ?? []).map((item) => item.trim().toLowerCase());
      const sortedExpected = [...expected].sort();
      const sortedActual = [...actual].sort();
      const correct = sortedExpected.length === sortedActual.length &&
        sortedExpected.every((item, index) => item === sortedActual[index]);
      return correct ? question.marks : -(question.negativeMarks ?? 0);
    }

    if (question.questionType === QuestionType.TRUE_FALSE) {
      const raw = key.value ?? key.answer ?? key.correctAnswer;
      if (raw === undefined || raw === null) return null;
      const normalize = (value: unknown) => {
        const normalized = String(value).trim().toLowerCase();
        if (['true', 'सही'].includes(normalized)) return 'true';
        if (['false', 'गलत'].includes(normalized)) return 'false';
        return normalized;
      };
      const expected = normalize(raw);
      const actual = answer.answerText ? normalize(answer.answerText) : '';
      if (!actual) return null;
      return actual === expected ? question.marks : -(question.negativeMarks ?? 0);
    }

    return null;
  }

  private async assertAssignmentAccess(assignment: Assignment, actor: EvaluationActor) {
    if (actor.role === UserRole.TEACHER) {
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
      return;
    }
    if (!ACADEMIC_STAFF_ROLES.includes(actor.role as (typeof ACADEMIC_STAFF_ROLES)[number])) {
      throw new ForbiddenException('You cannot evaluate student responses');
    }
  }

  private assertObjectId(id: string) {
    if (!Types.ObjectId.isValid(id)) throw new BadRequestException('Invalid ID format');
  }
}
