import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { skipSchoolTenant } from '../../schools/school-tenant.plugin.js';
import { GK_ENTITY_TYPES } from './gk-entity.schema.js';
import { GK_DIFFICULTIES, GK_QUESTION_TYPES } from './gk-question.schema.js';

@Schema({ _id: false })
export class GkQuestionPattern {
  @Prop({ required: true, trim: true, maxlength: 1500 })
  english: string;

  @Prop({ trim: true, maxlength: 1500 })
  nepali?: string;
}
export const GkQuestionPatternSchema = SchemaFactory.createForClass(GkQuestionPattern);

@Schema({ timestamps: true, collection: 'gk_question_templates' })
export class GkQuestionTemplate {
  @Prop({ required: true, trim: true, uppercase: true, maxlength: 100, unique: true })
  templateCode: string;

  @Prop({ required: true, trim: true, maxlength: 200 })
  name: string;

  @Prop({ type: [String], enum: ['NEPAL', 'WORLD', 'IQ'], required: true })
  knowledgeScopes: Array<'NEPAL' | 'WORLD' | 'IQ'>;

  @Prop({ type: [String], enum: GK_ENTITY_TYPES, default: [] })
  applicableEntityTypes: (typeof GK_ENTITY_TYPES[number])[];

  @Prop({ type: Types.ObjectId, ref: 'GkComparisonDefinition' })
  comparisonDefinitionId?: Types.ObjectId;

  @Prop({ type: String, enum: GK_QUESTION_TYPES, required: true })
  questionType: (typeof GK_QUESTION_TYPES)[number];

  @Prop({ type: GkQuestionPatternSchema, required: true })
  questionPattern: GkQuestionPattern;

  @Prop({ required: true, trim: true, uppercase: true, maxlength: 100 })
  answerPredicate: string;

  @Prop({ type: [String], enum: GK_DIFFICULTIES, default: ['easy', 'medium'] })
  allowedDifficulties: (typeof GK_DIFFICULTIES[number])[];

  @Prop({ type: String, enum: ['SAME_ENTITY_TYPE', 'SAME_METRIC', 'VERIFIED_KNOWLEDGE_POOL', 'NONE'], default: 'SAME_ENTITY_TYPE' })
  distractorStrategy: 'SAME_ENTITY_TYPE' | 'SAME_METRIC' | 'VERIFIED_KNOWLEDGE_POOL' | 'NONE';

  @Prop({ type: Number, min: 0, max: 6, default: 3 })
  minimumDistractors: number;

  @Prop({ default: true })
  requireVerifiedSources: boolean;

  @Prop({ default: true })
  requiresReview: boolean;

  @Prop({ default: true })
  isActive: boolean;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  createdBy?: Types.ObjectId;
}
export const GkQuestionTemplateSchema = SchemaFactory.createForClass(GkQuestionTemplate);
skipSchoolTenant(GkQuestionTemplateSchema);
GkQuestionTemplateSchema.index({ isActive: 1, knowledgeScopes: 1, questionType: 1 });
