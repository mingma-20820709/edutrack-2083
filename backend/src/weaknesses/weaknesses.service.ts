import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ACADEMIC_STAFF_ROLES, UserRole } from '../users/schemas/user.schema.js';
import { Teacher } from '../teachers/schemas/teacher.schema.js';
import { TeacherAssignment } from '../teacher-assignments/schemas/teacher-assignment.schema.js';
import { Student } from '../students/schemas/student.schema.js';
import { StudentWeakness, WeaknessStatus } from './schemas/student-weakness.schema.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { NotificationCategory } from '../notifications/schemas/notification.schema.js';

export interface WeaknessActor {
  userId: string;
  role: UserRole;
}

export interface RecordWeaknessesInput {
  studentId: Types.ObjectId;
  classId: Types.ObjectId;
  subjectId: Types.ObjectId;
  topicId?: Types.ObjectId;
  evaluationId: Types.ObjectId;
  evaluatedBy: Types.ObjectId;
  tags: string[];
}

@Injectable()
export class WeaknessesService {
  constructor(
    @InjectModel(StudentWeakness.name)
    private readonly weaknessModel: Model<StudentWeakness>,
    @InjectModel(Teacher.name)
    private readonly teacherModel: Model<Teacher>,
    @InjectModel(TeacherAssignment.name)
    private readonly teacherAssignmentModel: Model<TeacherAssignment>,
    @InjectModel(Student.name)
    private readonly studentModel: Model<Student>,
    private readonly notificationsService: NotificationsService,
  ) {}

  async recordEvaluation(input: RecordWeaknessesInput) {
    const now = new Date();
    const tags = [...new Set(input.tags.map((tag) => tag.trim()).filter(Boolean))];
    if (tags.length === 0) return [];

    const operations = tags.map((displayTag) => ({
      updateOne: {
        filter: {
          studentId: input.studentId,
          classId: input.classId,
          subjectId: input.subjectId,
          topicId: input.topicId ?? null,
          tag: displayTag.toLocaleLowerCase(),
        },
        update: {
          $set: {
            displayTag,
            lastObservedAt: now,
            status: WeaknessStatus.ACTIVE,
            resolvedAt: null,
            lastUpdatedBy: input.evaluatedBy,
          },
          $setOnInsert: {
            firstObservedAt: now,
            supportPlan: {
              status: 'identified',
              identifiedAt: now,
              goals: [],
              progress: [],
              decisions: [],
            },
          },
          $inc: { occurrenceCount: 1 },
          $addToSet: { evaluationIds: input.evaluationId },
        },
        upsert: true,
      },
    }));
    await this.weaknessModel.bulkWrite(operations);
    return this.weaknessModel.find({
      studentId: input.studentId,
      classId: input.classId,
      subjectId: input.subjectId,
      tag: { $in: tags.map((tag) => tag.toLocaleLowerCase()) },
    }).lean();
  }

  private newSupportPlan() {
    return {
      status: 'identified' as const,
      identifiedAt: new Date(),
      goals: [] as Array<{ id: string; description: string; targetPercentage: number; dueAt?: Date; createdAt: Date; status: 'active' | 'achieved' | 'revised' }>,
      progress: [] as Array<{ score: number; maxScore: number; percentage: number; assessedAt: Date; note?: string; evidenceType: 'practice' | 'reassessment'; assignmentId?: Types.ObjectId; recordedBy: Types.ObjectId }>,
      decisions: [] as Array<{ action: 'continue' | 'change' | 'close'; note: string; decidedAt: Date; decidedBy: Types.ObjectId }>,
    };
  }

  private async getManagedWeakness(id: string, actor: WeaknessActor) {
    if (!Types.ObjectId.isValid(id)) throw new BadRequestException('Invalid learning-support record ID');
    const weakness = await this.weaknessModel.findById(id);
    if (!weakness) throw new NotFoundException('Learning-support record not found');
    await this.assertCanManage(weakness, actor);
    return weakness;
  }

