import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { skipSchoolTenant } from '../../schools/school-tenant.plugin.js';

@Schema({ _id: false })
export class QuizTimetableSlot {
  @Prop({ required: true, type: Types.ObjectId, ref: 'SchoolClass' }) classId: Types.ObjectId;
  @Prop({ required: true, trim: true }) className: string;
  @Prop({ required: true, trim: true }) section: string;
  @Prop({ required: true, type: Types.ObjectId, ref: 'AcademicYear' }) academicYearId: Types.ObjectId;
  @Prop({ required: true, enum: ['regular', 'morning_coaching', 'evening_coaching'] }) sessionType: string;
  @Prop({ required: true, type: Types.ObjectId, ref: 'Subject' }) subjectId: Types.ObjectId;
  @Prop({ required: true, trim: true }) subjectName: string;
  @Prop({ required: true, type: Types.ObjectId }) periodId: Types.ObjectId;
  @Prop({ required: true, min: 1, max: 20 }) periodNumber: number;
  @Prop({ required: true, enum: ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'] }) dayOfWeek: string;
  @Prop({ required: true }) startTime: string;
  @Prop({ required: true }) endTime: string;
}
export const QuizTimetableSlotSchema = SchemaFactory.createForClass(QuizTimetableSlot);
skipSchoolTenant(QuizTimetableSlotSchema);

export const QUIZ_ROTATION_TYPES = ['unidirectional', 'bidirectional'] as const;
export type QuizRotationType = (typeof QUIZ_ROTATION_TYPES)[number];
export const QUIZ_ROUND_FORMATS = [
  'standard_qa', 'direct_answer', 'mcq', 'written', 'true_false', 'fill_blank', 'one_word',
  'matching', 'multiple_select', 'odd_one_out', 'complete_statement', 'question_chain',
  'buzzer', 'early_buzzer', 'rapid_fire', 'fastest_finger', 'lightning', 'knockout_buzzer',
  'head_to_head', 'sudden_death', 'continuous_buzzer', 'pass', 'bounce_back', 'steal',
  'team_discussion', 'captain_only', 'individual_representative', 'relay', 'challenge_answer',
  'team_consensus', 'picture', 'map', 'audio', 'video', 'logo', 'silhouette', 'zoom_in',
  'picture_connect', 'quote_completion', 'video_observation', 'what_happens_next', 'spot_difference',
  'emoji_symbol', 'connect', 'mystery_person', 'mystery_place', 'who_am_i', 'riddle', 'pattern',
  'number_puzzle', 'logical_reasoning', 'sequence', 'code_breaking', 'anagram', 'word_association',
  'missing_link', 'category_choice', 'subject_specialist', 'general_knowledge', 'current_affairs',
  'geography', 'history', 'science', 'mathematics', 'technology', 'sports', 'literature_language',
  'culture_heritage', 'local_knowledge', 'wager', 'double_or_nothing', 'jackpot', 'mystery_points',
  'auction', 'power_up', 'lifeline', 'risk_reward', 'closest_answer', 'ranking', 'confidence',
  'audience_poll', 'ask_audience', 'audience_challenge', 'team_vs_audience', 'live_online', 'qr_code',
  'multiplayer', 'jeopardy_style', 'survey_top_answers', 'millionaire_ladder', 'treasure_hunt',
  'escape_room', 'question_grid', 'progressive_clue', 'reverse_quiz', 'peer_question',
  'practical_experiment', 'debate_defend', 'memory',
] as const;
export type QuizRoundFormat = (typeof QUIZ_ROUND_FORMATS)[number];
export const QUIZ_QUESTION_FORMATS = [
  'mixed', 'mcq', 'single_choice', 'true_false', 'fill_blank', 'short_answer', 'written',
  'matching', 'multiple_select', 'numerical', 'image', 'audio', 'video', 'puzzle',
] as const;
export type QuizQuestionFormat = (typeof QUIZ_QUESTION_FORMATS)[number];
export const QUIZ_ANSWER_MODES = [
  'direct', 'direct_answer', 'mcq_selection', 'oral_direct', 'written', 'buzzer', 'early_buzzer',
  'written_submission', 'simultaneous', 'rapid_fire', 'relay', 'captain_only', 'team_consensus',
  'audience_vote',
] as const;
export type QuizAnswerMode = (typeof QUIZ_ANSWER_MODES)[number];
export const QUIZ_QUESTION_CATEGORY_MODES = ['category_based', 'mixed'] as const;
export type QuizQuestionCategoryMode = (typeof QUIZ_QUESTION_CATEGORY_MODES)[number];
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

  @Prop({ type: Types.ObjectId })
  sourceQuestionId?: Types.ObjectId;

  @Prop({ type: String, enum: QUIZ_QUESTION_SOURCES, default: 'academic_bank' })
  source?: QuizQuestionSource;

  @Prop({ trim: true })
  textNepali?: string;

  @Prop({ required: true, min: 1 })
  order: number;

  @Prop({ required: true, min: 0.25, default: 1 })
  marks: number;

  @Prop({ type: Boolean, default: true })
  usesDefaultMarks?: boolean;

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

  @Prop({ type: String, enum: ['text', 'image', 'audio', 'video', 'symbol', 'diagram', 'map', 'document', 'animation', 'equation'], default: 'text' })
  presentationType?: string;

  @Prop({ type: String, enum: ['image', 'audio', 'video', 'document', 'animation'] })
  mediaType?: 'image' | 'audio' | 'video' | 'document' | 'animation';

  // Immutable provenance references copied from the public GK question at selection time.
  @Prop({ type: [{ type: Types.ObjectId, ref: 'GkKnowledgeRecord' }], default: [] })
  knowledgeRecordIds?: Types.ObjectId[];

  @Prop({ trim: true })
  subject?: string;

  @Prop({ trim: true })
  category?: string;

  @Prop({ trim: true })
  topic?: string;

  @Prop({ trim: true })
  curriculumUnitTitle?: string;

  @Prop({ trim: true })
  curriculumChapterTitle?: string;

  @Prop({ trim: true })
  curriculumLessonTitle?: string;

  @Prop({ trim: true })
  curriculumTopicTitle?: string;

  @Prop({ type: [String], default: [] })
  compatibleRoundFormats?: string[];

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

  @Prop({ type: Types.ObjectId, ref: 'QuizRound' })
  activeRoundId?: Types.ObjectId;

  @Prop({ min: 0, default: 0 })
  activeRoundIndex: number;

  @Prop({ type: Types.ObjectId, ref: 'QuizAttempt' })
  buzzedAttemptId?: Types.ObjectId;

  @Prop()
  buzzedAt?: Date;

  @Prop({ type: [Types.ObjectId], default: [] })
  passCycleAttemptIds: Types.ObjectId[];

  @Prop({ default: false })
  audiencePending: boolean;

  @Prop({ trim: true })
  audienceAnswer?: string;

  @Prop({ type: Boolean })
  audienceIsCorrect?: boolean;

  @Prop({ min: 0, default: 0 })
  audiencePointsAwarded: number;

  @Prop()
  audienceAnsweredAt?: Date;
}
export const QuizLiveStateSchema = SchemaFactory.createForClass(QuizLiveState);
skipSchoolTenant(QuizLiveStateSchema);

@Schema({ _id: false })
export class QuizSelectionAssessment {
  @Prop({ type: String, enum: ['online', 'paper'] })
  mode?: 'online' | 'paper';

