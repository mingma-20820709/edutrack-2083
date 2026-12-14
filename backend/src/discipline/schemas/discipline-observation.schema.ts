import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { skipSchoolTenant } from '../../schools/school-tenant.plugin.js';
export enum DisciplineCategory { COOPERATION = 'cooperation', RESPECT = 'respect', RESPONSIBILITY = 'responsibility', PARTICIPATION = 'participation', FOLLOWING_INSTRUCTIONS = 'following_instructions', CONFLICT_RESOLUTION = 'conflict_resolution', CARE_OF_PROPERTY = 'care_of_property', OTHER = 'other' }
export enum ObservationTone { POSITIVE = 'positive', SUPPORT_NEEDED = 'support_needed', NEUTRAL = 'neutral' }
@Schema({ timestamps: true, collection: 'disciplineobservations' })
export class DisciplineObservation {
  @Prop({ type: Types.ObjectId, ref: 'Student', required: true }) studentId: Types.ObjectId;
  @Prop({ type: String, enum: DisciplineCategory, required: true }) category: DisciplineCategory;
  @Prop({ type: String, enum: ObservationTone, required: true }) tone: ObservationTone;
  @Prop({ type: Date, required: true }) observedAt: Date;
  @Prop({ type: Types.ObjectId, ref: 'User', required: true }) observedBy: Types.ObjectId;
  @Prop({ trim: true, required: true, maxlength: 1500 }) observation: string;
  @Prop({ trim: true, maxlength: 1000 }) followUp?: string;
  @Prop({ trim: true, maxlength: 100 }) context?: string;
}
export const DisciplineObservationSchema = SchemaFactory.createForClass(DisciplineObservation);
skipSchoolTenant(DisciplineObservationSchema);
DisciplineObservationSchema.index({ studentId: 1, observedAt: -1 });
