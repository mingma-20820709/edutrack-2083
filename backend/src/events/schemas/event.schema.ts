import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { skipSchoolTenant } from '../../schools/school-tenant.plugin.js';

@Schema({ _id: false })
export class EventRound {
  @Prop({ required: true, trim: true, maxlength: 80 })
  name: string;

  @Prop({ default: 'scheduled', enum: ['scheduled', 'live', 'completed'] })
  status: string;

  @Prop()
  scheduledAt?: Date;

  @Prop({ type: Types.ObjectId, ref: 'Quiz' })
  quizId?: Types.ObjectId;
}
export const EventRoundSchema = SchemaFactory.createForClass(EventRound);
skipSchoolTenant(EventRoundSchema);

@Schema({ _id: false })
export class EventParticipant {
  @Prop({ required: true, trim: true, maxlength: 120 })
  name: string;

  @Prop({ type: Types.ObjectId, ref: 'Student' })
  studentId?: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  recommendedBy?: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'House' })
  houseId?: Types.ObjectId;

  @Prop({ required: true, enum: ['student', 'house', 'group', 'teacher', 'school'] })
  type: string;

  @Prop({ default: 0, min: 0 })
  score: number;

  @Prop({ default: 'registered', enum: ['registered', 'selected', 'withdrawn'] })
  status: string;

  @Prop({ min: 1 })
  groupNumber?: number;

  @Prop({ default: false })
  isCaptain: boolean;

  @Prop({ type: Object })
  timetableSlot?: EventTimetableSlot;
}
export const EventParticipantSchema = SchemaFactory.createForClass(EventParticipant);
skipSchoolTenant(EventParticipantSchema);

@Schema({ _id: false })
export class EventTimetableSlot {
  @Prop({ required: true }) classId: string;
  @Prop({ required: true }) className: string;
  @Prop({ required: true }) section: string;
  @Prop({ required: true }) academicYearId: string;
  @Prop({ required: true }) sessionType: string;
  @Prop({ required: true }) subjectId: string;
  @Prop({ required: true }) subjectName: string;
  @Prop({ required: true }) periodId: string;
  @Prop({ required: true }) periodNumber: number;
  @Prop({ required: true }) dayOfWeek: string;
  @Prop({ required: true }) startTime: string;
  @Prop({ required: true }) endTime: string;
}
export const EventTimetableSlotSchema = SchemaFactory.createForClass(EventTimetableSlot);
skipSchoolTenant(EventTimetableSlotSchema);

@Schema({ timestamps: true, collection: 'quiz_events' })
export class QuizEvent {
  @Prop({ required: true, trim: true, maxlength: 120 })
  name: string;

  @Prop({ trim: true, maxlength: 1000 })
  description?: string;

  @Prop({ required: true, enum: ['classroom', 'house', 'group', 'teacher', 'school', 'inter_school'] })
  type: string;

  @Prop({ required: true, trim: true, maxlength: 80 })
  subject: string;

  @Prop({ required: true, trim: true, maxlength: 40 })
  classRange: string;

  @Prop({ trim: true, maxlength: 80 })
  competitionCategory?: string;

  @Prop({ type: Types.ObjectId, ref: 'AcademicYear' })
  academicYearId?: Types.ObjectId;

  @Prop({ type: EventTimetableSlotSchema })
  timetableSlot?: EventTimetableSlot;

  @Prop({ required: true, enum: ['easy', 'medium', 'hard', 'mixed'] })
  difficulty: string;

  @Prop({ required: true, min: 1, max: 200 })
  questionCount: number;

  @Prop({ required: true, enum: ['draft', 'upcoming', 'live', 'completed', 'cancelled'], default: 'upcoming' })
  status: string;

  @Prop({ required: true })
  scheduledAt: Date;

  @Prop({ default: 0, min: 0 })
  capacity: number;

  @Prop({ required: true, min: 1, max: 50, default: 4 })
  groupCount: number;

  @Prop({ required: true, min: 1, max: 30, default: 4 })
  membersPerGroup: number;

  @Prop({ type: String, enum: ['select_existing', 'create_new', 'configure_later'], default: 'configure_later' })
  groupSetupMode: 'select_existing' | 'create_new' | 'configure_later';

  @Prop({ type: [Types.ObjectId], ref: 'CompetitionGroup', default: [] })
  groupIds: Types.ObjectId[];

  @Prop({ type: [Types.ObjectId], ref: 'House', default: [] })
  houseIds: Types.ObjectId[];

  @Prop({ default: true })
  applicationsOpen: boolean;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  createdBy?: Types.ObjectId;

  @Prop({ type: [Types.ObjectId], ref: 'User', default: [] })
  organizerIds: Types.ObjectId[];

  @Prop({ type: [EventRoundSchema], default: [] })
  rounds: EventRound[];

  @Prop({ type: [EventParticipantSchema], default: [] })
  participants: EventParticipant[];
}

export const QuizEventSchema = SchemaFactory.createForClass(QuizEvent);
QuizEventSchema.index({ scheduledAt: 1, status: 1 });
