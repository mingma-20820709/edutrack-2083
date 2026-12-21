import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';

/**
 * Cross-activity event envelope. Activity modules own their detailed records;
 * this document stores only shared scheduling, ownership and discovery data.
 */
export const EVENT_ACTIVITY_TYPES = [
  'quiz', 'running', 'athletics', 'volleyball', 'football', 'basketball',
  'cultural', 'science_fair', 'debate', 'other',
] as const;
export type EventActivityType = (typeof EVENT_ACTIVITY_TYPES)[number];

export const EVENT_RECORD_STATUSES = [
  'draft', 'scheduled', 'ongoing', 'completed', 'cancelled',
] as const;
export type EventRecordStatus = (typeof EVENT_RECORD_STATUSES)[number];

@Schema({ timestamps: true, collection: 'events' })
export class SchoolEvent {
  @Prop({ required: true, trim: true, maxlength: 160 })
  title: string;

  @Prop({ trim: true, maxlength: 2000 })
  description?: string;

  @Prop({ required: true, type: Types.ObjectId, ref: 'School', index: true })
  schoolId: Types.ObjectId;

  @Prop({ required: true, type: String, enum: EVENT_ACTIVITY_TYPES, index: true })
  activityType: EventActivityType;

  @Prop({ required: true, type: String, trim: true, maxlength: 80 })
  moduleKey: string;

  @Prop({ type: Types.ObjectId })
  moduleRecordId?: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'AcademicYear', index: true })
  academicYearId?: Types.ObjectId;

  @Prop({ trim: true, maxlength: 180 })
  venue?: string;

  @Prop({ required: true, type: Date, index: true })
  startsAt: Date;

  @Prop({ type: Date })
  endsAt?: Date;

  @Prop({ required: true, type: String, enum: EVENT_RECORD_STATUSES, default: 'scheduled', index: true })
  status: EventRecordStatus;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  createdBy: Types.ObjectId;

  @Prop({ type: [Types.ObjectId], ref: 'User', default: [] })
  organizerIds: Types.ObjectId[];

  @Prop({ type: [String], default: [] })
  tags: string[];
}

export const SchoolEventSchema = SchemaFactory.createForClass(SchoolEvent);
SchoolEventSchema.index({ schoolId: 1, activityType: 1, status: 1, startsAt: 1 });
SchoolEventSchema.index({ schoolId: 1, academicYearId: 1, startsAt: 1 });
SchoolEventSchema.index({ moduleKey: 1, moduleRecordId: 1 });
