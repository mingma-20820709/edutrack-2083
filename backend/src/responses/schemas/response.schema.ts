import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Schema as MongooseSchema, Types } from 'mongoose';
import type { HydratedDocument } from 'mongoose';

export type StudentResponseDocument = HydratedDocument<StudentResponse>;

export enum ResponseStatus {
  IN_PROGRESS = 'in_progress',
  SUBMITTED = 'submitted',
  RETURNED = 'returned',
}

@Schema({ _id: false })
export class SubmissionAnswer {
  @Prop({ type: Types.ObjectId, ref: 'CurriculumQuestion', required: true })
  questionId: Types.ObjectId;

  @Prop({ type: String, trim: true, maxlength: 12000 })
  answerText?: string;

  @Prop({ type: String, trim: true, maxlength: 12000 })
  answerLatex?: string;

  @Prop({ type: [String], default: [] })
  selectedOptionKeys: string[];

  @Prop({ type: String, trim: true, maxlength: 2000 })
  attachmentUrl?: string;
}
export const SubmissionAnswerSchema = SchemaFactory.createForClass(SubmissionAnswer);

@Schema({ _id: false })
export class SubmissionAttempt {
  @Prop({ required: true, min: 1 })
  attemptNumber: number;

  @Prop({ type: [SubmissionAnswerSchema], default: [] })
  answers: SubmissionAnswer[];

  @Prop({ type: Date, required: true })
  startedAt: Date;

  @Prop({ type: Date })
  submittedAt?: Date;

  @Prop({ type: Boolean, default: false })
  isLate: boolean;

  @Prop({ type: Types.ObjectId, ref: 'Evaluation' })
  evaluationId?: Types.ObjectId;
}
export const SubmissionAttemptSchema = SchemaFactory.createForClass(SubmissionAttempt);

@Schema({ timestamps: true, collection: 'studentresponses' })
export class StudentResponse {
  @Prop({ type: Types.ObjectId, ref: 'Assignment', required: true, index: true })
  assignmentId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Student', required: true, index: true })
  studentId: Types.ObjectId;

  @Prop({ type: [SubmissionAttemptSchema], default: [] })
  attempts: SubmissionAttempt[];

  @Prop({ type: Number, default: 0, min: 0 })
  attemptCount: number;

  @Prop({ type: String, enum: ResponseStatus, default: ResponseStatus.IN_PROGRESS })
  status: ResponseStatus;

  @Prop({ type: Types.ObjectId, ref: 'Evaluation' })
  latestEvaluationId?: Types.ObjectId;

  @Prop({ type: Date })
  lastSubmittedAt?: Date;
}
export const StudentResponseSchema = SchemaFactory.createForClass(StudentResponse);
StudentResponseSchema.index({ assignmentId: 1, studentId: 1 }, { unique: true });
StudentResponseSchema.index({ studentId: 1, status: 1, updatedAt: -1 });
