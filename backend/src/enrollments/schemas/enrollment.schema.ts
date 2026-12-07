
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

export enum EnrollmentType {
  NEW = 'new',
  CONTINUING = 'continuing',
  TRANSFER = 'transfer',
  PROMOTION = 'promotion',
  REPETITION = 'repetition',
  DOWNGRADE = 'downgrade',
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

  @Prop({ type: Types.ObjectId, ref: 'SchoolClass' })
  previousClassId?: Types.ObjectId;

  @Prop({ type: Number, min: 1 })
  rollNumber?: number;

  @Prop({ type: String, enum: EnrollmentType, default: EnrollmentType.NEW })
  enrollmentType: EnrollmentType;

  @Prop({ type: String, trim: true })
  outcome?: string;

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

  @Prop({
    type: [{
      status: { type: String, enum: EnrollmentStatus, required: true },
      changedAt: { type: Date, required: true },
      remarks: { type: String, trim: true },
      changedBy: { type: Types.ObjectId, ref: 'User', required: true },
    }],
    default: [],
  })
  statusHistory: Array<{
    status: EnrollmentStatus;
    changedAt: Date;
    remarks?: string;
    changedBy: Types.ObjectId;
  }>;
}

export const EnrollmentSchema =
  SchemaFactory.createForClass(Enrollment);

// A student should have only one enrollment per academic year.
EnrollmentSchema.index(
  { studentId: 1, academicYearId: 1 },
  { unique: true },
);

EnrollmentSchema.index({ classId: 1, academicYearId: 1 });
EnrollmentSchema.index({ studentId: 1, enrollmentDate: -1 });
