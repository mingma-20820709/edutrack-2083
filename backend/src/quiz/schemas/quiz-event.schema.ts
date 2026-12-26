import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { skipSchoolTenant } from '../../schools/school-tenant.plugin.js';

export const EVENT_SCOPES = ['period', 'subject', 'class', 'level', 'category', 'school'] as const;
export type EventScope = (typeof EVENT_SCOPES)[number];

export const EVENT_ROTATION_TYPES = ['unidirectional', 'bidirectional'] as const;
export type EventRotationType = (typeof EVENT_ROTATION_TYPES)[number];

export const EVENT_QUESTION_CATEGORY_MODES = ['category_based', 'mixed'] as const;
export type EventQuestionCategoryMode = (typeof EVENT_QUESTION_CATEGORY_MODES)[number];

export const EVENT_PARTICIPATION_MODES = ['individual', 'group', 'house'] as const;
export const EVENT_SELECTION_METHODS = ['overall_rank', 'section_quota', 'within_house'] as const;
export type EventSelectionMethod = (typeof EVENT_SELECTION_METHODS)[number];
export type EventParticipationMode = (typeof EVENT_PARTICIPATION_MODES)[number];

// These are reusable round mechanics. Tournament stages (preliminary, semifinal,
// final, league, knockout) remain event/round ordering decisions, not answer formats.
export const EVENT_ROUND_FORMATS = [
  'standard_qa', 'direct_answer', 'mcq', 'written', 'true_false', 'fill_blank', 'one_word',
  'matching', 'multiple_select', 'odd_one_out', 'complete_statement', 'question_chain',
  'buzzer', 'early_buzzer', 'rapid_fire', 'fastest_finger', 'lightning',
  'knockout_buzzer', 'head_to_head', 'sudden_death', 'continuous_buzzer',
  'pass', 'bounce_back', 'steal', 'team_discussion', 'captain_only',
  'individual_representative', 'relay', 'challenge_answer', 'team_consensus',
  'picture', 'map', 'audio', 'video', 'logo', 'silhouette', 'zoom_in',
  'picture_connect', 'quote_completion', 'video_observation', 'what_happens_next',
  'spot_difference', 'emoji_symbol', 'connect', 'mystery_person', 'mystery_place',
  'who_am_i', 'riddle', 'pattern', 'number_puzzle', 'logical_reasoning',
  'sequence', 'code_breaking', 'anagram', 'word_association', 'missing_link',
  'category_choice', 'subject_specialist', 'general_knowledge', 'current_affairs',
  'geography', 'history', 'science', 'mathematics', 'technology', 'sports',
  'literature_language', 'culture_heritage', 'local_knowledge',
  'wager', 'double_or_nothing', 'jackpot', 'mystery_points', 'auction',
  'power_up', 'lifeline', 'risk_reward', 'closest_answer', 'ranking',
  'confidence', 'audience_poll', 'ask_audience', 'audience_challenge',
  'team_vs_audience', 'live_online', 'qr_code', 'multiplayer',
  'jeopardy_style', 'survey_top_answers', 'millionaire_ladder',
  'treasure_hunt', 'escape_room', 'question_grid', 'progressive_clue',
  'reverse_quiz', 'peer_question', 'practical_experiment', 'debate_defend',
  'memory',
] as const;
export type EventRoundFormat = (typeof EVENT_ROUND_FORMATS)[number];

export const EVENT_QUESTION_FORMATS = [
  'mixed', 'mcq', 'single_choice', 'true_false', 'fill_blank', 'short_answer', 'written',
  'matching', 'multiple_select', 'numerical', 'image', 'audio', 'video', 'puzzle',
] as const;
export type EventQuestionFormat = (typeof EVENT_QUESTION_FORMATS)[number];

