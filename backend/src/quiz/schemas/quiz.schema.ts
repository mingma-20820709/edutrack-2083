import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { skipSchoolTenant } from '../../schools/school-tenant.plugin.js';
import { EVENT_ANSWER_MODES, EVENT_QUESTION_CATEGORY_MODES, EVENT_QUESTION_FORMATS, EVENT_ROTATION_TYPES, EVENT_ROUND_FORMATS, EventTimetableSlot, EventTimetableSlotSchema, type EventAnswerMode, type EventQuestionCategoryMode, type EventQuestionFormat, type EventRotationType, type EventRoundFormat } from '../../events/schemas/event.schema.js';
import { QUESTION_TYPES, QuestionOption, type QuestionType } from './question.schema.js';

export const QUIZ_PROGRAMME_TYPES = [
  'subject_classroom',
  'class_house',
  'competition_event',
] as const;
export type QuizProgrammeType = (typeof QUIZ_PROGRAMME_TYPES)[number];

export const QUIZ_PURPOSES = ['subject', 'gk_growth'] as const;
export type QuizPurpose = (typeof QUIZ_PURPOSES)[number];

export const QUIZ_QUESTION_SOURCES = ['academic_bank', 'shared_academic', 'independent_gk'] as const;
export type QuizQuestionSource = (typeof QUIZ_QUESTION_SOURCES)[number];

export const QUIZ_PARTICIPATION_MODES = [
  'individual',
  'team',
  'house',
  'group',
] as const;
export type QuizParticipationMode = (typeof QUIZ_PARTICIPATION_MODES)[number];

export const QUIZ_STATUSES = [
  'draft',
  'scheduled',
  'live',
  'paused',
  'completed',
  'cancelled',
] as const;
export type QuizStatus = (typeof QUIZ_STATUSES)[number];

export const QUIZ_DELIVERY_MODES = ['self_paced', 'host_controlled'] as const;
export type QuizDeliveryMode = (typeof QUIZ_DELIVERY_MODES)[number];

@Schema({ _id: false })
export class QuizEventGroup {
  @Prop({ required: true, min: 1 })
  groupNumber: number;

  @Prop({ required: true, trim: true, maxlength: 80 })
  name: string;

  @Prop({ type: [Types.ObjectId], ref: 'Student', default: [] })
  studentIds: Types.ObjectId[];

  @Prop({ type: Types.ObjectId, ref: 'Student' })
  captainStudentId?: Types.ObjectId;
}
export const QuizEventGroupSchema = SchemaFactory.createForClass(QuizEventGroup);
skipSchoolTenant(QuizEventGroupSchema);

@Schema({ _id: false })
export class QuizEventHouse {
  @Prop({ required: true, type: Types.ObjectId, ref: 'House' })
  houseId: Types.ObjectId;

  @Prop({ required: true, trim: true, maxlength: 80 })
  name: string;

  @Prop({ type: [Types.ObjectId], ref: 'Student', default: [] })
  studentIds: Types.ObjectId[];

  @Prop({ type: Types.ObjectId, ref: 'Student' })
  captainStudentId?: Types.ObjectId;
}
export const QuizEventHouseSchema = SchemaFactory.createForClass(QuizEventHouse);
skipSchoolTenant(QuizEventHouseSchema);

@Schema({ _id: false })
export class QuizQuestionItem {
  @Prop({ required: true, type: Types.ObjectId })
  questionId: Types.ObjectId;

  @Prop({ type: String, enum: QUIZ_QUESTION_SOURCES, default: 'academic_bank' })
  source?: QuizQuestionSource;

  @Prop({ trim: true })
  textNepali?: string;

  @Prop({ required: true, min: 1 })
  order: number;

  @Prop({ required: true, min: 0.25, default: 1 })
  marks: number;

  @Prop({ min: 0, default: 0 })
  negativeMarks: number;

  @Prop({ min: 5, max: 3600 })
  timeLimitSeconds?: number;