  async recordSupportBaseline(id: string, input: { score: number; maxScore: number; note?: string }, actor: WeaknessActor) {
    const weakness = await this.getManagedWeakness(id, actor);
    if (!Number.isFinite(input.score) || !Number.isFinite(input.maxScore) || input.maxScore <= 0 || input.score < 0 || input.score > input.maxScore) {
      throw new BadRequestException('Baseline score must be between zero and the maximum score');
    }
    const plan = (weakness.supportPlan ?? this.newSupportPlan()) as NonNullable<StudentWeakness['supportPlan']>;
    if (plan.status === 'closed') throw new BadRequestException('A closed support plan cannot be changed');
    if (plan.baseline) throw new BadRequestException('The baseline is already recorded. Add a reassessment to track progress.');
    plan.baseline = {
      score: input.score,
      maxScore: input.maxScore,
      percentage: Math.round((input.score / input.maxScore) * 10000) / 100,
      assessedAt: new Date(),
      note: input.note?.trim(),
      recordedBy: new Types.ObjectId(actor.userId),
    };
    plan.status = plan.status === 'identified' ? 'active' : plan.status;
    plan.startedAt ??= new Date();
    weakness.supportPlan = plan;
    weakness.markModified('supportPlan');
    return weakness.save();
  }

  async addSupportGoal(id: string, input: { description: string; targetPercentage: number; dueAt?: string }, actor: WeaknessActor) {
    const weakness = await this.getManagedWeakness(id, actor);
    const plan = (weakness.supportPlan ?? this.newSupportPlan()) as NonNullable<StudentWeakness['supportPlan']>;
    if (!plan.baseline) throw new BadRequestException('Record a baseline assessment before setting goals');
    if (plan.status === 'closed') throw new BadRequestException('A closed support plan cannot be changed');
    if (!input.description?.trim() || input.description.trim().length > 300) throw new BadRequestException('Goal description is required and must be under 300 characters');
    if (!Number.isFinite(input.targetPercentage) || input.targetPercentage < 1 || input.targetPercentage > 100) throw new BadRequestException('Goal target must be between 1 and 100 percent');
    const dueAt = input.dueAt ? new Date(input.dueAt) : undefined;
    if (dueAt && Number.isNaN(dueAt.getTime())) throw new BadRequestException('Invalid goal due date');
    plan.goals.push({
      id: new Types.ObjectId().toString(),
      description: input.description.trim(),
      targetPercentage: input.targetPercentage,
      dueAt,
      createdAt: new Date(),
      status: 'active',
    });
    plan.status = 'active';
    plan.startedAt ??= new Date();
    weakness.supportPlan = plan;
    weakness.markModified('supportPlan');
    return weakness.save();
  }

  async recordLinkedPracticeResult(id: Types.ObjectId, input: { percentage: number; marksAwarded: number; totalMarks: number; assignmentId: Types.ObjectId; interventionId?: string }, actor: WeaknessActor) {
    const weakness = await this.getManagedWeakness(id.toString(), actor);
    const plan = weakness.supportPlan as NonNullable<StudentWeakness['supportPlan']> | undefined;
    if (!plan?.baseline || plan.status === 'closed') return null;
    if (input.totalMarks <= 0) return null;
    const percentage = Math.max(0, Math.min(100, Number(input.percentage.toFixed(2))));
    plan.progress.push({
      score: Math.max(0, input.marksAwarded),
      maxScore: input.totalMarks,
      percentage,
      assessedAt: new Date(),
      note: 'Automatically recorded from evaluated targeted practice.',
      evidenceType: 'practice',
      assignmentId: input.assignmentId,
      interventionId: input.interventionId,
      recordedBy: new Types.ObjectId(actor.userId),
    });
    weakness.supportPlan = plan;
    weakness.markModified('supportPlan');
    await weakness.save();
    return weakness;
  }

