import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import {
  QUIZ_ANSWER_MODES,
  QUIZ_QUESTION_CATEGORY_MODES,
  QUIZ_QUESTION_FORMATS,
  QUIZ_ROTATION_TYPES,
  QUIZ_ROUND_FORMATS,
} from './quiz.schema.js';

export const QUIZ_ROUND_STATUSES = ['draft', 'scheduled', 'live', 'completed', 'cancelled'] as const;
export const QUIZ_TEAM_MECHANICS = [
  'pass', 'bounce_back', 'steal', 'challenge', 'wager', 'double_or_nothing',
  'lifeline', 'power_up', 'auction', 'confidence',
] as const;

/**
 * Quiz-owned round configuration. It deliberately does not live in the shared
 * SchoolEvent record; each activity module owns its own mechanics and scoring.
 */
@Schema({ timestamps: true, collection: 'quiz_rounds' })
export class QuizRound {
  @Prop({ type: Types.ObjectId, ref: 'Quiz', required: true, index: true })
  programmeQuizId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'QuizEvent', index: true })
  legacyEventId?: Types.ObjectId;

  @Prop({ min: 1 })
  legacyOrder?: number;

  @Prop({ required: true, trim: true, maxlength: 80 })
  name: string;

  @Prop({ trim: true, maxlength: 80 })
  templateCode?: string;

  @Prop({ type: [String], default: [] })
  templateRules: string[];

  @Prop({ required: true, min: 1 })
  order: number;

  @Prop({ type: String, enum: QUIZ_ROUND_STATUSES, default: 'draft', index: true })
  status: (typeof QUIZ_ROUND_STATUSES)[number];

  @Prop({ type: String, enum: QUIZ_ROUND_FORMATS, default: 'standard_qa' })
  format: (typeof QUIZ_ROUND_FORMATS)[number];

  @Prop({ type: String, enum: QUIZ_QUESTION_FORMATS, default: 'mixed' })
  questionFormat: (typeof QUIZ_QUESTION_FORMATS)[number];

  @Prop({ type: String, enum: QUIZ_ANSWER_MODES, default: 'direct' })
  answerMode: (typeof QUIZ_ANSWER_MODES)[number];

  @Prop({ type: String, enum: QUIZ_QUESTION_CATEGORY_MODES, default: 'mixed' })
  questionCategoryMode: (typeof QUIZ_QUESTION_CATEGORY_MODES)[number];

  @Prop({ type: [String], default: [] })
  questionCategories: string[];

  @Prop({ type: [String], default: [] })
  questionTopics: string[];

  @Prop({ type: [String], enum: QUIZ_TEAM_MECHANICS, default: [] })
  teamMechanics: (typeof QUIZ_TEAM_MECHANICS)[number][];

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

  @Prop({ type: String, enum: QUIZ_ROTATION_TYPES, default: 'unidirectional' })
  rotationType: (typeof QUIZ_ROTATION_TYPES)[number];

  @Prop({ min: 0, max: 1000, default: 5 })
  passPoints: number;

  @Prop({ min: 0, max: 50, default: 0 })
  maxPassesPerQuestion: number;

  // Audience fallback is offered only after a complete pass cycle has no correct answer.
  @Prop({ type: Boolean, default: false })
  allowAudienceFallback: boolean;

  @Prop({ min: 1, max: 3600, default: 20 })
  audienceAnswerSeconds: number;

  @Prop({ min: 0, max: 1000, default: 0 })
  audiencePoints: number;

  @Prop({ min: 0, max: 1000, default: 0 })
  noPassPoints: number;

  @Prop({ default: false })
  allowSteal: boolean;

  @Prop({ min: 1, max: 20, default: 1 })
  maxAttempts: number;

  @Prop({ min: 0, max: 200, default: 10 })
  questionCount: number;

  @Prop({ min: 0, max: 10000, default: 0 })
  qualificationMarks: number;

  @Prop({ type: Date })
  scheduledAt?: Date;

  @Prop({ type: Types.ObjectId, ref: 'Quiz' })
  questionQuizId?: Types.ObjectId;

  @Prop({ type: [Types.ObjectId], default: [] })
  questionIds: Types.ObjectId[];

  // Reserved questions are held separately and are promoted only when the host needs them.
  @Prop({ type: [Types.ObjectId], default: [] })
  reserveQuestionIds: Types.ObjectId[];

  // Full snapshots let the live host promote reserve questions after the main set.
  @Prop({ type: [Object], default: [] })
  reserveQuestions: Array<Record<string, unknown>>;
}

export const QuizRoundSchema = SchemaFactory.createForClass(QuizRound);
QuizRoundSchema.index({ programmeQuizId: 1, order: 1 }, { unique: true });
QuizRoundSchema.index({ legacyEventId: 1, legacyOrder: 1 }, { unique: true, sparse: true });