  @Prop({ required: true, trim: true })
  text: string;

  @Prop({ type: String, required: true, enum: QUESTION_TYPES })
  type: QuestionType;

  @Prop({ type: [Object], default: [] })
  options?: QuestionOption[];

  @Prop({ required: true, trim: true })
  correctAnswer: string;

  @Prop({ trim: true })
  correctAnswerNepali?: string;

  @Prop({ trim: true })
  explanation?: string;

  @Prop({ trim: true })
  explanationNepali?: string;

  @Prop({ trim: true })
  mediaUrl?: string;

  @Prop({ type: String, enum: ['image', 'audio', 'video'] })
  mediaType?: 'image' | 'audio' | 'video';

  @Prop({ trim: true })
  subject?: string;

  @Prop({ trim: true })
  difficulty?: string;
}
export const QuizQuestionItemSchema = SchemaFactory.createForClass(QuizQuestionItem);
skipSchoolTenant(QuizQuestionItemSchema);

@Schema({ _id: false })
export class QuizLiveState {
  @Prop({ default: 0, min: 0 })
  currentQuestionIndex: number;

  @Prop()
  questionStartedAt?: Date;

  @Prop()
  questionEndsAt?: Date;

  @Prop({ default: false })
  revealedAnswer: boolean;

  @Prop({ default: 0, min: 0 })
  activeParticipantIndex: number;

  @Prop({ type: Number, enum: [-1, 1], default: 1 })
  rotationDirection: -1 | 1;
}
export const QuizLiveStateSchema = SchemaFactory.createForClass(QuizLiveState);
skipSchoolTenant(QuizLiveStateSchema);

@Schema({ timestamps: true, collection: 'quizzes' })
export class Quiz {
  @Prop({ required: true, trim: true, maxlength: 140 })
  title: string;

  @Prop({ trim: true, maxlength: 1000 })
  description?: string;

  @Prop({ type: String, required: true, enum: QUIZ_PROGRAMME_TYPES })
  programmeType: QuizProgrammeType;

  @Prop({ type: String, enum: QUIZ_PURPOSES, default: 'subject' })
  purpose: QuizPurpose;

  @Prop({ type: String, enum: QUIZ_QUESTION_SOURCES, default: 'academic_bank' })
  questionSource: QuizQuestionSource;

  @Prop({ type: String, required: true, enum: QUIZ_PARTICIPATION_MODES, default: 'individual' })
  participationMode: QuizParticipationMode;

  @Prop({ type: String, enum: EVENT_ROTATION_TYPES, default: 'unidirectional' })
  rotationType: EventRotationType;

  @Prop({ type: String, enum: EVENT_ROUND_FORMATS, default: 'standard_qa' })
  roundFormat: EventRoundFormat;

  @Prop({ type: String, enum: EVENT_QUESTION_FORMATS, default: 'mixed' })
  questionFormat: EventQuestionFormat;

  @Prop({ type: String, enum: EVENT_ANSWER_MODES, default: 'direct' })
  answerMode: EventAnswerMode;

  @Prop({ type: Number, min: 1, default: 10 })
  roundQuestionLimit: number;

  @Prop({ type: Number, min: 5, default: 30 })
  roundTimeLimitSeconds: number;

  @Prop({ type: String, enum: EVENT_QUESTION_CATEGORY_MODES, default: 'mixed' })
  questionCategoryMode: EventQuestionCategoryMode;

  @Prop({ type: [String], default: [] })
  questionCategories: string[];

  @Prop({ trim: true, maxlength: 80 })
  subject?: string;