  @Prop({ type: [String], default: [] })
  topics: string[];

  @Prop({ type: [Types.ObjectId], ref: 'Student', default: [] })
  studentIds: Types.ObjectId[];

  @Prop({ type: [Types.ObjectId], default: [] })
  questionIds: Types.ObjectId[];

  @Prop({ type: [QuizQuestionItemSchema], default: [] })
  questionPool: QuizQuestionItem[];

  @Prop({ type: [[Types.ObjectId]], default: [] })
  variantQuestionIds: Types.ObjectId[][];

  @Prop({ type: [Object], default: [] })
  studentSetAssignments: Array<{ studentId: Types.ObjectId; setIndex: number }>;

  @Prop({ min: 1, max: 200, default: 20 })
  questionCount: number;

  @Prop({ min: 0, default: 0 })
  totalMarks: number;

  @Prop({ type: [Types.ObjectId], ref: 'Student', default: [] })
  qualifiedStudentIds: Types.ObjectId[];

  @Prop()
  qualifiedAt?: Date;

  @Prop({ type: [Object], default: [] })
  paperResults: Array<{ studentId: Types.ObjectId; marks: number; absent?: boolean; remarks?: string; updatedAt?: Date }>;

  @Prop()
  generatedAt?: Date;
}
export const QuizSelectionAssessmentSchema = SchemaFactory.createForClass(QuizSelectionAssessment);
skipSchoolTenant(QuizSelectionAssessmentSchema);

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

