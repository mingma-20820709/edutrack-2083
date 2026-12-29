import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { skipSchoolTenant } from '../../schools/school-tenant.plugin.js';

export const QUESTION_TYPES = [
  'mcq',
  'single_choice',
  'multiple_choice',
  'true_false',
  'fill_blank',
  'short_answer',
  'essay',
  'image_based',
  'audio_based',
  'video_based',  'matching',
  'numerical',
] as const;
export type QuestionType = (typeof QUESTION_TYPES)[number];

export const QUESTION_LANGUAGES = ['english', 'nepali', 'bilingual'] as const;
export type QuestionLanguage = (typeof QUESTION_LANGUAGES)[number];

export const QUESTION_DIFFICULTIES = ['easy', 'medium', 'hard', 'mixed'] as const;
export type QuestionDifficulty = (typeof QUESTION_DIFFICULTIES)[number];

export const QUESTION_CATEGORIES = [
  'subject_wise',
  'general_knowledge',
  'computer_technology',
  'sports',
  'religion_culture',
  'health_environment',
] as const;
export type QuestionCategory = (typeof QUESTION_CATEGORIES)[number];

export const QUESTION_VISIBILITIES = ['private', 'school_wide', 'event_specific'] as const;
export type QuestionVisibility = (typeof QUESTION_VISIBILITIES)[number];

export const QUESTION_APPROVAL_STATUSES = ['draft', 'pending', 'approved', 'rejected'] as const;
export type QuestionApprovalStatus = (typeof QUESTION_APPROVAL_STATUSES)[number];

@Schema({ _id: false })
export class QuestionOption {
  @Prop({ required: true, trim: true, maxlength: 500 })
  text: string;

  @Prop({ trim: true, maxlength: 500 })
  textNepali?: string;

  // Present only on option snapshots sourced from the independent public GK bank.
  @Prop({ type: Types.ObjectId, ref: 'GkKnowledgeRecord' })
  knowledgeRecordId?: Types.ObjectId;

  @Prop({ default: false })
  isCorrect: boolean;
}

@Schema({ _id: false })
export class QuestionRevision {
  @Prop({ required: true, min: 1 })
  version: number;

  @Prop({ required: true, trim: true, maxlength: 1000 })
  text: string;

  @Prop({ trim: true, maxlength: 1000 })
  textNepali?: string;

  @Prop({ type: String, required: true, enum: QUESTION_TYPES })
  type: QuestionType;

  @Prop({ type: [Object] })
  options?: QuestionOption[];

  @Prop({ required: true, trim: true })
  correctAnswer: string;

  @Prop({ trim: true, maxlength: 1000 })
  correctAnswerNepali?: string;

  @Prop({ trim: true, maxlength: 1000 })
  explanation?: string;

  @Prop({ trim: true, maxlength: 1000 })
  explanationNepali?: string;

  @Prop({ default: 1, min: 0.25 })
  marks: number;

  @Prop({ default: 0, min: 0 })
  negativeMarks: number;

  @Prop({ required: true, type: Types.ObjectId, ref: 'User' })
  editedBy: Types.ObjectId;

  @Prop({ required: true })
  editedAt: Date;

  @Prop({ trim: true, maxlength: 300 })
  note?: string;
}

@Schema({ timestamps: true, collection: 'quiz_questions' })
export class Question {
  @Prop({ required: true, type: Types.ObjectId, ref: 'School' })
  schoolId: Types.ObjectId;

  @Prop({ required: true, trim: true, maxlength: 1000 })
  text: string;

  @Prop({ trim: true, maxlength: 1000 })
  textNepali?: string;

  @Prop({ type: String, required: true, enum: QUESTION_TYPES })
  type: QuestionType;

  @Prop({ type: [Object] })
  options?: QuestionOption[];

  @Prop({ required: true, trim: true })
  correctAnswer: string;

  @Prop({ trim: true, maxlength: 1000 })
  correctAnswerNepali?: string;

