
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import type { HydratedDocument } from 'mongoose';

export type EnrollmentDocument = HydratedDocument<Enrollment>;

export enum EnrollmentStatus {
  ACTIVE = 'active',
  COMPLETED = 'completed',
  TRANSFERRED = 'transferred',
  WITHDRAWN = 'withdrawn',
}

@Schema({ timestamps: true, collection: 'enrollments' })
export class Enrollment {
  @Prop({
    type: Types.ObjectId,
    ref: 'Student',
    required: true,
  })
  studentId: Types.ObjectId;

  @Prop({
    type: Types.ObjectId,
    ref: 'SchoolClass',
    required: true,
  })
  classId: Types.ObjectId;

  @Prop({
    type: Types.ObjectId,
    ref: 'AcademicYear',
    required: true,
  })
  academicYearId: Types.ObjectId;

  @Prop({
    type: String,
    enum: EnrollmentStatus,
    default: EnrollmentStatus.ACTIVE,
  })
  status: EnrollmentStatus;

  @Prop({ required: true })
  enrollmentDate: Date;

  @Prop()
  completionDate?: Date;

  @Prop({ trim: true })
  remarks?: string;
}

export const EnrollmentSchema =
  SchemaFactory.createForClass(Enrollment);

// A student should have only one enrollment per academic year.
EnrollmentSchema.index(
  { studentId: 1, academicYearId: 1 },
  { unique: true },
);

EnrollmentSchema.index({ classId: 1, academicYearId: 1 });
