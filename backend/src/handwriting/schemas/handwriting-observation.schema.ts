import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
export interface HandwritingCriteria {
  legibility?: number;
  letterFormation?: number;
  spacing?: number;
  alignment?: number;
  consistency?: number;
}
@Schema({ timestamps: true, collection: 'handwritingobservations' })
export class HandwritingObservation {
  @Prop({ type: Types.ObjectId, ref: 'Student', required: true }) studentId: Types.ObjectId;
  @Prop({ type: Number, required: true, min: 1, max: 5 }) score: number;
  @Prop({ type: Object }) criteria?: HandwritingCriteria;
  @Prop({ type: Date, required: true }) observedAt: Date;
  @Prop({ type: Types.ObjectId, ref: 'User', required: true }) observedBy: Types.ObjectId;
  @Prop({ type: [String], default: [] }) strengths: string[];
  @Prop({ type: [String], default: [] }) focusAreas: string[];
  @Prop({ trim: true, maxlength: 1200 }) remarks?: string;
  @Prop({ trim: true, maxlength: 1000 }) practiceSuggestion?: string;
}
export const HandwritingObservationSchema = SchemaFactory.createForClass(HandwritingObservation);
HandwritingObservationSchema.index({ studentId: 1, observedAt: -1 });