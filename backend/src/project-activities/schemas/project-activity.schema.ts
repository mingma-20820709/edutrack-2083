import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import type { HydratedDocument } from 'mongoose';
import { AcademicSessionType } from '../../academic-management/schemas/period.schema.js';
import { TimetableDay } from '../../academic-management/schemas/timetable.schema.js';

export type ProjectActivityDocument = HydratedDocument<ProjectActivity>;
export enum ProjectActivityStatus { DRAFT = 'draft', PUBLISHED = 'published', CLOSED = 'closed', ARCHIVED = 'archived' }

@Schema({ timestamps: true, collection: 'project_activities' })
export class ProjectActivity {
  @Prop({ type: String, enum: ['practical', 'project'], default: 'project', index: true }) activityType: 'practical' | 'project';
  @Prop({ required: true, trim: true, maxlength: 180 }) title: string;
  @Prop({ required: true, trim: true, maxlength: 10000 }) instructions: string;
  @Prop({ type: Types.ObjectId, ref: 'SchoolClass', required: true, index: true }) classId: Types.ObjectId;
  @Prop({ type: Types.ObjectId, ref: 'Subject', required: true, index: true }) subjectId: Types.ObjectId;
  @Prop({ type: Types.ObjectId, ref: 'Topic' }) topicId?: Types.ObjectId;
  @Prop({ type: Types.ObjectId, ref: 'AcademicYear', required: true, index: true }) academicYearId: Types.ObjectId;
  @Prop({ type: Types.ObjectId, ref: 'AcademicPeriod', required: true }) periodId: Types.ObjectId;
  @Prop({ type: String, enum: AcademicSessionType, required: true }) sessionType: AcademicSessionType;
  @Prop({ type: String, enum: TimetableDay, required: true }) dayOfWeek: TimetableDay;
  @Prop({ type: [Types.ObjectId], ref: 'Student', required: true, default: [] }) studentIds: Types.ObjectId[];
  @Prop({ type: [{ label: { type: String, trim: true, maxlength: 120 }, url: { type: String, trim: true, maxlength: 1000 } }], default: [] })
  resources: Array<{ label: string; url: string }>;
  @Prop({ type: Date, required: true }) assignedAt: Date;
  @Prop({ type: Date, required: true }) dueAt: Date;
  @Prop({ type: String, enum: ProjectActivityStatus, default: ProjectActivityStatus.DRAFT, index: true }) status: ProjectActivityStatus;
  @Prop({ type: Types.ObjectId, ref: 'User', required: true }) createdBy: Types.ObjectId;
  @Prop({ type: Types.ObjectId, ref: 'User' }) publishedBy?: Types.ObjectId;
  @Prop({ type: Date }) publishedAt?: Date;
  @Prop({ type: Date }) closedAt?: Date;
}
export const ProjectActivitySchema = SchemaFactory.createForClass(ProjectActivity);
ProjectActivitySchema.index({ classId: 1, academicYearId: 1, assignedAt: -1 });
ProjectActivitySchema.index({ studentIds: 1, status: 1, dueAt: 1 });