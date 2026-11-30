
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import type { HydratedDocument } from 'mongoose';

export type AcademicYearDocument = HydratedDocument<AcademicYear>;

export enum AcademicYearStatus {
  UPCOMING = 'upcoming',
  ACTIVE = 'active',
  COMPLETED = 'completed',
}

@Schema({
  timestamps: true,
  collection: 'academic_years',
})
export class AcademicYear {
  @Prop({
    type: String,
    required: true,
    trim: true,
    unique: true,
    maxlength: 50,
  })
  name: string;

  @Prop({
    type: Date,
    required: true,
  })
  startDate: Date;

  @Prop({
    type: Date,
    required: true,
  })
  endDate: Date;

  @Prop({
    type: String,
    enum: AcademicYearStatus,
    default: AcademicYearStatus.UPCOMING,
    required: true,
  })
  status: AcademicYearStatus;

  @Prop({
    type: Boolean,
    default: false,
  })
  isCurrent: boolean;
}

export const AcademicYearSchema =
  SchemaFactory.createForClass(AcademicYear);

AcademicYearSchema.index(
  { isCurrent: 1 },
  {
    unique: true,
    partialFilterExpression: { isCurrent: true },
  },
);

AcademicYearSchema.index({ startDate: -1 });
