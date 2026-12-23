import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Schema as MongooseSchema, Types } from 'mongoose';
import type { HydratedDocument } from 'mongoose';

export type StudentWeaknessDocument = HydratedDocument<StudentWeakness>;

export enum WeaknessStatus {
  ACTIVE = 'active',
  IMPROVING = 'improving',
  RESOLVED = 'resolved',
}

@Schema({ timestamps: true, collection: 'studentweaknesses' })
export class StudentWeakness {
  @Prop({ type: Types.ObjectId, ref: 'Student', required: true, index: true })
  studentId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'SchoolClass', required: true, index: true })
  classId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Subject', required: true, index: true })
  subjectId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Topic', index: true })
  topicId?: Types.ObjectId;

  @Prop({ required: true, trim: true, lowercase: true, maxlength: 120 })
  tag: string;

  @Prop({ required: true, trim: true, maxlength: 240 })
  displayTag: string;

  @Prop({ type: Number, default: 0, min: 0 })
  occurrenceCount: number;

  @Prop({ type: [Types.ObjectId], ref: 'Evaluation', default: [] })
  evaluationIds: Types.ObjectId[];

  @Prop({ type: Date, required: true })
  firstObservedAt: Date;

  @Prop({ type: Date, required: true })
  lastObservedAt: Date;

  @Prop({ type: String, enum: WeaknessStatus, default: WeaknessStatus.ACTIVE, index: true })
  status: WeaknessStatus;

  @Prop({ type: Date })
  resolvedAt?: Date;


  @Prop({ type: MongooseSchema.Types.Mixed })
  supportPlan?: {
    status: 'identified' | 'active' | 'under_review' | 'closed';
    identifiedAt: Date;
    startedAt?: Date;
    baseline?: { score: number; maxScore: number; percentage: number; assessedAt: Date; note?: string; recordedBy: Types.ObjectId };
    goals: Array<{ id: string; description: string; targetPercentage: number; dueAt?: Date; createdAt: Date; status: 'active' | 'achieved' | 'revised' }>;
    progress: Array<{ score: number; maxScore: number; percentage: number; assessedAt: Date; note?: string; evidenceType: 'practice' | 'reassessment'; assignmentId?: Types.ObjectId; interventionId?: string; recordedBy: Types.ObjectId }>;
    decisions: Array<{ action: 'continue' | 'change' | 'close'; note: string; decidedAt: Date; decidedBy: Types.ObjectId }>;
    interventions?: Array<{ id: string; signalCategory: string; focus: string; strategy: 'reteach' | 'guided_practice' | 'small_group' | 'worked_examples' | 'visual_materials' | 'scaffolded_tasks' | 'diagnostic_check' | 'other'; activities: string[]; startedAt: Date; reviewAt: Date; status: 'planned' | 'active' | 'completed' | 'changed'; teacherNote?: string; outcomeNote?: string; createdBy: Types.ObjectId; updatedAt: Date; completedAt?: Date }>;
    closedAt?: Date;
    closureOutcome?: string;
  };

  @Prop({ type: Date, index: true })
  followUpAt?: Date;

  @Prop({ type: String, trim: true, maxlength: 1000 })
  followUpNote?: string;

  @Prop({ type: Date })
  followUpCompletedAt?: Date;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  lastUpdatedBy?: Types.ObjectId;
}

export const StudentWeaknessSchema = SchemaFactory.createForClass(StudentWeakness);
StudentWeaknessSchema.index(
  { studentId: 1, classId: 1, subjectId: 1, topicId: 1, tag: 1 },
  { unique: true },
);
StudentWeaknessSchema.index({ studentId: 1, status: 1, lastObservedAt: -1 });