  async recordSupportProgress(id: string, input: { score: number; maxScore: number; note?: string; evidenceType: 'practice' | 'reassessment'; assignmentId?: string; interventionId?: string }, actor: WeaknessActor) {
    const weakness = await this.getManagedWeakness(id, actor);
    const plan = weakness.supportPlan as NonNullable<StudentWeakness['supportPlan']> | undefined;
    if (!plan?.baseline) throw new BadRequestException('Record a baseline assessment before adding progress');
    if (plan.status === 'closed') throw new BadRequestException('A closed support plan cannot receive progress records');
    if (!Number.isFinite(input.score) || !Number.isFinite(input.maxScore) || input.maxScore <= 0 || input.score < 0 || input.score > input.maxScore) {
      throw new BadRequestException('Progress score must be between zero and the maximum score');
    }
    if (input.assignmentId && !Types.ObjectId.isValid(input.assignmentId)) throw new BadRequestException('Invalid linked practice assignment');
    if (input.interventionId) {
      const intervention = plan.interventions?.find((item) => item.id === input.interventionId);
      if (!intervention || intervention.status === 'changed') {
        throw new BadRequestException('The selected intervention does not belong to this support plan or is no longer active');
      }
      if (input.evidenceType !== 'reassessment') {
        throw new BadRequestException('Manually linked intervention evidence must be a formal reassessment');
      }
    }
    const percentage = Math.round((input.score / input.maxScore) * 10000) / 100;
    plan.progress.push({
      score: input.score,
      maxScore: input.maxScore,
      percentage,
      assessedAt: new Date(),
      note: input.note?.trim(),
      evidenceType: input.evidenceType,
      assignmentId: input.assignmentId ? new Types.ObjectId(input.assignmentId) : undefined,
      interventionId: input.interventionId,
      recordedBy: new Types.ObjectId(actor.userId),
    });
    const latest = [...plan.progress].sort((a, b) => new Date(b.assessedAt).getTime() - new Date(a.assessedAt).getTime())[0];
    if (input.evidenceType === 'reassessment') {
      for (const goal of plan.goals) {
        if (goal.status !== 'revised') goal.status = latest.percentage >= goal.targetPercentage ? 'achieved' : 'active';
      }
    }
    if (plan.status === 'identified') plan.status = 'active';
    weakness.supportPlan = plan;
    weakness.markModified('supportPlan');
    const saved = await weakness.save();
    if (input.evidenceType === 'reassessment') {
      const intervention = input.interventionId
        ? plan.interventions?.find((item) => item.id === input.interventionId)
        : undefined;
      await this.notificationsService.notifyStudents([weakness.studentId], {
        category: NotificationCategory.LEARNING_SUPPORT,
        title: 'Learning-support reassessment recorded',
        message: intervention
          ? `A teacher recorded a formal reassessment for the intervention: ${intervention.focus}. Open the portal to review the result and progress history.`
          : 'A teacher recorded a formal reassessment for a learning-support plan. Open the portal to review the result and progress history.',
        entityType: 'student_weakness',
        entityId: weakness._id,
        actionUrl: '/portal',
        actorUserId: new Types.ObjectId(actor.userId),
        parentPermission: 'canViewResults',
      });
    }
    return saved;
  }

