import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import type { HydratedDocument } from 'mongoose';

export type AcademicPeriodDocument = HydratedDocument<AcademicPeriod>;

export enum AcademicSessionType {
  MORNING_COACHING = 'morning_coaching',
  REGULAR = 'regular',
  EVENING_COACHING = 'evening_coaching',
}

@Schema({ timestamps: true, collection: 'academic_periods' })
export class AcademicPeriod {
  @Prop({ type: Types.ObjectId, ref: 'AcademicYear', required: true })
  academicYearId: Types.ObjectId;

  @Prop({
    type: String,
    enum: AcademicSessionType,
    default: AcademicSessionType.REGULAR,
    required: true,
  })
  sessionType: AcademicSessionType;

  @Prop({ required: true, min: 1, max: 20 })
  periodNumber: number;

  @Prop({ required: true, match: /^(?:[01]\d|2[0-3]):[0-5]\d$/ })
  startTime: string;

  @Prop({ required: true, match: /^(?:[01]\d|2[0-3]):[0-5]\d$/ })
  endTime: string;

  @Prop({ default: true })
  isActive: boolean;
}

export const AcademicPeriodSchema = SchemaFactory.createForClass(AcademicPeriod);
AcademicPeriodSchema.index(
  { academicYearId: 1, sessionType: 1, periodNumber: 1 },
  { unique: true },
);
