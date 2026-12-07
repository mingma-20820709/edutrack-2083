import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import type { HydratedDocument } from 'mongoose';
import { AcademicSessionType } from './period.schema.js';

export type TimetableDocument = HydratedDocument<Timetable>;

export enum TimetableDay {
  SUNDAY = 'sunday',
  MONDAY = 'monday',
  TUESDAY = 'tuesday',
  WEDNESDAY = 'wednesday',
  THURSDAY = 'thursday',
  FRIDAY = 'friday',
  SATURDAY = 'saturday',
}

export enum TimetableStatus {
  DRAFT = 'draft',
  PUBLISHED = 'published',
}

@Schema({ _id: false })
export class TimetableEntry {
  @Prop({ type: String, enum: TimetableDay, required: true })
  dayOfWeek: TimetableDay;

  @Prop({ type: Types.ObjectId, ref: 'AcademicPeriod', required: true })
  periodId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Subject', required: true })
  subjectId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Teacher', required: true })
  teacherId: Types.ObjectId;
}

export const TimetableEntrySchema = SchemaFactory.createForClass(TimetableEntry);

@Schema({ timestamps: true, collection: 'timetables' })
export class Timetable {
  @Prop({ type: Types.ObjectId, ref: 'SchoolClass', required: true })
  classId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'AcademicYear', required: true })
  academicYearId: Types.ObjectId;

  @Prop({
    type: String,
    enum: AcademicSessionType,
    default: AcademicSessionType.REGULAR,
    required: true,
  })
  sessionType: AcademicSessionType;

  @Prop({
    type: String,
    enum: TimetableStatus,
    default: TimetableStatus.DRAFT,
    required: true,
  })
  status: TimetableStatus;

  @Prop({ type: Date })
  publishedAt?: Date;

  @Prop({ type: [TimetableEntrySchema], default: [] })
  entries: TimetableEntry[];
}

export const TimetableSchema = SchemaFactory.createForClass(Timetable);
TimetableSchema.index(
  { classId: 1, academicYearId: 1, sessionType: 1 },
  { unique: true },
);
