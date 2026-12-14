import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import type { HydratedDocument } from 'mongoose';
import { skipSchoolTenant } from '../../schools/school-tenant.plugin.js';
import { QuestionDifficulty, QuestionType } from '../../questions/schemas/question.schema.js';

export type GeneratedQuestionSetDocument = HydratedDocument<GeneratedQuestionSet>;

@Schema({ _id: false })
export class GeneratedQuestionReference {
  @Prop({ required: true, type: Types.ObjectId, ref: 'Question' })
  questionId: Types.ObjectId;

  @Prop({ required: true, min: 1 })
  questionVersion: number;

  @Prop({ required: true, min: 0.1 })
  marks: number;

  @Prop({ type: String, enum: QuestionDifficulty, required: true })
  difficulty: QuestionDifficulty;
}
export const GeneratedQuestionReferenceSchema = SchemaFactory.createForClass(GeneratedQuestionReference);
skipSchoolTenant(GeneratedQuestionReferenceSchema);

@Schema({ timestamps: true, collection: 'generated_question_sets' })
export class GeneratedQuestionSet {
  @Prop({ required: true, type: Types.ObjectId, ref: 'Subject' })
  subjectId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Topic' })
  topicId?: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'SchoolClass' })
  classId?: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Student' })
  studentId?: Types.ObjectId;

  @Prop({ type: Types.ObjectId, index: true })
  batchId?: Types.ObjectId;

  @Prop({ type: String, enum: QuestionType })
  questionType?: QuestionType;

  @Prop({ type: Object, required: true })
  difficultyCounts: {
    easy: number;
    medium: number;
    hard: number;
  };

  @Prop({ type: [GeneratedQuestionReferenceSchema], default: [] })
  questions: GeneratedQuestionReference[];

  @Prop({ type: String, enum: ['draft', 'saved'], default: 'draft' })
  status: 'draft' | 'saved';

  @Prop({ required: true, type: Types.ObjectId, ref: 'User' })
  createdBy: Types.ObjectId;

  @Prop({ default: 30, min: 0, max: 365 })
  avoidRecentDays: number;
}
export const GeneratedQuestionSetSchema = SchemaFactory.createForClass(GeneratedQuestionSet);
GeneratedQuestionSetSchema.index({ subjectId: 1, status: 1, createdAt: -1 });
GeneratedQuestionSetSchema.index({ createdBy: 1, createdAt: -1 });
GeneratedQuestionSetSchema.index({ batchId: 1, studentId: 1 });