export const EVENT_ANSWER_MODES = [
  'direct', 'direct_answer', 'mcq_selection', 'oral_direct', 'written', 'buzzer', 'early_buzzer', 'written_submission', 'simultaneous',
  'rapid_fire', 'relay', 'captain_only', 'team_consensus', 'audience_vote',
] as const;
export type EventAnswerMode = (typeof EVENT_ANSWER_MODES)[number];

export const EVENT_TEAM_MECHANICS = [
  'pass', 'bounce_back', 'steal', 'challenge', 'wager', 'double_or_nothing',
  'lifeline', 'power_up', 'auction', 'confidence',
] as const;
export type EventTeamMechanic = (typeof EVENT_TEAM_MECHANICS)[number];

@Schema({ _id: false })
export class EventRound {
  @Prop({ required: true, trim: true, maxlength: 80 })
  name: string;

  @Prop({ default: 'scheduled', enum: ['scheduled', 'live', 'completed'] })
  status: string;

  @Prop()
  scheduledAt?: Date;

  @Prop({ type: String, enum: EVENT_ROUND_FORMATS, default: 'standard_qa' })
  format: EventRoundFormat;

  @Prop({ type: String, enum: EVENT_QUESTION_FORMATS, default: 'mixed' })
  questionFormat: EventQuestionFormat;

  @Prop({ type: String, enum: EVENT_ANSWER_MODES, default: 'direct' })
  answerMode: EventAnswerMode;

  @Prop({ type: String, enum: EVENT_QUESTION_CATEGORY_MODES, default: 'mixed' })
  questionCategoryMode: EventQuestionCategoryMode;

  @Prop({ type: [String], default: [] })
  questionCategories: string[];

  @Prop({ type: [String], default: [] })
  questionTopics: string[];

  @Prop({ type: [String], enum: EVENT_TEAM_MECHANICS, default: [] })
  teamMechanics: EventTeamMechanic[];

  @Prop({ min: 1, max: 3600, default: 30 })
  timeLimitSeconds: number;

  @Prop({ min: 0, max: 1000, default: 10 })
  correctPoints: number;

  @Prop({ min: 0, max: 1000, default: 0 })
  wrongPenalty: number;

  @Prop({ min: 0, max: 1000, default: 0 })
  timeBonusPoints: number;

  @Prop({ default: false })
  negativeMarkingEnabled: boolean;

  @Prop({ default: false })
  allowPass: boolean;

  @Prop({ default: false })
  allowAudienceFallback: boolean;

  @Prop({ min: 1, max: 3600, default: 20 })
  audienceAnswerSeconds: number;

  @Prop({ min: 0, max: 1000, default: 0 })
  audiencePoints: number;

  @Prop({ type: String, enum: EVENT_ROTATION_TYPES, default: 'unidirectional' })
  rotationType: EventRotationType;

  @Prop({ min: 0, max: 1000, default: 5 })
  passPoints: number;

  @Prop({ min: 0, max: 1000, default: 0 })
  noPassPoints: number;

  @Prop({ default: false })
  allowSteal: boolean;

  @Prop({ min: 1, max: 20, default: 1 })
  maxAttempts: number;

  @Prop({ min: 0, max: 200, default: 10 })
  questionCount: number;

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

  @Prop({ type: Types.ObjectId, ref: 'SchoolClass' })
  classId?: Types.ObjectId;

  @Prop({ trim: true, maxlength: 40 })
  className?: string;

