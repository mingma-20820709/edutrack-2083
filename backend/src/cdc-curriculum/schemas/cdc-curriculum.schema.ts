import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { skipSchoolTenant } from '../../schools/school-tenant.plugin.js';

@Schema({ timestamps: true, collection: 'cdc_curriculum_subjects' })
export class CdcCurriculumSubject {
  @Prop({ type: Types.ObjectId, ref: 'CurriculumSource', required: true })
  sourceId: Types.ObjectId;

  @Prop({ required: true, trim: true, uppercase: true })
  sourceCode: string;

  @Prop({ required: true, trim: true })
  sourceVersion: string;

  @Prop({ trim: true })
  verificationStatus?: string;

  @Prop({ required: true, enum: ['ECED', 'BASIC', 'SECONDARY'] })
  educationLevel: string;

  @Prop({ required: true, min: 0, max: 12 })
  grade: number;

  @Prop({ default: true })
  isActive: boolean;

  @Prop({ type: Object, required: true })
  sourceLocation: { page?: number; section?: string; table?: string; note?: string };

  @Prop({ required: true, trim: true, uppercase: true })
  subjectCode: string;
  @Prop({ required: true, trim: true })
  subjectName: string;
  @Prop({ trim: true })
  subjectNameNe?: string;
  @Prop({ required: true, enum: ['compulsory', 'optional', 'elective', 'local', 'technical_vocational', 'co_curricular'] })
  subjectType: string;
  @Prop({ min: 0 })
  creditHours?: number;
  @Prop({ min: 0 })
  annualWorkingHours?: number;
  @Prop({ min: 0 })
  theoreticalHours?: number;
  @Prop({ min: 0 })
  practicalHours?: number;
  @Prop({ trim: true })
  curriculumLevel?: string;
  @Prop({ trim: true })
  notes?: string;
}
export const CdcCurriculumSubjectSchema = SchemaFactory.createForClass(CdcCurriculumSubject);
skipSchoolTenant(CdcCurriculumSubjectSchema);
CdcCurriculumSubjectSchema.index({ educationLevel: 1, grade: 1, subjectCode: 1, sourceVersion: 1 }, { unique: true });

@Schema({ timestamps: true, collection: 'cdc_curriculum_units' })
export class CdcCurriculumUnit {
  @Prop({ type: Types.ObjectId, ref: 'CurriculumSource', required: true })
  sourceId: Types.ObjectId;

  @Prop({ required: true, trim: true, uppercase: true })
  sourceCode: string;

  @Prop({ required: true, trim: true })
  sourceVersion: string;

  @Prop({ trim: true })
  verificationStatus?: string;

  @Prop({ required: true, enum: ['ECED', 'BASIC', 'SECONDARY'] })
  educationLevel: string;

  @Prop({ required: true, min: 0, max: 12 })
  grade: number;

  @Prop({ default: true })
  isActive: boolean;

  @Prop({ type: Object, required: true })
  sourceLocation: { page?: number; section?: string; table?: string; note?: string };

  @Prop({ required: true, trim: true, uppercase: true })
  unitCode: string;
  @Prop({ required: true, trim: true, uppercase: true })
  subjectCode: string;
  @Prop({ required: true, min: 1 })
  unitNumber: number;
  @Prop({ required: true, trim: true })
  title: string;
  @Prop({ trim: true })
  titleNe?: string;
  @Prop({ min: 0 })
  learningHours?: number;
  @Prop({ type: [String], default: [] })
  competencyCodes: string[];
}
export const CdcCurriculumUnitSchema = SchemaFactory.createForClass(CdcCurriculumUnit);
skipSchoolTenant(CdcCurriculumUnitSchema);
CdcCurriculumUnitSchema.index({ unitCode: 1 }, { unique: true });
CdcCurriculumUnitSchema.index({ educationLevel: 1, grade: 1, subjectCode: 1, unitNumber: 1 });

@Schema({ timestamps: true, collection: 'cdc_curriculum_lessons' })
export class CdcCurriculumLesson {
  @Prop({ type: Types.ObjectId, ref: 'CurriculumSource', required: true })
  sourceId: Types.ObjectId;

  @Prop({ required: true, trim: true, uppercase: true })
  sourceCode: string;

  @Prop({ required: true, trim: true })
  sourceVersion: string;

  @Prop({ trim: true })
  verificationStatus?: string;

  @Prop({ required: true, enum: ['ECED', 'BASIC', 'SECONDARY'] })
  educationLevel: string;

  @Prop({ required: true, min: 0, max: 12 })
  grade: number;

  @Prop({ default: true })
  isActive: boolean;

  @Prop({ type: Object, required: true })
  sourceLocation: { page?: number; section?: string; table?: string; note?: string };

  @Prop({ required: true, trim: true, uppercase: true })
  lessonCode: string;
  @Prop({ required: true, trim: true, uppercase: true })
  unitCode: string;
  @Prop({ required: true, trim: true, uppercase: true })
  subjectCode: string;
  @Prop({ required: true, min: 1 })
  lessonNumber: number;
  @Prop({ required: true, trim: true })
  title: string;
  @Prop({ trim: true })
  titleNe?: string;
  @Prop({ min: 0 })
  learningHours?: number;
}
export const CdcCurriculumLessonSchema = SchemaFactory.createForClass(CdcCurriculumLesson);
skipSchoolTenant(CdcCurriculumLessonSchema);
CdcCurriculumLessonSchema.index({ lessonCode: 1 }, { unique: true });
CdcCurriculumLessonSchema.index({ educationLevel: 1, grade: 1, subjectCode: 1, unitCode: 1, lessonNumber: 1 });

@Schema({ timestamps: true, collection: 'cdc_curriculum_topics' })
export class CdcCurriculumTopic {
  @Prop({ type: Types.ObjectId, ref: 'CurriculumSource', required: true })
  sourceId: Types.ObjectId;

  @Prop({ required: true, trim: true, uppercase: true })
  sourceCode: string;

  @Prop({ required: true, trim: true })
  sourceVersion: string;

  @Prop({ trim: true })
  verificationStatus?: string;

  @Prop({ required: true, enum: ['ECED', 'BASIC', 'SECONDARY'] })
  educationLevel: string;

  @Prop({ required: true, min: 0, max: 12 })
  grade: number;

  @Prop({ default: true })
  isActive: boolean;

  @Prop({ type: Object, required: true })
  sourceLocation: { page?: number; section?: string; table?: string; note?: string };

  @Prop({ required: true, trim: true, uppercase: true })
  topicCode: string;
  @Prop({ required: true, trim: true, uppercase: true })
  unitCode: string;
  @Prop({ trim: true, uppercase: true })
  lessonCode?: string;
  @Prop({ required: true, trim: true, uppercase: true })
  subjectCode: string;
  @Prop({ required: true, min: 1 })
  topicNumber: number;
  @Prop({ required: true, trim: true })
  title: string;
  @Prop({ trim: true })
  titleNe?: string;
  @Prop({ trim: true })
  contentDescription?: string;
  @Prop({ min: 0 })
  learningHours?: number;
  @Prop({ type: [String], default: [] })
  keywords: string[];
}
export const CdcCurriculumTopicSchema = SchemaFactory.createForClass(CdcCurriculumTopic);
skipSchoolTenant(CdcCurriculumTopicSchema);
CdcCurriculumTopicSchema.index({ topicCode: 1 }, { unique: true });
CdcCurriculumTopicSchema.index({ educationLevel: 1, grade: 1, subjectCode: 1, unitCode: 1, lessonCode: 1, topicNumber: 1 });
