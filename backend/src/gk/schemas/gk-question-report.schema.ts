import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { skipSchoolTenant } from '../../schools/school-tenant.plugin.js';

export const GK_REPORT_REASONS = ['incorrect_fact', 'incorrect_answer', 'translation_issue', 'outdated_information', 'source_issue', 'media_issue', 'other'] as const;
export const GK_REPORT_STATUSES = ['open', 'under_review', 'resolved', 'rejected', 'duplicate'] as const;

@Schema({ timestamps: true, collection: 'gk_question_reports' })
export class GkQuestionReport {
  @Prop({ type: Types.ObjectId, ref: 'GkQuestion', required: true })
  questionId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'School', required: true })
  schoolId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  reporterId: Types.ObjectId;

  @Prop({ type: String, required: true })
  reporterRole: string;

  @Prop({ type: String, enum: GK_REPORT_REASONS, required: true })
  reason: (typeof GK_REPORT_REASONS)[number];

  @Prop({ type: String, required: true, trim: true, maxlength: 2000 })
  details: string;

  @Prop({ type: String, enum: GK_REPORT_STATUSES, default: 'open', index: true })
  status: (typeof GK_REPORT_STATUSES)[number];

  @Prop({ type: String, trim: true, maxlength: 2000 })
  reviewNotes?: string;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  reviewedBy?: Types.ObjectId;

  @Prop({ type: Date })
  reviewedAt?: Date;
}

export const GkQuestionReportSchema = SchemaFactory.createForClass(GkQuestionReport);
skipSchoolTenant(GkQuestionReportSchema);
GkQuestionReportSchema.index({ status: 1, createdAt: -1 });
GkQuestionReportSchema.index({ questionId: 1, schoolId: 1, reporterId: 1, status: 1 });
