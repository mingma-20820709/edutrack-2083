import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { skipSchoolTenant } from '../../schools/school-tenant.plugin.js';

export const SHARED_QUESTION_STATUSES = ['pending', 'approved', 'rejected'] as const;
export type SharedQuestionStatus = (typeof SHARED_QUESTION_STATUSES)[number];

@Schema({ _id: false })
export class SharedQuestionOption {
  @Prop({ required: true, trim: true, maxlength: 500 })
  text: string;

  @Prop({ trim: true, maxlength: 500 })
  textNepali?: string;

  // Present when a shared option is sourced from an approved public GK fact.
  @Prop({ type: Types.ObjectId, ref: 'GkKnowledgeRecord' })
  knowledgeRecordId?: Types.ObjectId;

  @Prop({ default: false })
  isCorrect: boolean;
}

/**
 * Public-library snapshot. It deliberately stores question content rather than
 * exposing the source school's quiz_questions document or school metadata.
 */
@Schema({ timestamps: true, collection: 'shared_academic_questions' })
export class SharedAcademicQuestion {
  @Prop({ required: true, type: Types.ObjectId, ref: 'Question' })
  sourceQuestionId: Types.ObjectId;

  @Prop({ required: true, type: Types.ObjectId, ref: 'School' })
  sourceSchoolId: Types.ObjectId;

  @Prop({ required: true, type: Types.ObjectId, ref: 'User' })
  submittedBy: Types.ObjectId;

  @Prop({ required: true, min: 1 })
  sourceVersion: number;

  @Prop({ required: true, trim: true, maxlength: 1000 })
  text: string;

  @Prop({ trim: true, maxlength: 1000 })
  textNepali?: string;

  @Prop({ type: String, required: true })
  type: string;

  @Prop({ type: [Object], default: [] })
  options: SharedQuestionOption[];

  @Prop({ required: true, trim: true })
  correctAnswer: string;

  @Prop({ trim: true, maxlength: 1000 })
  correctAnswerNepali?: string;

  @Prop({ trim: true, maxlength: 1000 })
  explanation?: string;

  @Prop({ trim: true, maxlength: 1000 })
  explanationNepali?: string;

  @Prop({ min: 5, max: 3600 })
  timeLimitSeconds?: number;

  @Prop({ type: String })
  category?: string;

  @Prop({ required: true, trim: true })
  subject: string;

  @Prop({ required: true, trim: true })
  classLevel: string;

  @Prop({ trim: true })
  topic?: string;

  @Prop({ trim: true, maxlength: 500 })
  curriculumUnitTitle?: string;

  @Prop({ trim: true, maxlength: 500 })
  curriculumChapterTitle?: string;

  @Prop({ trim: true, maxlength: 500 })
  curriculumLessonTitle?: string;

  @Prop({ trim: true, maxlength: 500 })
  curriculumTopicTitle?: string;

  @Prop({ type: [String], default: [] })
  compatibleRoundFormats: string[];

  @Prop({ required: true, trim: true })
  difficulty: string;

  @Prop({ trim: true })
  language?: string;

  @Prop({ default: 1, min: 0.25 })
  marks: number;

  @Prop({ default: 0, min: 0 })
  negativeMarks: number;

  @Prop({ trim: true, maxlength: 500 })
  mediaUrl?: string;

  @Prop({ type: String, enum: ['image', 'audio', 'video', 'document', 'animation'] })
  mediaType?: 'image' | 'audio' | 'video' | 'document' | 'animation';

  // Describes the prompt's presentation independently from its answer format.
  @Prop({ type: String, enum: ['text', 'image', 'audio', 'video', 'symbol', 'diagram', 'map', 'document', 'animation', 'equation'], default: 'text' })
  presentationType?: string;

  @Prop({ type: String, enum: SHARED_QUESTION_STATUSES, default: 'pending' })
  status: SharedQuestionStatus;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  reviewedBy?: Types.ObjectId;

  @Prop()
  reviewedAt?: Date;

  @Prop({ trim: true, maxlength: 500 })
  reviewNote?: string;
}

export const SharedAcademicQuestionSchema = SchemaFactory.createForClass(SharedAcademicQuestion);
skipSchoolTenant(SharedAcademicQuestionSchema);
SharedAcademicQuestionSchema.index({ status: 1, subject: 1, classLevel: 1, createdAt: -1 });
SharedAcademicQuestionSchema.index({ sourceQuestionId: 1, sourceVersion: 1 }, { unique: true });
