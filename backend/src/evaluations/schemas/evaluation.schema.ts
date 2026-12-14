import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import type { HydratedDocument } from 'mongoose';
import { skipSchoolTenant } from '../../schools/school-tenant.plugin.js';

export type EvaluationDocument = HydratedDocument<Evaluation>;

@Schema({ _id: false })
export class QuestionEvaluation {
  @Prop({ required: true, type: Types.ObjectId, ref: 'Question' })
  questionId: Types.ObjectId;

  @Prop({ required: true, min: 0 })
  marksAwarded: number;

  @Prop({ trim: true, maxlength: 2000 })
  feedback?: string;

  @Prop({ type: [String], default: [] })
  weaknessTags: string[];

  @Prop({ type: [String], default: [] })
  strengths: string[];

  @Prop({ default: false })
  autoMarked: boolean;
}
export const QuestionEvaluationSchema = SchemaFactory.createForClass(QuestionEvaluation);
skipSchoolTenant(QuestionEvaluationSchema);

@Schema({ timestamps: true, collection: 'evaluations' })
export class Evaluation {
  @Prop({ required: true, type: Types.ObjectId, ref: 'StudentResponse' })
  responseId: Types.ObjectId;

  @Prop({ required: true, type: Types.ObjectId, ref: 'Assignment' })
  assignmentId: Types.ObjectId;

  @Prop({ required: true, type: Types.ObjectId, ref: 'Student' })
  studentId: Types.ObjectId;

  @Prop({ required: true, type: Types.ObjectId, ref: 'User' })
  evaluatedBy: Types.ObjectId;

  @Prop({ required: true, min: 1 })
  revision: number;

  @Prop({ required: true, min: 1 })
  submissionAttempt: number;

  @Prop({ type: [QuestionEvaluationSchema], default: [] })
  questionResults: QuestionEvaluation[];

  @Prop({ required: true, min: 0 })
  marksAwarded: number;

  @Prop({ required: true, min: 0 })
  totalMarks: number;

  @Prop({ trim: true, maxlength: 3000 })
  overallFeedback?: string;

  @Prop({ type: [String], default: [] })
  nextSteps: string[];

  @Prop({ default: true })
  isLatest: boolean;

  @Prop({ required: true })
  evaluatedAt: Date;
}
export const EvaluationSchema = SchemaFactory.createForClass(Evaluation);
EvaluationSchema.index({ responseId: 1, revision: 1 }, { unique: true });
EvaluationSchema.index({ studentId: 1, evaluatedAt: -1 });
EvaluationSchema.index({ assignmentId: 1, isLatest: 1 });
