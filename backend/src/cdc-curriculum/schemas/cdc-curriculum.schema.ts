import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { skipSchoolTenant } from '../../schools/school-tenant.plugin.js';

@Schema({ timestamps: true, collection: 'cdc_curriculum_subject_hierarchy' })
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

/**
 * Cross-cutting CDC structures. These are separate collections because domains,
 * competencies and integrated themes do not always form a single linear tree.
 */
@Schema({ timestamps: true, collection: 'cdc_curriculum_domains' })
export class CdcCurriculumDomain {
  @Prop({ type: Types.ObjectId, ref: 'CurriculumSource', required: true }) sourceId: Types.ObjectId;
  @Prop({ required: true, trim: true, uppercase: true }) sourceCode: string;
  @Prop({ required: true, trim: true }) sourceVersion: string;
  @Prop({ required: true, enum: ['ECED', 'BASIC', 'SECONDARY'] }) educationLevel: string;
  @Prop({ required: true, min: 0, max: 12 }) grade: number;
  @Prop({ required: true, trim: true, uppercase: true }) domainCode: string;
  @Prop({ trim: true, uppercase: true }) parentDomainCode?: string;
  @Prop({ trim: true, uppercase: true }) subjectCode?: string;
  @Prop({ required: true, trim: true }) title: string;
  @Prop({ trim: true }) titleNe?: string;
  @Prop({ trim: true }) description?: string;
  @Prop({ trim: true }) descriptionNe?: string;
  @Prop({ type: Object, required: true }) sourceLocation: { page?: number; section?: string; table?: string; note?: string };
  @Prop({ trim: true, default: 'pending_review' }) verificationStatus: string;
  @Prop({ default: true }) isActive: boolean;
}
export const CdcCurriculumDomainSchema = SchemaFactory.createForClass(CdcCurriculumDomain);
skipSchoolTenant(CdcCurriculumDomainSchema);
CdcCurriculumDomainSchema.index({ sourceCode: 1, sourceVersion: 1, domainCode: 1 }, { unique: true });

@Schema({ timestamps: true, collection: 'cdc_curriculum_competencies' })
export class CdcCurriculumCompetency {
  @Prop({ type: Types.ObjectId, ref: 'CurriculumSource', required: true }) sourceId: Types.ObjectId;
  @Prop({ required: true, trim: true, uppercase: true }) sourceCode: string;
  @Prop({ required: true, trim: true }) sourceVersion: string;
  @Prop({ required: true, enum: ['ECED', 'BASIC', 'SECONDARY'] }) educationLevel: string;
  @Prop({ required: true, min: 0, max: 12 }) grade: number;
  @Prop({ required: true, trim: true, uppercase: true }) competencyCode: string;
  @Prop({ trim: true, uppercase: true }) domainCode?: string;
  @Prop({ trim: true, uppercase: true }) subjectCode?: string;
  @Prop({ required: true, trim: true }) statement: string;
  @Prop({ trim: true }) statementNe?: string;
  @Prop({ trim: true }) explanation?: string;
  @Prop({ trim: true }) explanationNe?: string;
  @Prop({ type: [String], default: [] }) relatedCompetencyCodes: string[];
  @Prop({ type: Object, required: true }) sourceLocation: { page?: number; section?: string; table?: string; note?: string };
  @Prop({ trim: true, default: 'pending_review' }) verificationStatus: string;
  @Prop({ default: true }) isActive: boolean;
}
export const CdcCurriculumCompetencySchema = SchemaFactory.createForClass(CdcCurriculumCompetency);
skipSchoolTenant(CdcCurriculumCompetencySchema);
CdcCurriculumCompetencySchema.index({ sourceCode: 1, sourceVersion: 1, competencyCode: 1 }, { unique: true });

@Schema({ timestamps: true, collection: 'cdc_curriculum_themes' })
export class CdcCurriculumTheme {
  @Prop({ type: Types.ObjectId, ref: 'CurriculumSource', required: true }) sourceId: Types.ObjectId;
  @Prop({ required: true, trim: true, uppercase: true }) sourceCode: string;
  @Prop({ required: true, trim: true }) sourceVersion: string;
  @Prop({ required: true, enum: ['ECED', 'BASIC', 'SECONDARY'] }) educationLevel: string;
  @Prop({ required: true, min: 0, max: 12 }) grade: number;
  @Prop({ required: true, trim: true, uppercase: true }) themeCode: string;
  @Prop({ trim: true, uppercase: true }) parentThemeCode?: string;
  @Prop({ trim: true, uppercase: true }) subjectCode?: string;
  @Prop({ required: true, trim: true }) title: string;
  @Prop({ trim: true }) titleNe?: string;
  @Prop({ trim: true }) description?: string;
  @Prop({ trim: true }) descriptionNe?: string;
  @Prop({ min: 1 }) order?: number;
  @Prop({ type: Object, required: true }) sourceLocation: { page?: number; section?: string; table?: string; note?: string };
  @Prop({ trim: true, default: 'pending_review' }) verificationStatus: string;
  @Prop({ default: true }) isActive: boolean;
}
export const CdcCurriculumThemeSchema = SchemaFactory.createForClass(CdcCurriculumTheme);
skipSchoolTenant(CdcCurriculumThemeSchema);
CdcCurriculumThemeSchema.index({ sourceCode: 1, sourceVersion: 1, themeCode: 1 }, { unique: true });
