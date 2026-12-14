import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Schema as MongooseSchema, Types } from 'mongoose';
import type { HydratedDocument } from 'mongoose';
import { skipSchoolTenant } from '../../schools/school-tenant.plugin.js';

export type QuestionDocument = HydratedDocument<Question>;

export enum QuestionType {
  MCQ = 'mcq',
  SHORT_ANSWER = 'short_answer',
  LONG_ANSWER = 'long_answer',
  MATHEMATICAL = 'mathematical',
  FILL_BLANK = 'fill_blank',
  TRUE_FALSE = 'true_false',
  DIAGRAM = 'diagram',
  PRACTICAL = 'practical',
}

export enum QuestionDifficulty {
  EASY = 'easy',
  MEDIUM = 'medium',
  HARD = 'hard',
}

export enum QuestionStatus {
  DRAFT = 'draft',
  PUBLISHED = 'published',
  ARCHIVED = 'archived',
}

export interface QuestionOption {
  key: string;
  text: string;
  latex?: string;
  imageUrl?: string;
}

export interface QuestionMedia {
  type: 'image' | 'diagram';
  url: string;
  altText?: string;
  caption?: string;
}

@Schema({ _id: false })
export class QuestionRevision {
  @Prop({ required: true, min: 1 })
  version: number;

  @Prop({ required: true })
  questionText: string;

  @Prop({ type: String, enum: QuestionType, required: true })
  questionType: QuestionType;

  @Prop()
  questionLatex?: string;

  @Prop({ type: [Object], default: [] })
  options: QuestionOption[];

  @Prop({ type: MongooseSchema.Types.Mixed })
  answerKey?: Record<string, unknown>;

  @Prop()
  explanation?: string;

  @Prop({ type: MongooseSchema.Types.Mixed })
  markingRubric?: Record<string, unknown>;

  @Prop({ required: true, type: Types.ObjectId, ref: 'User' })
  editedBy: Types.ObjectId;

  @Prop({ required: true })
  editedAt: Date;

  @Prop({ trim: true, maxlength: 300 })
  changeNote?: string;
}
export const QuestionRevisionSchema = SchemaFactory.createForClass(QuestionRevision);
skipSchoolTenant(QuestionRevisionSchema);

@Schema({ timestamps: true, collection: 'questions' })
export class Question {
  @Prop({ trim: true, uppercase: true, maxlength: 40 })
  questionCode?: string;

  @Prop({ type: Types.ObjectId, ref: 'Subject', required: true })
  subjectId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Topic', required: true })
  topicId: Types.ObjectId;

  @Prop({ type: [Types.ObjectId], ref: 'SchoolClass', default: [] })
  classIds: Types.ObjectId[];

  @Prop({ type: String, enum: QuestionType, required: true })
  questionType: QuestionType;

  @Prop({ required: true, trim: true, maxlength: 5000 })
  questionText: string;

  @Prop({ trim: true, maxlength: 5000 })
  questionLatex?: string;

  @Prop({
    type: [{
      key: { type: String, required: true, trim: true },
      text: { type: String, required: true, trim: true },
      latex: { type: String },
      imageUrl: { type: String },
    }],
    default: [],
  })
  options: QuestionOption[];

  @Prop({ type: [Object], default: [] })
  media: QuestionMedia[];

  @Prop({ type: MongooseSchema.Types.Mixed, select: false })
  answerKey?: Record<string, unknown>;

  @Prop({ type: String, select: false, maxlength: 5000 })
  explanation?: string;

  @Prop({ type: MongooseSchema.Types.Mixed, select: false })
  markingRubric?: Record<string, unknown>;

  @Prop({ type: String, enum: QuestionDifficulty, default: QuestionDifficulty.MEDIUM })
  difficulty: QuestionDifficulty;

  @Prop({ required: true, min: 0.1, max: 1000, default: 1 })
  marks: number;

  @Prop({ min: 0, max: 1000, default: 0 })
  negativeMarks: number;

  @Prop({ type: [String], default: [] })
  tags: string[];

  @Prop({ min: 1, max: 600 })
  estimatedMinutes?: number;

  @Prop({ type: String, enum: QuestionStatus, default: QuestionStatus.DRAFT })
  status: QuestionStatus;

  @Prop({ default: true })
  isRandomizable: boolean;

  @Prop({ default: 1, min: 1 })
  version: number;

  @Prop({ type: [QuestionRevisionSchema], default: [], select: false })
  revisions: QuestionRevision[];

  @Prop({ required: true, type: Types.ObjectId, ref: 'User' })
  createdBy: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  updatedBy?: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  publishedBy?: Types.ObjectId;

  @Prop()
  publishedAt?: Date;
}

export const QuestionSchema = SchemaFactory.createForClass(Question);
QuestionSchema.index({ subjectId: 1, topicId: 1, difficulty: 1, status: 1 });
QuestionSchema.index({ classIds: 1, subjectId: 1, difficulty: 1 });
QuestionSchema.index({ tags: 1 });
QuestionSchema.index({ createdBy: 1, status: 1, updatedAt: -1 });
QuestionSchema.index(
  { questionCode: 1 },
  { unique: true, partialFilterExpression: { questionCode: { $type: 'string' } } },
);
