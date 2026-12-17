import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import type { HydratedDocument } from 'mongoose';

export enum DisciplineFollowUpStatus {
  RECORDED = 'recorded',
  FOLLOW_UP_REQUIRED = 'follow_up_required',
  RESOLVED = 'resolved',
}

@Schema({ timestamps: true, collection: 'disciplineobservations' })
export class DisciplineObservation {
  @Prop({ type: Types.ObjectId, ref: 'Student', required: true, index: true })
  studentId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'SchoolClass', required: true, index: true })
  classId: Types.ObjectId;

  @Prop({ required: true, trim: true, maxlength: 80 })
  category: string;

  @Prop({ required: true, trim: true, maxlength: 1500 })
  observation: string;

  @Prop({ type: Boolean, default: false })
  positive: boolean;

  @Prop({ type: Date, required: true, index: true })
  observedAt: Date;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  recordedBy: Types.ObjectId;

  @Prop({ type: String, enum: DisciplineFollowUpStatus, default: DisciplineFollowUpStatus.RECORDED })
  followUpStatus: DisciplineFollowUpStatus;

  @Prop({ trim: true, maxlength: 1500 })
  followUpNote?: string;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  reviewedBy?: Types.ObjectId;

  @Prop({ type: Date })
  reviewedAt?: Date;
}
export type DisciplineObservationDocument = HydratedDocument<DisciplineObservation>;
export const DisciplineObservationSchema = SchemaFactory.createForClass(DisciplineObservation);
DisciplineObservationSchema.index({ studentId: 1, classId: 1, observedAt: -1 });
DisciplineObservationSchema.index({ classId: 1, followUpStatus: 1, observedAt: -1 });