  @Prop({ trim: true, maxlength: 1000 })
  explanation?: string;

  @Prop({ trim: true, maxlength: 1000 })
  explanationNepali?: string;

  @Prop({ type: String, enum: QUESTION_CATEGORIES, default: 'subject_wise' })
  category: QuestionCategory;

  @Prop({ required: true, trim: true })
  subject: string;

  @Prop({ required: true, trim: true })
  classLevel: string;

  // CDC curriculum mapping keeps chapter-level question selection precise.
  @Prop({ trim: true, maxlength: 80 })
  curriculumVersion?: string;

  @Prop({ trim: true, maxlength: 100 })
  curriculumUnitCode?: string;

  @Prop({ trim: true, maxlength: 160 })
  curriculumUnitTitle?: string;

  @Prop({ trim: true, maxlength: 160 })
  curriculumChapterTitle?: string;

  @Prop({ trim: true, maxlength: 120 })
  curriculumLessonCode?: string;

  @Prop({ trim: true, maxlength: 160 })
  curriculumLessonTitle?: string;

  @Prop({ trim: true, maxlength: 140 })
  curriculumTopicCode?: string;

  @Prop({ trim: true, maxlength: 200 })
  curriculumTopicTitle?: string;

  @Prop({ trim: true })
  topic?: string;

  @Prop({ type: [String], default: [] })
  compatibleRoundFormats: string[];

  @Prop({ type: String, required: true, enum: QUESTION_DIFFICULTIES })
  difficulty: QuestionDifficulty;

  @Prop({ type: String, enum: QUESTION_LANGUAGES, default: 'english' })
  language: QuestionLanguage;

  @Prop({ default: 1, min: 0.25 })
  marks: number;

  @Prop({ default: 0, min: 0 })
  negativeMarks: number;

  @Prop({ min: 5, max: 3600 })
  timeLimitSeconds?: number;

  @Prop({ trim: true, maxlength: 500 })
  mediaUrl?: string;

  @Prop({ type: String, enum: ['image', 'audio', 'video', 'document', 'animation'] })
  mediaType?: 'image' | 'audio' | 'video' | 'document' | 'animation';

  // Presentation is separate from the response/evaluation question type.
  @Prop({ type: String, enum: ['text', 'image', 'audio', 'video', 'symbol', 'diagram', 'map', 'document', 'animation', 'equation'], default: 'text' })
  presentationType?: string;

  @Prop({ type: String, enum: QUESTION_VISIBILITIES, default: 'school_wide' })
  visibility: QuestionVisibility;

  @Prop({ type: Types.ObjectId, ref: 'QuizEvent' })
  eventId?: Types.ObjectId;

  @Prop({ default: false })
  isApproved: boolean;

  @Prop({ type: String, enum: QUESTION_APPROVAL_STATUSES, default: 'pending' })
  approvalStatus: QuestionApprovalStatus;

  @Prop({ trim: true, maxlength: 300 })
  rejectionReason?: string;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  approvedBy?: Types.ObjectId;

  @Prop()
  approvedAt?: Date;

  @Prop({ default: 1, min: 1 })
  version: number;

  @Prop({ type: [Object], default: [] })
  revisions: QuestionRevision[];

  @Prop({ trim: true, maxlength: 80 })
  seedSource?: string;

  @Prop({ required: true, type: Types.ObjectId, ref: 'User' })
  createdBy: Types.ObjectId;
}

export const QuestionSchema = SchemaFactory.createForClass(Question);
skipSchoolTenant(QuestionSchema);
QuestionSchema.index({ schoolId: 1, subject: 1, classLevel: 1, difficulty: 1 });
QuestionSchema.index({ schoolId: 1, classLevel: 1, subject: 1, curriculumUnitTitle: 1, curriculumLessonTitle: 1 });
QuestionSchema.index({ schoolId: 1, category: 1, visibility: 1 });
QuestionSchema.index({ schoolId: 1, isApproved: 1, approvalStatus: 1 });
