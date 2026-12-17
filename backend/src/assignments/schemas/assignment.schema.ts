import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Schema as MongooseSchema, Types } from 'mongoose';
import type { HydratedDocument } from 'mongoose';
import { QuestionType, QuestionDifficulty } from '../../questions/schemas/question.schema.js';
import { AcademicSessionType } from '../../academic-management/schemas/period.schema.js';
import { TimetableDay } from '../../academic-management/schemas/timetable.schema.js';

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
export class AssignmentQuestionSnapshot {
  @Prop({ type: Types.ObjectId, ref: 'CurriculumQuestion', required: true })
  questionId: Types.ObjectId;

  @Prop({ required: true, min: 1 })
  questionVersion: number;

  @Prop({ type: String, enum: QuestionType, required: true })
  questionType: QuestionType;

  @Prop({ required: true, trim: true })
  questionText: string;

  @Prop()
  questionLatex?: string;

  @Prop({ type: [{ key: String, text: String, latex: String, imageUrl: String }], default: [] })
  options: Array<{ key: string; text: string; latex?: string; imageUrl?: string }>;

  @Prop({ type: [{ type: String, url: String, altText: String, caption: String }], default: [] })
  media: Array<{ type: string; url: string; altText?: string; caption?: string }>;

  @Prop({ type: String, enum: QuestionDifficulty, required: true })
  difficulty: QuestionDifficulty;

  @Prop({ required: true, min: 0.1 })
  marks: number;

  @Prop({ default: 0, min: 0 })
  negativeMarks: number;

  @Prop({ type: MongooseSchema.Types.Mixed, select: false })
  answerKey?: Record<string, unknown>;

  @Prop({ type: String, select: false })
  explanation?: string;

  @Prop({ type: MongooseSchema.Types.Mixed, select: false })
  markingRubric?: Record<string, unknown>;
}

export const AssignmentQuestionSnapshotSchema =
  SchemaFactory.createForClass(AssignmentQuestionSnapshot);

@Schema({ timestamps: true, collection: 'assignments' })
export class Assignment {
  @Prop({ type: String, enum: AssignmentKind, required: true, index: true })
  kind: AssignmentKind;

  @Prop({ required: true, trim: true, maxlength: 180 })
  title: string;

  @Prop({ trim: true, maxlength: 5000 })
  instructions?: string;

  @Prop({ type: Types.ObjectId, ref: 'SchoolClass', required: true, index: true })
  classId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Subject', required: true, index: true })
  subjectId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Topic' })
  topicId?: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'AcademicPeriod', index: true })
  periodId?: Types.ObjectId;

  @Prop({ type: String, enum: AcademicSessionType })
  sessionType?: AcademicSessionType;

  @Prop({ type: String, enum: TimetableDay })
  dayOfWeek?: TimetableDay;

  @Prop({ type: Types.ObjectId, ref: 'AcademicYear', required: true, index: true })
  academicYearId: Types.ObjectId;

  @Prop({ type: [Types.ObjectId], ref: 'Student', required: true, default: [] })
  studentIds: Types.ObjectId[];

  @Prop({ type: [AssignmentQuestionSnapshotSchema], required: true })
  questions: AssignmentQuestionSnapshot[];

  @Prop({ type: String, enum: AssignmentStatus, default: AssignmentStatus.DRAFT, index: true })
  status: AssignmentStatus;

  @Prop({ type: Date, required: true })
  assignedAt: Date;

  @Prop({ type: Date })
  sessionDate?: Date;

  @Prop({ type: Date })
  dueAt?: Date;

  @Prop({ type: Boolean, default: false })
  allowLateSubmission: boolean;

  @Prop({ type: Number, min: 1, default: 1 })
  maxAttempts: number;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  createdBy: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  publishedBy?: Types.ObjectId;

  @Prop({ type: Date })
  publishedAt?: Date;

  @Prop({ type: Date })
  closedAt?: Date;

  @Prop({ type: Number, required: true, min: 0 })
  totalMarks: number;
}

export const AssignmentSchema = SchemaFactory.createForClass(Assignment);
AssignmentSchema.index({ classId: 1, subjectId: 1, academicYearId: 1, assignedAt: -1 });
AssignmentSchema.index({ classId: 1, dayOfWeek: 1, periodId: 1, assignedAt: -1 });
AssignmentSchema.index({ createdBy: 1, assignedAt: -1, status: 1 });
AssignmentSchema.index({ studentIds: 1, status: 1, dueAt: 1 });
AssignmentSchema.index({ createdBy: 1, status: 1, createdAt: -1 });
