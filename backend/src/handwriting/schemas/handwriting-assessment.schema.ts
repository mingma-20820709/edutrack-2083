import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import type { HydratedDocument } from 'mongoose';

export type HandwritingAssessmentDocument = HydratedDocument<HandwritingAssessment>;

@Schema({ _id: false })
export class HandwritingCriteria {
  @Prop({ type: Number, min: 1, max: 5, required: true })
  letterFormation: number;

  @Prop({ type: Number, min: 1, max: 5, required: true })
  spacing: number;

  @Prop({ type: Number, min: 1, max: 5, required: true })
  alignment: number;

  @Prop({ type: Number, min: 1, max: 5, required: true })
  sizeConsistency: number;

  @Prop({ type: Number, min: 1, max: 5, required: true })
  neatness: number;
}

export const HandwritingCriteriaSchema = SchemaFactory.createForClass(HandwritingCriteria);

@Schema({ timestamps: true, collection: 'handwritingassessments' })
export class HandwritingAssessment {
  @Prop({ type: Types.ObjectId, ref: 'Student', required: true, index: true })
  studentId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'SchoolClass', required: true, index: true })
  classId: Types.ObjectId;

  @Prop({ type: HandwritingCriteriaSchema, required: true })
  criteria: HandwritingCriteria;

  @Prop({ type: Number, min: 1, max: 5, required: true })
  overallLevel: number;

  @Prop({ type: Date, required: true, index: true })
  assessedAt: Date;

  @Prop({ trim: true, maxlength: 2000 })
  remarks?: string;

  @Prop({ trim: true, maxlength: 1000 })
  improvementGoal?: string;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  assessedBy: Types.ObjectId;
}

export const HandwritingAssessmentSchema = SchemaFactory.createForClass(HandwritingAssessment);
HandwritingAssessmentSchema.index({ studentId: 1, classId: 1, assessedAt: -1 });
