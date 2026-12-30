import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { skipSchoolTenant } from '../../schools/school-tenant.plugin.js';

export const GK_QUESTION_TYPES = ['mcq', 'multiple_choice', 'true_false', 'short_answer', 'image_based', 'audio_based'] as const;
export const GK_PRESENTATION_TYPES = ['text', 'image', 'audio', 'video', 'symbol', 'diagram', 'map', 'document', 'animation', 'equation'] as const;
export const GK_MEDIA_TYPES = ['image', 'audio', 'video', 'document', 'animation'] as const;
export type GkQuestionType = (typeof GK_QUESTION_TYPES)[number];
export const GK_DIFFICULTIES = ['easy', 'medium', 'hard'] as const;
export type GkDifficulty = (typeof GK_DIFFICULTIES)[number];
export const GK_LANGUAGES = ['english', 'nepali', 'bilingual'] as const;
export type GkLanguage = (typeof GK_LANGUAGES)[number];
export const GK_QUESTION_STATUSES = ['draft', 'pending', 'approved', 'rejected'] as const;
export type GkQuestionStatus = (typeof GK_QUESTION_STATUSES)[number];

@Schema({ _id: false })
export class GkQuestionOption {
  @Prop({ required: true, trim: true, maxlength: 500 })
  text: string;

  @Prop({ trim: true, maxlength: 500 })
  textNepali?: string;

  @Prop({ type: Types.ObjectId, ref: 'GkKnowledgeRecord' })
  knowledgeRecordId?: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'GkGeographicProfile' })
  geographicProfileId?: Types.ObjectId;

  @Prop({ default: false })
  isCorrect: boolean;
}

export const GkQuestionOptionSchema = SchemaFactory.createForClass(GkQuestionOption);

@Schema({ timestamps: true, collection: 'gk_questions' })
export class GkQuestion {
  // Global GK records have no schoolId. The optional field only permits legacy
  // school-owned records to remain readable during the migration period.
  @Prop({ type: Types.ObjectId, ref: 'School', required: false })
  schoolId?: Types.ObjectId;

  @Prop({ type: String, enum: ['global'], default: 'global', required: true })
  scope: 'global';

  @Prop({ required: true, trim: true, maxlength: 1500 })
  text: string;

  @Prop({ trim: true, maxlength: 1500 })
  textNepali?: string;

  @Prop({ type: String, required: true, enum: GK_QUESTION_TYPES })
  type: GkQuestionType;

  @Prop({ type: [GkQuestionOptionSchema], default: [] })
  options: GkQuestionOption[];

  // Canonical fact records used to author this question; retained for audit and provenance.
  @Prop({ type: [{ type: Types.ObjectId, ref: 'GkKnowledgeRecord' }], default: [] })
  knowledgeRecordIds: Types.ObjectId[];

  @Prop({ type: [{ type: Types.ObjectId, ref: 'GkGeographicProfile' }], default: [] })
  geographicProfileIds: Types.ObjectId[];

  @Prop({ required: true, trim: true, maxlength: 1000 })
  correctAnswer: string;

  @Prop({ trim: true, maxlength: 1000 })
  correctAnswerNepali?: string;

  @Prop({ trim: true, maxlength: 1500 })
  explanation?: string;

  @Prop({ trim: true, maxlength: 1500 })
  explanationNepali?: string;

  @Prop({ required: true, type: Types.ObjectId, ref: 'GkCategory' })
  categoryId: Types.ObjectId;

  // Canonical hierarchy: categoryId -> subcategoryId -> topicId.
  // subtopicId remains a legacy alias for topicId during migration.
  @Prop({ type: Types.ObjectId, ref: 'GkCategory' })
  subcategoryId?: Types.ObjectId;

  // Canonical leaf reference matching knowledge records' topicId.
  @Prop({ type: Types.ObjectId, ref: 'GkCategory' })
  topicId?: Types.ObjectId;

  // Legacy alias retained for existing clients and records during migration.
  @Prop({ type: Types.ObjectId, ref: 'GkCategory' })
  subtopicId?: Types.ObjectId;

  @Prop({ trim: true, maxlength: 160 })
  sourceName?: string;

  @Prop({ trim: true, maxlength: 1000 })
  sourceUrl?: string;

  @Prop({ type: Date })
  sourcePublishedAt?: Date;

  @Prop({ type: String, enum: ['unverified', 'verified', 'needs_review'], default: 'unverified' })
  verificationStatus: 'unverified' | 'verified' | 'needs_review';

  @Prop({ type: Date })
  verifiedAt?: Date;

  @Prop({ type: Date })
  validFrom?: Date;

  @Prop({ type: Date })
  validUntil?: Date;

  @Prop({ type: [String], default: [] })
  tags: string[];

  @Prop({ type: [String], default: [] })
  compatibleRoundFormats: string[];

  @Prop({ type: String, required: true, enum: GK_DIFFICULTIES, default: 'medium' })
  difficulty: GkDifficulty;

  @Prop({ type: String, enum: GK_LANGUAGES, default: 'english' })
  language: GkLanguage;

  @Prop({ trim: true, maxlength: 500 })
  mediaUrl?: string;

  // Presentation describes what the participant sees/hears; type remains the response/evaluation format.
  @Prop({ type: String, enum: ['TEXT', 'IMAGE'], default: 'TEXT' })
  questionFormat: 'TEXT' | 'IMAGE';

  @Prop({ type: String, enum: GK_PRESENTATION_TYPES, default: 'text' })
  presentationType: (typeof GK_PRESENTATION_TYPES)[number];

  @Prop({ type: String, enum: GK_MEDIA_TYPES })
  mediaType?: (typeof GK_MEDIA_TYPES)[number];

  @Prop({ type: String, enum: GK_QUESTION_STATUSES, default: 'pending' })
  status: GkQuestionStatus;

  @Prop({ trim: true, maxlength: 80 })
  seedSource?: string;

  // Deterministic key prevents the same comparison/template/entity combination being generated twice.
  @Prop({ type: Types.ObjectId, ref: 'GkComparisonSnapshot', index: true })
  comparisonSnapshotId?: Types.ObjectId;

  @Prop({ trim: true, maxlength: 240 })
  generationKey?: string;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  createdBy: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  reviewedBy?: Types.ObjectId;

  @Prop()
  reviewedAt?: Date;
}

export const GkQuestionSchema = SchemaFactory.createForClass(GkQuestion);
skipSchoolTenant(GkQuestionSchema);
GkQuestionSchema.index({ scope: 1, categoryId: 1, subcategoryId: 1, topicId: 1, difficulty: 1, status: 1 });
// Transitional index for legacy rows queried through subtopicId.
GkQuestionSchema.index({ scope: 1, categoryId: 1, subcategoryId: 1, subtopicId: 1, difficulty: 1, status: 1 });
GkQuestionSchema.index({ scope: 1, status: 1, createdAt: -1 });
GkQuestionSchema.index({ generationKey: 1 }, { unique: true, sparse: true });
GkQuestionSchema.index({ scope: 1, text: 'text', textNepali: 'text' });
