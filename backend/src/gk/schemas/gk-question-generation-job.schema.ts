import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { skipSchoolTenant } from '../../schools/school-tenant.plugin.js';
import { GK_DIFFICULTIES } from './gk-question.schema.js';

@Schema({ _id: false })
export class GkDifficultyDistribution {
  @Prop({ type: Number, min: 0, default: 0 }) easy: number;
  @Prop({ type: Number, min: 0, default: 0 }) medium: number;
  @Prop({ type: Number, min: 0, default: 0 }) hard: number;
}
export const GkDifficultyDistributionSchema = SchemaFactory.createForClass(GkDifficultyDistribution);

@Schema({ timestamps: true, collection: 'gk_question_generation_jobs' })
export class GkQuestionGenerationJob {
  @Prop({ required: true, trim: true, uppercase: true, maxlength: 100, unique: true })
  jobCode: string;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  initiatedBy: Types.ObjectId;

  @Prop({ type: String, required: true, enum: ['NEPAL', 'WORLD', 'IQ'] })
  knowledgeScope: 'NEPAL' | 'WORLD' | 'IQ';

  @Prop({ type: [{ type: Types.ObjectId, ref: 'GkCategory' }], default: [] })
  categoryIds: Types.ObjectId[];

  @Prop({ type: [{ type: Types.ObjectId, ref: 'GkCategory' }], default: [] })
  topicIds: Types.ObjectId[];

  @Prop({ type: [String], default: [] })
  comparisonCodes: string[];

  @Prop({ type: [String], default: [] })
  questionTypes: string[];

  @Prop({ type: [String], enum: GK_DIFFICULTIES, default: [] })
  difficulties: (typeof GK_DIFFICULTIES[number])[];

  @Prop({ type: GkDifficultyDistributionSchema })
  difficultyDistribution?: GkDifficultyDistribution;

  @Prop({ type: Number, required: true, min: 1, max: 500 })
  requestedCount: number;

  @Prop({ type: Number, default: 0, min: 0 })
  generatedCount: number;

  @Prop({ type: Number, default: 0, min: 0 })
  rejectedCount: number;

  @Prop({ type: String, enum: ['queued', 'running', 'completed', 'completed_with_warnings', 'failed'], default: 'queued', index: true })
  status: 'queued' | 'running' | 'completed' | 'completed_with_warnings' | 'failed';

  @Prop({ type: [{ type: Types.ObjectId, ref: 'GkQuestion' }], default: [] })
  resultQuestionIds: Types.ObjectId[];

  @Prop({ type: [String], default: [] })
  warnings: string[];

  @Prop({ type: Date })
  completedAt?: Date;
}
export const GkQuestionGenerationJobSchema = SchemaFactory.createForClass(GkQuestionGenerationJob);
skipSchoolTenant(GkQuestionGenerationJobSchema);
GkQuestionGenerationJobSchema.index({ initiatedBy: 1, createdAt: -1 });
GkQuestionGenerationJobSchema.index({ status: 1, createdAt: -1 });
