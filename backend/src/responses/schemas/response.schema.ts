import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import type { HydratedDocument } from 'mongoose';
import { skipSchoolTenant } from '../../schools/school-tenant.plugin.js';

export type ResponseDocument = HydratedDocument<StudentResponse>;

export enum ResponseStatus {
  DRAFT = 'draft',
  SUBMITTED = 'submitted',
  RETURNED = 'returned',
}

@Schema({ _id: false })
export class StudentAnswer {
  @Prop({ required: true, type: Types.ObjectId, ref: 'Question' })
  questionId: Types.ObjectId;

  @Prop({ trim: true, maxlength: 10000 })
  answerText?: string;

  @Prop({ trim: true, maxlength: 10000 })
  answerLatex?: string;

  @Prop({ type: [String], default: [] })
  selectedOptionKeys: string[];

  @Prop({ type: [String], default: [] })
  mediaUrls: string[];
}
export const StudentAnswerSchema = SchemaFactory.createForClass(StudentAnswer);
skipSchoolTenant(StudentAnswerSchema);

@Schema({ _id: false })
export class SubmissionAttempt {
  @Prop({ required: true, min: 1 })
  attemptNumber: number;

  @Prop({ required: true })
  submittedAt: Date;

  @Prop({ required: true })
  isLate: boolean;

  @Prop({ type: [StudentAnswerSchema], default: [] })
  answers: StudentAnswer[];
}
export const SubmissionAttemptSchema = SchemaFactory.createForClass(SubmissionAttempt);
skipSchoolTenant(SubmissionAttemptSchema);

@Schema({ timestamps: true, collection: 'student_responses' })
export class StudentResponse {
  @Prop({ required: true, type: Types.ObjectId, ref: 'Assignment' })
  assignmentId: Types.ObjectId;

  @Prop({ required: true, type: Types.ObjectId, ref: 'Student' })
  studentId: Types.ObjectId;

  @Prop({ type: [StudentAnswerSchema], default: [] })
  answers: StudentAnswer[];

  @Prop({ type: [SubmissionAttemptSchema], default: [] })
  attempts: SubmissionAttempt[];

  @Prop({ type: String, enum: ResponseStatus, default: ResponseStatus.DRAFT })
  status: ResponseStatus;

  @Prop()
  submittedAt?: Date;

  @Prop({ default: 0, min: 0 })
  attemptCount: number;

  @Prop({ default: false })
  isLate: boolean;

  @Prop({ type: Types.ObjectId, ref: 'Evaluation' })
  latestEvaluationId?: Types.ObjectId;
}
export const StudentResponseSchema = SchemaFactory.createForClass(StudentResponse);
StudentResponseSchema.index({ assignmentId: 1, studentId: 1 }, { unique: true });
StudentResponseSchema.index({ studentId: 1, status: 1, updatedAt: -1 });