  @Prop({ min: 1, max: 30, default: 1 }) noOfRounds: number;
  @Prop({ min: 0, max: 10000, default: 0 }) participantCount: number;
  @Prop({ min: 0, max: 1000, default: 0 }) groupCount: number;
  @Prop({ min: 0, max: 100, default: 0 }) membersPerGroup: number;
  @Prop({ min: 0, max: 20, default: 2 }) extraQuestionsPerRound: number;
  @Prop({ min: 0, max: 10000, default: 0 }) plannedQuestionsPerRound: number;
  @Prop({ trim: true, maxlength: 100 }) category?: string;
  @Prop({ type: [String], default: [] }) topics: string[];
  @Prop({ type: [String], default: [] }) curriculumUnits: string[];
  @Prop({ type: [String], default: [] }) curriculumLessons: string[];
  @Prop({ type: [String], default: [] }) curriculumChapters: string[];
  @Prop({ type: [Object], default: [] }) curriculumDetails: Array<{ unitTitle: string; unitOrder?: number; chapterTitle?: string; lessonTitle: string; topics: string[] }>;
  @Prop({ type: String, enum: ['easy', 'medium', 'hard', 'mixed'], default: 'mixed' }) difficulty: string;
  @Prop({ min: 5, max: 3600, default: 30 }) regularQuestionSeconds: number;
  @Prop({ min: 5, max: 3600, default: 20 }) passQuestionSeconds: number;
  @Prop({ min: 5, max: 3600, default: 20 }) audienceAnswerSeconds: number;

  @Prop({ type: Date }) selectionDate?: Date;
  @Prop({ type: Date }) finalCompetitionDate?: Date;

  @Prop({ type: QuizSelectionAssessmentSchema })
  selectionAssessment?: QuizSelectionAssessment;

  @Prop({ type: String, enum: QUIZ_ROTATION_TYPES, default: 'unidirectional' })
  rotationType: QuizRotationType;

  @Prop({ type: String, enum: QUIZ_ROUND_FORMATS, default: 'standard_qa' })
  roundFormat: QuizRoundFormat;

  @Prop({ type: String, enum: QUIZ_QUESTION_FORMATS, default: 'mixed' })
  questionFormat: QuizQuestionFormat;

  @Prop({ type: String, enum: QUIZ_ANSWER_MODES, default: 'direct' })
  answerMode: QuizAnswerMode;

  // Default award for a regular correct answer in this quiz round.
  @Prop({ type: Number, min: 0, max: 1000, default: 10 })
  correctPoints: number;

  // Award when a team passes a question; separate from the regular answer score.
  @Prop({ type: Number, min: 0, max: 1000, default: 5 })
  passPoints: number;

  @Prop({ type: Number, min: 0, max: 1000, default: 0 })
  timeBonusPoints: number;

  // Passing is a host-controlled team mechanic. Zero pass limit means unlimited.
  @Prop({ type: Boolean, default: true })
  allowPass: boolean;

  @Prop({ type: Boolean, default: false })
  allowSteal: boolean;

  @Prop({ type: Number, min: 0, max: 50, default: 0 })
  maxPassesPerQuestion: number;

  @Prop({ type: Number, min: 1, default: 10 })
  roundQuestionLimit: number;

  @Prop({ type: Number, min: 5, default: 30 })
  roundTimeLimitSeconds: number;

  @Prop({ type: String, enum: QUIZ_QUESTION_CATEGORY_MODES, default: 'mixed' })
  questionCategoryMode: QuizQuestionCategoryMode;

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

  @Prop({ type: QuizTimetableSlotSchema })
  timetableSlot?: QuizTimetableSlot;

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
  totalQuestionCount: number;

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

  // Selection-session access PIN is stored only as a one-way hash.
  @Prop({ select: false })
  accessPinHash?: string;

  @Prop()
  accessPinIssuedAt?: Date;

  @Prop()
  accessPinRevokedAt?: Date;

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
