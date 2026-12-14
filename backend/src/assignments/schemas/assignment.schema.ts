import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import type { HydratedDocument } from 'mongoose';
import { skipSchoolTenant } from '../../schools/school-tenant.plugin.js';

export type AssignmentDocument = HydratedDocument<Assignment>;

export enum AssignmentKind {
  CLASSWORK = 'classwork',
  HOMEWORK = 'homework',
}

export enum AssignmentStatus {
  DRAFT = 'draft',
  PUBLISHED = 'published',
  CLOSED = 'closed',
  ARCHIVED = 'archived',
}

@Schema({ _id: false })
export class AssignmentQuestion {
  @Prop({ required: true, type: Types.ObjectId, ref: 'Question' })
  questionId: Types.ObjectId;

  @Prop({ required: true, min: 1 })
  questionVersion: number;

  @Prop({ required: true, min: 0.1 })
  marks: number;

  @Prop({ required: true, min: 0 })
  order: number;
}
export const AssignmentQuestionSchema = SchemaFactory.createForClass(AssignmentQuestion);
skipSchoolTenant(AssignmentQuestionSchema);

@Schema({ timestamps: true, collection: 'assignments' })
export class Assignment {
  @Prop({ type: String, enum: AssignmentKind, required: true })
  kind: AssignmentKind;

  @Prop({ required: true, trim: true, maxlength: 180 })
  title: string;

  @Prop({ trim: true, maxlength: 3000 })
  instructions?: string;

  @Prop({ required: true, type: Types.ObjectId, ref: 'SchoolClass' })
  classId: Types.ObjectId;

  @Prop({ required: true, type: Types.ObjectId, ref: 'Subject' })
  subjectId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Topic' })
  topicId?: Types.ObjectId;

  @Prop({ required: true, type: Types.ObjectId, ref: 'AcademicYear' })
  academicYearId: Types.ObjectId;

  @Prop({ type: [Types.ObjectId], ref: 'Student', default: [] })
  studentIds: Types.ObjectId[];

  @Prop({ type: [AssignmentQuestionSchema], default: [] })
  questions: AssignmentQuestion[];

  @Prop({ required: true, min: 0.1 })
  totalMarks: number;

  @Prop({ required: true })
  assignedAt: Date;

  @Prop()
  dueAt?: Date;

  @Prop()
  sessionDate?: Date;

  @Prop({ default: true })
  allowLateSubmission: boolean;

  @Prop({ default: 1, min: 1, max: 20 })
  maxAttempts: number;

  @Prop({ type: String, enum: AssignmentStatus, default: AssignmentStatus.DRAFT })
  status: AssignmentStatus;

  @Prop({ required: true, type: Types.ObjectId, ref: 'User' })
  createdBy: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  publishedBy?: Types.ObjectId;

  @Prop()
  publishedAt?: Date;

  @Prop()
  closedAt?: Date;
}
export const AssignmentSchema = SchemaFactory.createForClass(Assignment);
AssignmentSchema.index({ classId: 1, subjectId: 1, assignedAt: -1 });
AssignmentSchema.index({ kind: 1, status: 1, dueAt: 1 });
AssignmentSchema.index({ studentIds: 1, status: 1 });