  @Prop({ trim: true, maxlength: 20 })
  section?: string;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  recommendedBy?: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'House' })
  houseId?: Types.ObjectId;

  @Prop({ required: true, enum: ['student', 'house', 'group', 'teacher', 'school'] })
  type: string;

  // Competition score is reserved for the live event; selection scores must
  // never leak into competition standings.
  @Prop({ default: 0, min: 0 })
  score: number;

  @Prop({ default: 0, min: 0 })
  selectionScore: number;

  // An actual zero selection score is distinct from an unscored candidate.
  @Prop({ default: false })
  selectionScoreRecorded: boolean;

  @Prop({ default: 'registered', enum: ['registered', 'selected', 'withdrawn'] })
  status: string;

  @Prop({ min: 1 })
  groupNumber?: number;

  @Prop({ default: false })
  isCaptain: boolean;

  @Prop({ default: false })
  isViceCaptain: boolean;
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
  @Prop({ type: Types.ObjectId, ref: 'SchoolEvent', required: true, unique: true, index: true })
  schoolEventId: Types.ObjectId;

  @Prop({ required: true, trim: true, maxlength: 120 })
  name: string;

  @Prop({ trim: true, maxlength: 1000 })
  description?: string;

  @Prop({ required: true, enum: ['classroom', 'house', 'group', 'teacher', 'school', 'inter_school'] })
  type: string;

  @Prop({ type: String, enum: EVENT_SCOPES, default: 'school' })
  scope: EventScope;

  @Prop({ type: String, enum: EVENT_PARTICIPATION_MODES, default: 'individual' })
  participationMode: EventParticipationMode;

  @Prop({ type: String, enum: EVENT_ROTATION_TYPES, default: 'unidirectional' })
  rotationType: EventRotationType;

  @Prop({ type: [Types.ObjectId], ref: 'SchoolClass', default: [] })
  classIds: Types.ObjectId[];

  @Prop({ type: [Types.ObjectId], ref: 'Subject', default: [] })
  subjectIds: Types.ObjectId[];

  @Prop({ trim: true, maxlength: 40 })
  levelRange?: string;

  @Prop({ required: true, trim: true, maxlength: 80 })
  subject: string;

  @Prop({ required: true, trim: true, maxlength: 40 })
  classRange: string;

  @Prop({ trim: true, maxlength: 80 })
  competitionCategory?: string;

  @Prop({ type: [String], default: [] })
  competitionCategories: string[];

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

  @Prop({ type: String, enum: ['direct_final', 'with_selection'], default: 'with_selection', required: true })
  competitionPath: 'direct_final' | 'with_selection';

  @Prop({ required: true })
  scheduledAt: Date;

  // Written qualification exam, held before the final competition.
  @Prop({ type: Date })
  selectionScheduledAt?: Date;

  // The written qualification exam is a distinct quiz from all final-round quizzes.
  @Prop({ type: Types.ObjectId, ref: 'Quiz' })
  selectionQuizId?: Types.ObjectId;

  @Prop({ type: Number, min: 1, max: 200, default: 30 })
  selectionQuestionCount: number;

  @Prop({ type: Number, min: 1, max: 300, default: 45 })
  selectionDurationMinutes: number;

  @Prop({ type: Number, min: 1, max: 1000, default: 100 })
  selectionTotalMarks: number;

  @Prop({ type: Number, min: 0, max: 1000, default: 0 })
  selectionPassMarks: number;

  @Prop({ type: String, enum: EVENT_SELECTION_METHODS, default: 'overall_rank' })
  selectionMethod: EventSelectionMethod;

  @Prop({ default: 0, min: 0 })
  capacity: number;

  @Prop({ required: true, min: 1, max: 50, default: 4 })
  groupCount: number;

  @Prop({ required: true, min: 1, max: 30, default: 4 })
  membersPerGroup: number;

  @Prop({ required: true, min: 1, max: 30, default: 4 })
  membersPerHouse: number;

  @Prop({ type: [Types.ObjectId], ref: 'House', default: [] })
  houseIds: Types.ObjectId[];

  @Prop({ type: [Types.ObjectId], ref: 'CompetitionGroup', default: [] })
  groupIds: Types.ObjectId[];

  @Prop({ type: Boolean, default: false })
  configureGroupsLater: boolean;

  @Prop({ default: true })
  applicationsOpen: boolean;

  // Explicit organizer sign-off is required before a written-selection roster
  // can be copied into a final quiz. Any subsequent roster/score edit clears it.
  @Prop({ type: Boolean, default: false })
  qualificationConfirmed: boolean;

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
