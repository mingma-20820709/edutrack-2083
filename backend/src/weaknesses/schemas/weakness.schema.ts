import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
export enum WeaknessSourceType { MANUAL='manual', CLASSWORK='classwork', HOMEWORK='homework', ASSESSMENT='assessment' }
export enum WeaknessSeverity { LOW='low', MEDIUM='medium', HIGH='high' }
export enum WeaknessStatus { OPEN='open', IN_PROGRESS='in_progress', IMPROVING='improving', RESOLVED='resolved' }
@Schema({ timestamps: true, collection: 'studentweaknesses' })
export class Weakness {
  @Prop({ type: Types.ObjectId, ref: 'Student', required: true }) studentId: Types.ObjectId;
  @Prop({ type: Types.ObjectId, ref: 'Subject', required: true }) subjectId: Types.ObjectId;
  @Prop({ type: Types.ObjectId, ref: 'Topic' }) topicId?: Types.ObjectId;
  @Prop({ type: Types.ObjectId, ref: 'Question' }) questionId?: Types.ObjectId;
  @Prop({ type: String, enum: WeaknessSourceType, required: true }) sourceType: WeaknessSourceType;
  @Prop({ type: Types.ObjectId }) sourceId?: Types.ObjectId;
  @Prop({ type: Number, min: 1 }) submissionAttempt?: number;
  @Prop({ trim: true, required: true, maxlength: 100 }) weaknessCode: string;
  @Prop({ trim: true, required: true, maxlength: 1200 }) description: string;
  @Prop({ type: String, enum: WeaknessSeverity, default: WeaknessSeverity.MEDIUM }) severity: WeaknessSeverity;
  @Prop({ type: String, enum: WeaknessStatus, default: WeaknessStatus.OPEN }) status: WeaknessStatus;
  @Prop({ type: Date, required: true }) observedAt: Date;
  @Prop({ type: Types.ObjectId, ref: 'User', required: true }) observedBy: Types.ObjectId;
  @Prop({ trim: true, maxlength: 1200 }) actionPlan?: string;
  @Prop({ trim: true, maxlength: 1200 }) notes?: string;
  @Prop({ type: [ { status: { type: String, enum: WeaknessStatus, required: true }, changedAt: { type: Date, required: true }, changedBy: { type: Types.ObjectId, ref: 'User', required: true }, note: { type: String, maxlength: 1000 } } ], default: [] }) statusHistory: Array<{ status: WeaknessStatus; changedAt: Date; changedBy: Types.ObjectId; note?: string }>;
  @Prop({ type: String, select: false }) sourceKey?: string;
}
export const WeaknessSchema = SchemaFactory.createForClass(Weakness);
WeaknessSchema.index({ studentId: 1, status: 1, observedAt: -1 });
WeaknessSchema.index({ studentId: 1, subjectId: 1, topicId: 1, weaknessCode: 1 });
WeaknessSchema.index({ sourceKey: 1 }, { unique: true, sparse: true });
