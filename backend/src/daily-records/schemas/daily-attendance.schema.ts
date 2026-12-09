import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import type { HydratedDocument } from 'mongoose';
import { skipSchoolTenant } from '../../schools/school-tenant.plugin.js';

export enum AttendanceStatus {
  PRESENT = 'present',
  ABSENT = 'absent',
  LATE = 'late',
  LEAVE = 'leave',
}

@Schema({ _id: false })
export class DailyAttendanceEntry {
  @Prop({ type: Types.ObjectId, ref: 'Student', required: true })
  studentId: Types.ObjectId;

  @Prop({ type: String, enum: AttendanceStatus, required: true })
  status: AttendanceStatus;

  @Prop({ trim: true, maxlength: 300 })
  remarks?: string;
}

export const DailyAttendanceEntrySchema =
  SchemaFactory.createForClass(DailyAttendanceEntry);
skipSchoolTenant(DailyAttendanceEntrySchema);

@Schema({ timestamps: true, collection: 'dailyattendances' })
export class DailyAttendance {
  @Prop({ type: Types.ObjectId, ref: 'SchoolClass', required: true })
  classId: Types.ObjectId;

  @Prop({ required: true, match: /^\d{4}-\d{2}-\d{2}$/ })
  dateKey: string;

  @Prop({ type: [DailyAttendanceEntrySchema], default: [] })
  entries: DailyAttendanceEntry[];

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  markedBy: Types.ObjectId;

  createdAt?: Date;

  updatedAt?: Date;
}

export type DailyAttendanceDocument = HydratedDocument<DailyAttendance>;

export const DailyAttendanceSchema =
  SchemaFactory.createForClass(DailyAttendance);

DailyAttendanceSchema.index({ classId: 1, dateKey: 1 }, { unique: true });
