import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import type { HydratedDocument } from 'mongoose';
import { AcademicSessionType } from './period.schema.js';

export type ScheduleBreakDocument = HydratedDocument<ScheduleBreak>;

@Schema({ timestamps: true, collection: 'schedule_breaks' })
export class ScheduleBreak {
  @Prop({ type: Types.ObjectId, ref: 'AcademicYear', required: true })
  academicYearId: Types.ObjectId;

  @Prop({
    type: String,
    enum: AcademicSessionType,
    default: AcademicSessionType.REGULAR,
    required: true,
  })
  sessionType: AcademicSessionType;

  @Prop({ required: true, trim: true, maxlength: 50 })
  name: string;

  @Prop({ required: true, match: /^(?:[01]\d|2[0-3]):[0-5]\d$/ })
  startTime: string;

  @Prop({ required: true, match: /^(?:[01]\d|2[0-3]):[0-5]\d$/ })
  endTime: string;
}

export const ScheduleBreakSchema = SchemaFactory.createForClass(ScheduleBreak);
ScheduleBreakSchema.index(
  { academicYearId: 1, sessionType: 1, name: 1 },
  { unique: true },
);
