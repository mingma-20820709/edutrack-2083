import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import type { HydratedDocument } from 'mongoose';
import { AcademicSessionType } from './period.schema.js';

export type ClassPeriodSettingDocument = HydratedDocument<ClassPeriodSetting>;

@Schema({ timestamps: true, collection: 'class_period_settings' })
export class ClassPeriodSetting {
  @Prop({ type: Types.ObjectId, ref: 'AcademicYear', required: true })
  academicYearId: Types.ObjectId;

  @Prop({
    type: String,
    enum: AcademicSessionType,
    default: AcademicSessionType.REGULAR,
    required: true,
  })
  sessionType: AcademicSessionType;

  @Prop({ required: true, trim: true })
  className: string;

  @Prop({ required: true, min: 5, max: 7 })
  periodCount: number;
}

export const ClassPeriodSettingSchema = SchemaFactory.createForClass(ClassPeriodSetting);
ClassPeriodSettingSchema.index(
  { academicYearId: 1, sessionType: 1, className: 1 },
  { unique: true },
);