  async confirmLearningSignal(input: { studentId: string; classId: string; subjectId: string; category: string; focus: string }, actor: WeaknessActor) {
    if (![input.studentId, input.classId, input.subjectId].every((id) => Types.ObjectId.isValid(id))) {
      throw new BadRequestException('Valid student, class and subject IDs are required');
    }
    if (!input.category?.trim() || input.category.length > 80 || !input.focus?.trim() || input.focus.length > 240) {
      throw new BadRequestException('A valid signal category and learning focus are required');
    }
    const studentId = new Types.ObjectId(input.studentId);
    const classId = new Types.ObjectId(input.classId);
    const subjectId = new Types.ObjectId(input.subjectId);
    const enrolledStudent = await this.studentModel.findOne({ _id: studentId, currentClassId: classId }).select('_id').lean();
    if (!enrolledStudent) throw new BadRequestException('The selected student is not currently enrolled in this class');
    if (actor.role === UserRole.TEACHER) {
      const teacher = await this.teacherModel.findOne({ userId: new Types.ObjectId(actor.userId), isActive: true }).select('_id').lean();
      if (!teacher) throw new ForbiddenException('Active teacher profile is required');
      const allowed = await this.teacherAssignmentModel.exists({ teacherId: teacher._id, classId, subjectId, isActive: true });
      if (!allowed) throw new ForbiddenException('You are not assigned to this class and subject');
    } else if (!ACADEMIC_STAFF_ROLES.includes(actor.role as (typeof ACADEMIC_STAFF_ROLES)[number])) {
      throw new ForbiddenException('You cannot confirm learning-support signals');
    }
    const tag = ('teacher-confirmed:' + input.category + ':' + input.focus).toLocaleLowerCase().replace(/\s+/g, ' ').slice(0, 120);
    const now = new Date();
    const record = await this.weaknessModel.findOneAndUpdate(
      { studentId, classId, subjectId, topicId: null, tag },
      {
        $set: { displayTag: input.focus.trim(), lastObservedAt: now, lastUpdatedBy: new Types.ObjectId(actor.userId) },
        $setOnInsert: {
          firstObservedAt: now,
          occurrenceCount: 1,
          status: WeaknessStatus.ACTIVE,
          supportPlan: { status: 'identified', identifiedAt: now, goals: [], progress: [], decisions: [], interventions: [] },
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
    return { id: record._id, studentId: record.studentId, classId: record.classId, subjectId: record.subjectId, displayTag: record.displayTag };
  }

  async createIntervention(
    id: string,
    input: {
      signalCategory: string;
      focus: string;
      strategy: 'reteach' | 'guided_practice' | 'small_group' | 'worked_examples' | 'visual_materials' | 'scaffolded_tasks' | 'diagnostic_check' | 'other';
      activities: string[];
      reviewAt: string;
      teacherNote?: string;
    },
    actor: WeaknessActor,
  ) {
    const weakness = await this.getManagedWeakness(id, actor);
    const plan = (weakness.supportPlan ?? this.newSupportPlan()) as NonNullable<StudentWeakness['supportPlan']>;
    if (plan.status === 'closed') throw new BadRequestException('A closed support plan cannot receive a new intervention');
    if (!input.focus?.trim() || input.focus.trim().length > 240) throw new BadRequestException('Intervention focus is required and must be under 240 characters');
    if (!input.signalCategory?.trim() || input.signalCategory.length > 80) throw new BadRequestException('A valid learning signal category is required');
    if (!Array.isArray(input.activities) || input.activities.length < 1 || input.activities.length > 8 ||
        input.activities.some((activity) => typeof activity !== 'string' || !activity.trim() || activity.trim().length > 240)) {
      throw new BadRequestException('Provide between one and eight short intervention activities');
    }
    const reviewAt = new Date(input.reviewAt);
    if (!input.reviewAt || Number.isNaN(reviewAt.getTime()) || reviewAt.getTime() < Date.now()) {
      throw new BadRequestException('Choose a valid review date that is not in the past');
    }
    if (input.teacherNote && input.teacherNote.length > 1000) throw new BadRequestException('Teacher note must be under 1000 characters');
    const intervention = {
      id: new Types.ObjectId().toString(),
      signalCategory: input.signalCategory.trim(),
      focus: input.focus.trim(),
      strategy: input.strategy,
      activities: input.activities.map((activity) => activity.trim()),
      startedAt: new Date(),
      reviewAt,
      status: 'active' as const,
      teacherNote: input.teacherNote?.trim(),
      createdBy: new Types.ObjectId(actor.userId),
      updatedAt: new Date(),
    };
    plan.interventions ??= [];
    plan.interventions.push(intervention);
    weakness.followUpAt = reviewAt;
    weakness.followUpNote = 'Review intervention: ' + intervention.focus;
    weakness.followUpCompletedAt = undefined;
    plan.status = plan.status === 'identified' ? 'active' : plan.status;
    plan.startedAt ??= new Date();
    weakness.supportPlan = plan;
    weakness.markModified('supportPlan');
    const saved = await weakness.save();
    await this.notificationsService.notifyStudents([weakness.studentId], {
      category: NotificationCategory.LEARNING_SUPPORT,
      title: 'Learning-support activity planned',
      message: 'A teacher has recorded a learning-support activity and review date. Open the portal to see the learning focus and next steps.',
      entityType: 'student_weakness',
      entityId: weakness._id,
      actionUrl: '/portal',
      actorUserId: new Types.ObjectId(actor.userId),
      parentPermission: 'canViewResults',
    });
    return saved;
  }

  async updateIntervention(
    id: string,
    interventionId: string,
    input: { status: 'planned' | 'active' | 'completed' | 'changed'; outcomeNote?: string; reviewAt?: string },
    actor: WeaknessActor,
  ) {
    const weakness = await this.getManagedWeakness(id, actor);
    const plan = weakness.supportPlan as NonNullable<StudentWeakness['supportPlan']> | undefined;
    if (!plan || plan.status === 'closed') throw new BadRequestException('An active support plan is required to update an intervention');
    const intervention = (plan.interventions ?? []).find((item) => item.id === interventionId);
    if (!intervention) throw new NotFoundException('Intervention record not found');
    const previousReviewAt = intervention.reviewAt ? new Date(intervention.reviewAt).getTime() : null;
    let reviewDateChanged = false;
    if (input.reviewAt) {
      const reviewAt = new Date(input.reviewAt);
      if (Number.isNaN(reviewAt.getTime())) throw new BadRequestException('Invalid intervention review date');
      reviewDateChanged = previousReviewAt !== reviewAt.getTime();
      intervention.reviewAt = reviewAt;
      weakness.followUpAt = reviewAt;
      weakness.followUpNote = 'Review intervention: ' + intervention.focus;
      weakness.followUpCompletedAt = undefined;
    }
    if (['completed', 'changed'].includes(input.status) && !input.outcomeNote?.trim()) {
      throw new BadRequestException('Record a brief outcome or reason before completing or changing an intervention');
    }
    if (input.outcomeNote && input.outcomeNote.length > 1000) throw new BadRequestException('Outcome note must be under 1000 characters');
    intervention.status = input.status;
    intervention.outcomeNote = input.outcomeNote?.trim() || intervention.outcomeNote;
    intervention.updatedAt = new Date();
    intervention.completedAt = input.status === 'completed' ? new Date() : undefined;
    weakness.supportPlan = plan;
    weakness.markModified('supportPlan');
    const saved = await weakness.save();
    if (input.status === 'completed' || input.status === 'changed' || reviewDateChanged) {
      await this.notificationsService.notifyStudents([weakness.studentId], {
        category: NotificationCategory.LEARNING_SUPPORT,
        title: input.status === 'completed'
          ? 'Learning-support activity completed'
          : input.status === 'changed'
            ? 'Learning-support activity changed'
            : 'Learning-support review date changed',
        message: input.status === 'completed'
          ? 'A teacher completed a learning-support activity and recorded its outcome.'
          : input.status === 'changed'
            ? 'A teacher changed a learning-support activity and recorded the reason.'
            : 'A teacher changed the review date for a learning-support activity. Open the portal to see the updated schedule.',
        entityType: 'student_weakness',
        entityId: weakness._id,
        actionUrl: '/portal',
        actorUserId: new Types.ObjectId(actor.userId),
        parentPermission: 'canViewResults',
      });
    }
    return saved;
  }

  async decideSupportPlan(id: string, input: { action: 'continue' | 'change' | 'close'; note: string; closureOutcome?: string }, actor: WeaknessActor) {
    const weakness = await this.getManagedWeakness(id, actor);
    const plan = weakness.supportPlan as NonNullable<StudentWeakness['supportPlan']> | undefined;
    if (!plan?.baseline) throw new BadRequestException('A baseline assessment is required before making a plan decision');
    if (!input.note?.trim() || input.note.trim().length > 1000) throw new BadRequestException('A decision note is required');
    if (plan.status === 'closed') throw new BadRequestException('This support plan is already closed');
    if (input.action === 'close') {
      const activeGoals = plan.goals.filter((goal) => goal.status !== 'revised');
      const latestReassessment = plan.progress.filter((entry) => entry.evidenceType === 'reassessment')
        .sort((a,b)=>new Date(b.assessedAt).getTime()-new Date(a.assessedAt).getTime())[0];
      if (!input.closureOutcome?.trim()) throw new BadRequestException('Record the outcome when closing a support plan');
      if (!activeGoals.length || !latestReassessment || activeGoals.some((goal) => latestReassessment.percentage < goal.targetPercentage)) {
        throw new BadRequestException('All active measurable goals must be achieved in a recorded reassessment before closing this plan');
      }
      plan.status = 'closed';
      plan.closedAt = new Date();
      plan.closureOutcome = input.closureOutcome.trim();
      weakness.status = WeaknessStatus.RESOLVED;
      weakness.resolvedAt = new Date();
    } else {
      plan.status = input.action === 'change' ? 'under_review' : 'active';
      if (input.action === 'change') {
        for (const goal of plan.goals) if (goal.status === 'active') goal.status = 'revised';
      }
    }
    plan.decisions.push({
      action: input.action,
      note: input.note.trim(),
      decidedAt: new Date(),
      decidedBy: new Types.ObjectId(actor.userId),
    });
    weakness.supportPlan = plan;
    weakness.markModified('supportPlan');
    const saved = await weakness.save();
    await this.notificationsService.notifyStudents([weakness.studentId], {
      category: NotificationCategory.LEARNING_SUPPORT,
      title: input.action === 'close'
        ? 'Learning-support plan completed'
        : input.action === 'change'
          ? 'Learning-support plan revised'
          : 'Learning-support plan continued',
      message: input.action === 'close'
        ? 'A teacher completed the learning-support plan and recorded its outcome.'
        : input.action === 'change'
          ? 'A teacher revised the learning-support plan. Open the portal to review the updated direction.'
          : 'A teacher confirmed that the learning-support plan will continue.',
      entityType: 'student_weakness',
      entityId: weakness._id,
      actionUrl: '/portal',
      actorUserId: new Types.ObjectId(actor.userId),
      parentPermission: 'canViewResults',
    });
    return saved;
  }

  async findFollowUps(actor: WeaknessActor) {
    const filter: Record<string, unknown> = { followUpAt: { $exists: true } };
    if (actor.role === UserRole.TEACHER) {
      const teacher = await this.teacherModel.findOne({
        userId: new Types.ObjectId(actor.userId),
        isActive: true,
      }).select('_id').lean();
      if (!teacher) throw new ForbiddenException('Active teacher profile not found');
      const assignments = await this.teacherAssignmentModel.find({
        teacherId: teacher._id,
        isActive: true,
      }).select('classId subjectId').lean();
      if (!assignments.length) return [];
      filter.$or = assignments.map((item) => ({ classId: item.classId, subjectId: item.subjectId }));
    } else if (!ACADEMIC_STAFF_ROLES.includes(actor.role as (typeof ACADEMIC_STAFF_ROLES)[number])) {
      throw new ForbiddenException('You cannot view learning-support follow-ups');
    }
    return this.weaknessModel.find(filter as never)
      .populate('studentId', 'firstName middleName lastName admissionNumber rollNumber')
      .populate('subjectId', 'code name')
      .populate('classId', 'className section academicYear')
      .sort({ followUpCompletedAt: 1, followUpAt: 1 })
      .lean();
  }

  async completeFollowUp(id: string, actor: WeaknessActor) {
    if (!Types.ObjectId.isValid(id)) throw new BadRequestException('Invalid weakness ID format');
    const weakness = await this.weaknessModel.findById(id);
    if (!weakness) throw new NotFoundException('Student weakness not found');
    await this.assertCanManage(weakness, actor);
    if (!weakness.followUpAt) throw new BadRequestException('Schedule a follow-up before completing it');
    weakness.followUpCompletedAt = new Date();
    const saved = await weakness.save();
    await this.notificationsService.notifyStudents([weakness.studentId], {
      category: NotificationCategory.LEARNING_SUPPORT,
      title: 'Learning-support review completed',
      message: 'A teacher recorded a learning-support review. Open the portal to view the latest feedback and next steps.',
      entityType: 'student_weakness',
      entityId: weakness._id,
      actionUrl: '/portal',
      actorUserId: new Types.ObjectId(actor.userId),
      parentPermission: 'canViewResults',
    });
    return saved;
  }

  async findForStudent(studentId: string, actor: WeaknessActor) {
    if (!Types.ObjectId.isValid(studentId)) {
      throw new BadRequestException('Invalid student ID format');
    }

    const filter: Record<string, unknown> = {
      studentId: new Types.ObjectId(studentId),
    };

    if (actor.role === UserRole.TEACHER) {
      const teacher = await this.teacherModel.findOne({
        userId: new Types.ObjectId(actor.userId),
        isActive: true,
      }).select('_id').lean();
      if (!teacher) throw new ForbiddenException('Active teacher profile not found');

      const assignments = await this.teacherAssignmentModel.find({
        teacherId: teacher._id,
        isActive: true,
      }).select('classId subjectId').lean();
      if (assignments.length === 0) return [];
      filter.$or = assignments.map((item) => ({
        classId: item.classId,
        subjectId: item.subjectId,
      }));
    } else if (!ACADEMIC_STAFF_ROLES.includes(actor.role as (typeof ACADEMIC_STAFF_ROLES)[number])) {
      throw new ForbiddenException('You cannot view student learning weaknesses');
    }

    return this.weaknessModel.find(filter as never)
      .populate('subjectId', 'code name')
      .populate('topicId', 'title chapterNumber')
      .populate('classId', 'className section academicYear')
      .sort({ status: 1, occurrenceCount: -1, lastObservedAt: -1 })
      .lean();
  }

  async scheduleFollowUp(
    id: string,
    followUpAt: string,
    followUpNote: string | undefined,
    actor: WeaknessActor,
  ) {
    if (!Types.ObjectId.isValid(id)) throw new BadRequestException('Invalid weakness ID format');
    const date = new Date(followUpAt);
    if (!followUpAt || Number.isNaN(date.getTime())) throw new BadRequestException('A valid follow-up date is required');
    if (date.getTime() < Date.now() - 86400000) throw new BadRequestException('Follow-up date cannot be in the past');

    const weakness = await this.weaknessModel.findById(id);
    if (!weakness) throw new NotFoundException('Student weakness not found');
    await this.assertCanManage(weakness, actor);
    weakness.followUpAt = date;
    weakness.followUpNote = followUpNote?.trim() || undefined;
    weakness.followUpCompletedAt = undefined;
    const saved = await weakness.save();
    await this.notificationsService.notifyStudents([weakness.studentId], {
      category: NotificationCategory.LEARNING_SUPPORT,
      title: 'Learning-support review scheduled',
      message: 'A teacher scheduled a learning-support review for ' + date.toLocaleDateString() + '. Open the portal to view the support plan.',
      entityType: 'student_weakness',
      entityId: weakness._id,
      actionUrl: '/portal',
      actorUserId: new Types.ObjectId(actor.userId),
      parentPermission: 'canViewResults',
    });
    return saved;
  }

  private async assertCanManage(weakness: StudentWeakness, actor: WeaknessActor) {
    if (actor.role === UserRole.TEACHER) {
      const teacher = await this.teacherModel.findOne({
        userId: new Types.ObjectId(actor.userId),
        isActive: true,
      }).select('_id').lean();
      if (!teacher) throw new ForbiddenException('Active teacher profile not found');
      const allowed = await this.teacherAssignmentModel.exists({
        teacherId: teacher._id,
        classId: weakness.classId,
        subjectId: weakness.subjectId,
        isActive: true,
      });
      if (!allowed) throw new ForbiddenException('You are not assigned to this class and subject');
    } else if (!ACADEMIC_STAFF_ROLES.includes(actor.role as (typeof ACADEMIC_STAFF_ROLES)[number])) {
      throw new ForbiddenException('You cannot manage student learning weaknesses');
    }
  }

  async updateStatus(
    id: string,
    status: WeaknessStatus,
    actor: WeaknessActor,
  ) {
    if (!Types.ObjectId.isValid(id)) throw new BadRequestException('Invalid weakness ID format');
    const weakness = await this.weaknessModel.findById(id);
    if (!weakness) throw new NotFoundException('Student weakness not found');

    if (actor.role === UserRole.TEACHER) {
      const teacher = await this.teacherModel.findOne({
        userId: new Types.ObjectId(actor.userId),
        isActive: true,
      }).select('_id').lean();
      if (!teacher) throw new ForbiddenException('Active teacher profile not found');
      const allowed = await this.teacherAssignmentModel.exists({
        teacherId: teacher._id,
        classId: weakness.classId,
        subjectId: weakness.subjectId,
        isActive: true,
      });
      if (!allowed) throw new ForbiddenException('You are not assigned to this class and subject');
    } else if (!ACADEMIC_STAFF_ROLES.includes(actor.role as (typeof ACADEMIC_STAFF_ROLES)[number])) {
      throw new ForbiddenException('You cannot update student learning weaknesses');
    }

    if (status === WeaknessStatus.RESOLVED && weakness.supportPlan && weakness.supportPlan.status !== 'closed') {
      throw new BadRequestException('Close the learning-support plan with a recorded reassessment outcome before resolving this learning area');
    }
    weakness.status = status;
    weakness.resolvedAt = status === WeaknessStatus.RESOLVED ? new Date() : undefined;
    return weakness.save();
  }
}
