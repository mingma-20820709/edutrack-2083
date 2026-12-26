import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { skipSchoolTenant } from '../../schools/school-tenant.plugin.js';

@Schema({ _id: false })
export class QuizAnswerRecord {
  @Prop({ required: true, type: Types.ObjectId, ref: 'Question' })
  questionId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'QuizRound' })
  roundId?: Types.ObjectId;

  @Prop({ trim: true })
  questionText?: string;

  @Prop({ trim: true })
  questionType?: string;

  @Prop({ min: 1 })
  questionOrder?: number;

  @Prop({ min: 0 })
  questionMarks?: number;

  @Prop({ trim: true, default: '' })
  answer: string;

  @Prop({ type: [String], default: [] })
  selectedOptions?: string[];

  @Prop()
  isCorrect?: boolean;

  @Prop({ default: false })
  passed: boolean;

  @Prop({ default: false })
  wasPassed: boolean;

  @Prop({ type: Types.ObjectId, ref: 'QuizAttempt' })
  passedFromAttemptId?: Types.ObjectId;

  @Prop({ default: 0 })
  marksAwarded: number;

  @Prop({ min: 0 })
  timeTakenSeconds?: number;

  @Prop({ default: () => new Date() })
  answeredAt: Date;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  gradedBy?: Types.ObjectId;

  @Prop({ trim: true, maxlength: 300 })
  feedback?: string;
}
export const QuizAnswerRecordSchema = SchemaFactory.createForClass(QuizAnswerRecord);
skipSchoolTenant(QuizAnswerRecordSchema);

@Schema({ timestamps: true, collection: 'quiz_attempts' })
export class QuizAttempt {
  @Prop({ required: true, type: Types.ObjectId, ref: 'Quiz' })
  quizId: Types.ObjectId;

  @Prop({ type: String, required: true, enum: ['student', 'house', 'group', 'team'], default: 'student' })
  participantType: 'student' | 'house' | 'group' | 'team';

  @Prop({ type: Types.ObjectId, ref: 'Student' })
  studentId?: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  userId?: Types.ObjectId;

  @Prop({ min: 0, max: 3 })
  selectionSet?: number;

  @Prop({ type: Types.ObjectId, ref: 'House' })
  houseId?: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'CompetitionGroup' })
  groupId?: Types.ObjectId;

  @Prop({ min: 1 })
  eventGroupNumber?: number;

  @Prop({ required: true, trim: true, maxlength: 140 })
  participantName: string;

  @Prop({ type: String, enum: ['registered', 'in_progress', 'submitted', 'graded'], default: 'in_progress' })
  status: 'registered' | 'in_progress' | 'submitted' | 'graded';

  @Prop({ default: () => new Date() })
  startedAt: Date;

  @Prop()
  submittedAt?: Date;

  @Prop({ type: [QuizAnswerRecordSchema], default: [] })
  answers: QuizAnswerRecord[];

  @Prop({ default: 0 })
  totalScore: number;

  @Prop({ default: 0 })
  maxScore: number;

  @Prop({ default: 0 })
  correctCount: number;

  @Prop({ default: 0 })
  wrongCount: number;

  @Prop({ default: 0 })
  unansweredCount: number;

  @Prop({ default: 0 })
  percentage: number;

  @Prop({ min: 1 })
  rank?: number;

  // Mongoose timestamps enabled by the schema decorator.
  createdAt?: Date;
  updatedAt?: Date;
}

export const QuizAttemptSchema = SchemaFactory.createForClass(QuizAttempt);
QuizAttemptSchema.index({ quizId: 1, totalScore: -1 });
QuizAttemptSchema.index({ studentId: 1, quizId: 1 });
QuizAttemptSchema.index({ userId: 1, quizId: 1 });
