import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { skipSchoolTenant } from '../../schools/school-tenant.plugin.js';

export enum BasicSkillCode {
  NUMBER_RECOGNITION = 'number_recognition',
  PLACE_VALUE = 'place_value',
  COUNTING = 'counting',
  ADDITION = 'addition',
  SUBTRACTION = 'subtraction',
  MULTIPLICATION = 'multiplication',
  DIVISION = 'division',
  TABLES = 'tables',
  FRACTIONS = 'fractions',
  DECIMALS = 'decimals',
  NEGATIVE_NUMBERS = 'negative_numbers',
  QUESTION_COMPREHENSION = 'question_comprehension',
  FORMULA_SELECTION = 'formula_selection',
  STEP_SEQUENCE = 'step_sequence',
  INDEPENDENT_WORK = 'independent_work',
  RECALL = 'recall',
  TIME_MANAGEMENT = 'time_management',
}
export enum SkillLevel { NOT_YET = 'not_yet', DEVELOPING = 'developing', SECURE = 'secure', NOT_ASSESSED = 'not_assessed' }

@Schema({ timestamps: true, collection: 'basicskillobservations' })
export class BasicSkillObservation {
  @Prop({ type: Types.ObjectId, ref: 'Student', required: true }) studentId: Types.ObjectId;
  @Prop({ type: String, enum: BasicSkillCode, required: true }) skillCode: BasicSkillCode;
  @Prop({ type: String, enum: SkillLevel, required: true }) level: SkillLevel;
  @Prop({ type: Types.ObjectId, ref: 'Subject' }) subjectId?: Types.ObjectId;
  @Prop({ type: Types.ObjectId, ref: 'Topic' }) topicId?: Types.ObjectId;
  @Prop({ type: Date, required: true }) observedAt: Date;
  @Prop({ type: Types.ObjectId, ref: 'User', required: true }) observedBy: Types.ObjectId;
  @Prop({ trim: true, maxlength: 1000 }) evidence?: string;
  @Prop({ trim: true, maxlength: 1000 }) nextStep?: string;
}
export const BasicSkillObservationSchema = SchemaFactory.createForClass(BasicSkillObservation);
skipSchoolTenant(BasicSkillObservationSchema);
BasicSkillObservationSchema.index({ studentId: 1, skillCode: 1, observedAt: -1 });
