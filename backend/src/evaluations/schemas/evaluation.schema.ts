import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import type { HydratedDocument } from 'mongoose';

export type EvaluationDocument = HydratedDocument<Evaluation>;

@Schema({ _id: false })
export class EvaluatedCriterionResult {
  @Prop({ type: String, required: true })
  criterion: string;

  @Prop({ type: String, required: true })
  value: string;

  @Prop({ trim: true, maxlength: 1000 })
  remark?: string;
}
export const EvaluatedCriterionResultSchema = SchemaFactory.createForClass(EvaluatedCriterionResult);

@Schema({ _id: false })
export class EvaluatedQuestionResult {
  @Prop({ type: Types.ObjectId, ref: 'CurriculumQuestion', required: true })
  questionId: Types.ObjectId;

  @Prop({ required: true })
  marksAwarded: number;

  @Prop({ required: true, min: 0 })
  maxMarks: number;

  @Prop({ default: false })
  autoMarked: boolean;

  @Prop({ trim: true, maxlength: 3000 })
  feedback?: string;

  @Prop({ type: [String], default: [] })
  weaknessTags: string[];

  @Prop({ type: [EvaluatedCriterionResultSchema], default: [] })
  criterionResults: EvaluatedCriterionResult[];

  @Prop({ type: [String], default: [] })
  strengths: string[];
}
export const EvaluatedQuestionResultSchema = SchemaFactory.createForClass(EvaluatedQuestionResult);

@Schema({ timestamps: true, collection: 'evaluations' })
export class Evaluation {
  @Prop({ type: Types.ObjectId, ref: 'StudentResponse', required: true, index: true })
  responseId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Assignment', required: true, index: true })
  assignmentId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Student', required: true, index: true })
  studentId: Types.ObjectId;

  @Prop({ required: true, min: 1 })
  submissionAttempt: number;

  @Prop({ required: true, min: 1 })
  revision: number;

  @Prop({ type: [EvaluatedQuestionResultSchema], required: true })
  questionResults: EvaluatedQuestionResult[];

  @Prop({ required: true })
  totalMarks: number;

  @Prop({ required: true })
  marksAwarded: number;

  @Prop({ required: true })
  percentage: number;

  @Prop({ trim: true, maxlength: 5000 })
  overallFeedback?: string;

  @Prop({ trim: true, maxlength: 5000 })
  nextSteps?: string;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  evaluatedBy: Types.ObjectId;

  @Prop({ type: Date, required: true })
  evaluatedAt: Date;
}
export const EvaluationSchema = SchemaFactory.createForClass(Evaluation);
EvaluationSchema.index({ responseId: 1, submissionAttempt: 1, revision: 1 }, { unique: true });
EvaluationSchema.index({ studentId: 1, evaluatedAt: -1 });