  @Prop({ type: Types.ObjectId, ref: 'Subject' })
  subjectId?: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'AcademicYear' })
  academicYearId?: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'SchoolClass' })
  classId?: Types.ObjectId;

  @Prop({ trim: true, maxlength: 60 })
  className?: string;

  @Prop({ trim: true, maxlength: 20 })
  section?: string;

  @Prop({ type: EventTimetableSlotSchema })
  timetableSlot?: EventTimetableSlot;

  @Prop({ default: false })
  adminException: boolean;

  @Prop({ type: Types.ObjectId, ref: 'QuizEvent' })
  eventId?: Types.ObjectId;

  @Prop({ min: 0 })
  roundIndex?: number;

  @Prop({ trim: true, maxlength: 80 })
  roundName?: string;

  @Prop({ type: [Types.ObjectId], ref: 'House', default: [] })
  houseIds: Types.ObjectId[];

  @Prop({ type: [Types.ObjectId], ref: 'CompetitionGroup', default: [] })
  groupIds: Types.ObjectId[];

  // Event-generated groups are stored on the quiz; they do not require reusable CompetitionGroup records.
  @Prop({ type: [QuizEventGroupSchema], default: [] })
  eventGroups: QuizEventGroup[];

  // Permanent houses participate as quiz teams, with their event-selected student roster.
  @Prop({ type: [QuizEventHouseSchema], default: [] })
  eventHouses: QuizEventHouse[];

  // Students shortlisted for this competition before the teacher assigns them to houses or groups.
  @Prop({ type: [Types.ObjectId], ref: 'Student', default: [] })
  candidateStudentIds: Types.ObjectId[];

  @Prop({ type: [Types.ObjectId], ref: 'User', default: [] })
  organizerIds: Types.ObjectId[];

  @Prop({ min: 1, max: 300, default: 20 })
  durationMinutes: number;

  @Prop({ min: 5, max: 600, default: 30 })
  perQuestionSeconds: number;

  @Prop({ min: 0, default: 0 })
  totalMarks: number;

  @Prop({ min: 0, default: 0 })
  passingMarks: number;

  @Prop({ default: false })
  negativeMarkingEnabled: boolean;

  @Prop({ default: false })
  shuffleQuestions: boolean;

  @Prop({ default: false })
  shuffleOptions: boolean;

  @Prop({ default: true })
  showLeaderboardLive: boolean;

  @Prop({ type: String, enum: QUIZ_DELIVERY_MODES, default: 'self_paced' })
  liveDeliveryMode: QuizDeliveryMode;

  @Prop({ type: [QuizQuestionItemSchema], default: [] })
  questions: QuizQuestionItem[];

  @Prop({ type: String, enum: QUIZ_STATUSES, default: 'draft' })
  status: QuizStatus;

  @Prop({ default: false, index: true })
  isArchived: boolean;

  @Prop({ type: String, enum: ['draft', 'pending', 'approved', 'rejected'], default: 'approved' })
  approvalStatus: 'draft' | 'pending' | 'approved' | 'rejected';

  @Prop()
  scheduledAt?: Date;

  @Prop()
  startedAt?: Date;

  @Prop()
  endedAt?: Date;

  @Prop({ type: QuizLiveStateSchema, default: () => ({ currentQuestionIndex: 0, revealedAnswer: false, activeParticipantIndex: 0, rotationDirection: 1 }) })
  liveState: QuizLiveState;

  @Prop({ required: true, type: Types.ObjectId, ref: 'User' })
  createdBy: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  approvedBy?: Types.ObjectId;

  @Prop()
  approvedAt?: Date;
}

export const QuizSchema = SchemaFactory.createForClass(Quiz);

// Normalize legacy/incomplete quiz documents before Mongoose validates any save.
// This covers every save path, including old records loaded outside QuizzesService.
QuizSchema.pre('validate', function () {
  const quiz = this as unknown as Quiz;
  if (!quiz.title?.trim()) {
    quiz.title = quiz.subject?.trim() || quiz.className?.trim() || 'Untitled Quiz';
  }
  if (!quiz.participationMode) {
    quiz.participationMode = quiz.programmeType === 'class_house' ? 'house' : 'individual';
  }
});
QuizSchema.index({ programmeType: 1, status: 1, scheduledAt: 1 });
QuizSchema.index({ classId: 1, status: 1 });
QuizSchema.index({ eventId: 1 });
