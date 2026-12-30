import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { skipSchoolTenant } from '../../schools/school-tenant.plugin.js';

export enum ActivityType {
  PRACTICAL = 'practical',
  PROJECT = 'project',
  CASE_STUDY = 'case_study',
  FIELD_STUDY = 'field_study',
  SURVEY = 'survey',
  RESEARCH = 'research',
  MODEL = 'model_construction',
  DEMONSTRATION = 'demonstration',
  PRESENTATION = 'presentation',
  PORTFOLIO = 'portfolio',
  VIVA = 'viva',
  COMMUNITY = 'community_work',
  CREATIVE = 'creative_work',
}

export enum ActivityAuthority {
  PRESCRIBED = 'prescribed',
  SUGGESTED = 'suggested',
  GUIDANCE_EXAMPLE = 'guidance_example',
}

@Schema({ timestamps: true, collection: 'cdc_curriculum_sources' })
export class CurriculumSource {
  @Prop({ required: true, unique: true, trim: true, uppercase: true })
  sourceCode: string;

  @Prop({ required: true, trim: true })
  title: string;

  @Prop({ trim: true })
  titleNe?: string;

  @Prop({ required: true, default: 'Curriculum Development Centre, Government of Nepal' })
  issuingAuthority: string;

  @Prop({ required: true, trim: true })
  documentType: string;

  @Prop({ trim: true })
  curriculumVersion?: string;

  @Prop({ min: 2000, max: 2200 })
  publishedYearBs?: number;

  @Prop({ required: true, trim: true })
  officialUrl: string;

  @Prop({ required: true, enum: ['document_verified', 'official_listing_only', 'pending_full_text'] })
  verificationStatus: string;

  @Prop({ trim: true })
  verificationNote?: string;

  @Prop({ trim: true })
  sourceDocumentReference?: string;

  @Prop({ default: true })
  isActive: boolean;
}
export const CurriculumSourceSchema = SchemaFactory.createForClass(CurriculumSource);
skipSchoolTenant(CurriculumSourceSchema);

@Schema({ timestamps: true, collection: 'cdc_learning_activities' })
export class LearningActivity {
  @Prop({ required: true, unique: true, trim: true, uppercase: true })
  activityCode: string;

  @Prop({ type: Types.ObjectId, ref: CurriculumSource.name, required: true })
  sourceId: Types.ObjectId;

  @Prop({ required: true, trim: true })
  sourceCode: string;

  @Prop({ required: true, trim: true })
  sourceVersion: string;

  @Prop({ required: true, enum: ['ECED', 'BASIC', 'SECONDARY'] })
  educationLevel: string;

  @Prop({ type: [Number], required: true })
  grades: number[];

  @Prop({ trim: true })
  subjectCode?: string;

  @Prop({ trim: true })
  subjectName?: string;

  @Prop({ trim: true })
  unitTitle?: string;

  @Prop({ trim: true })
  lessonTitle?: string;

  @Prop({ type: String, required: true, enum: Object.values(ActivityType) })
  activityType: ActivityType;

  @Prop({ type: String, required: true, enum: Object.values(ActivityAuthority) })
  authority: ActivityAuthority;

  @Prop({ required: true, trim: true })
  title: string;

  @Prop({ trim: true })
  titleNe?: string;

  @Prop({ trim: true })
  description?: string;

  @Prop({ type: [String], default: [] })
  objectives: string[];

  @Prop({ type: [String], default: [] })
  materials: string[];

  @Prop({ type: [String], default: [] })
  safetyInstructions: string[];

  @Prop({ type: [String], default: [] })
  procedure: string[];

  @Prop({ type: [String], default: [] })
  expectedOutputs: string[];

  @Prop({ type: [String], default: [] })
  evidenceRequired: string[];

  @Prop({ min: 0 })
  suggestedDurationHours?: number;

  @Prop({ trim: true })
  workingHoursBasis?: string;

  @Prop({ type: Object, required: true })
  sourceLocation: { page?: number; section?: string; table?: string; note?: string };

  @Prop({ trim: true })
  assessmentSchemeCode?: string;

  @Prop({ default: true })
  isActive: boolean;
}
export const LearningActivitySchema = SchemaFactory.createForClass(LearningActivity);
skipSchoolTenant(LearningActivitySchema);
LearningActivitySchema.index({ educationLevel: 1, grades: 1, subjectCode: 1, activityType: 1 });


@Schema({ timestamps: true, collection: 'cdc_learning_outcomes' })
export class LearningOutcome {
  @Prop({ required: true, unique: true, trim: true, uppercase: true })
  outcomeCode: string;

  @Prop({ type: Types.ObjectId, ref: CurriculumSource.name, required: true })
  sourceId: Types.ObjectId;

  @Prop({ required: true, trim: true })
  sourceCode: string;

  @Prop({ required: true, trim: true })
  sourceVersion: string;

  @Prop({ required: true, min: 0, max: 12 })
  grade: number;

  @Prop({ enum: ['ECED', 'BASIC', 'SECONDARY'] })
  educationLevel?: string;

  @Prop({ trim: true })
  outcomeText?: string;

  @Prop({ trim: true })
  outcomeTextNe?: string;

  @Prop({ required: true, trim: true })
  subjectCode: string;

  @Prop({ required: true, trim: true })
  subjectName: string;

  @Prop({ trim: true })
  unitTitle?: string;

  @Prop({ trim: true })
  themeTitle?: string;

  @Prop({ trim: true })
  skillArea?: string;

  @Prop({ required: true, trim: true })
  indicator: string;

  @Prop({ type: [String], default: [] })
  suggestedAssessmentTasks: string[];

  @Prop({ type: [String], default: [] })
  suggestedAssessmentTools: string[];

  @Prop({ type: Object, required: true })
  sourceLocation: { pdfPage?: number; printedPage?: number; section?: string };

  @Prop({ default: true })
  isActive: boolean;
}
export const LearningOutcomeSchema = SchemaFactory.createForClass(LearningOutcome);
skipSchoolTenant(LearningOutcomeSchema);
LearningOutcomeSchema.index({ grade: 1, subjectCode: 1, themeTitle: 1, skillArea: 1 });

@Schema({ timestamps: true, collection: 'cdc_assessment_schemes' })
export class AssessmentScheme {
  @Prop({ required: true, unique: true, trim: true, uppercase: true })
  schemeCode: string;

  @Prop({ type: Types.ObjectId, ref: CurriculumSource.name, required: true })
  sourceId: Types.ObjectId;

  @Prop({ required: true, trim: true })
  sourceCode: string;

  @Prop({ required: true, trim: true })
  title: string;

  @Prop({ required: true, type: [Number] })
  grades: number[];

  @Prop({ trim: true })
  subjectCode?: string;

  @Prop({ required: true, enum: ['subject_specific', 'stream_specific', 'general_guidance'] })
  applicability: string;

  @Prop({ min: 0, required: true })
  internalTotal: number;

  @Prop({ min: 0, required: true })
  externalTotal: number;

  @Prop({ type: [Object], default: [] })
  components: Array<{ code: string; title: string; titleNe?: string; marks: number; category: string; calculation?: string }>;

  @Prop({ trim: true })
  calculationRule?: string;

  @Prop({ type: Object, required: true })
  sourceLocation: { page?: number; section?: string; note?: string };

  @Prop({ default: true })
  isActive: boolean;
}
export const AssessmentSchemeSchema = SchemaFactory.createForClass(AssessmentScheme);
skipSchoolTenant(AssessmentSchemeSchema);

@Schema({ timestamps: true, collection: 'cdc_assessment_rubrics' })
export class AssessmentRubric {
  @Prop({ required: true, unique: true, trim: true, uppercase: true })
  rubricCode: string;

  @Prop({ type: Types.ObjectId, ref: CurriculumSource.name, required: true })
  sourceId: Types.ObjectId;

  @Prop({ required: true, trim: true })
  sourceCode: string;

  @Prop({ required: true, trim: true })
  title: string;

  @Prop({ required: true, enum: ['practical', 'project', 'case_study', 'research', 'presentation'] })
  activityType: string;

  @Prop({ type: [Number], required: true })
  grades: number[];

  @Prop({ trim: true })
  subjectCode?: string;

  @Prop({ required: true, min: 0 })
  rawMaximum: number;

  @Prop({ required: true, min: 0 })
  reportedMaximum: number;

  @Prop({ default: 1, min: 0 })
  conversionMultiplier: number;

  @Prop({ type: [Object], default: [] })
  criteria: Array<{ code: string; title: string; maximum: number; reportedMaximum?: number; descriptors: Array<{ level: number; description: string; marks: number }> }>;

  @Prop({ type: Object, required: true })
  sourceLocation: { page?: number; section?: string };

  @Prop({ default: true })
  isActive: boolean;
}
export const AssessmentRubricSchema = SchemaFactory.createForClass(AssessmentRubric);
skipSchoolTenant(AssessmentRubricSchema);


@Schema({ timestamps: true, collection: 'cdc_assessment_methods' })
export class AssessmentMethod {
  @Prop({ required: true, unique: true, trim: true, uppercase: true })
  methodCode: string;

  @Prop({ type: Types.ObjectId, ref: CurriculumSource.name, required: true })
  sourceId: Types.ObjectId;

  @Prop({ required: true, trim: true })
  sourceCode: string;

  @Prop({ required: true, trim: true })
  title: string;

  @Prop({ trim: true })
  titleNe?: string;

  @Prop({ required: true, enum: ['formative', 'summative', 'both'] })
  assessmentPurpose: string;

  @Prop({ required: true, trim: true })
  methodType: string;

  @Prop({ type: [Number], required: true })
  grades: number[];

  @Prop({ trim: true })
  description?: string;

  @Prop({ type: [String], default: [] })
  implementationSteps: string[];

  @Prop({ type: [String], default: [] })
  evidenceTypes: string[];

  @Prop({ type: Object })
  recordTemplate?: Record<string, unknown>;

  @Prop({ type: Object, required: true })
  sourceLocation: { page?: number; section?: string };

  @Prop({ default: true })
  isActive: boolean;
}
export const AssessmentMethodSchema = SchemaFactory.createForClass(AssessmentMethod);
skipSchoolTenant(AssessmentMethodSchema);

@Schema({ timestamps: true, collection: 'cdc_assessment_scales' })
export class AssessmentScale {
  @Prop({ required: true, unique: true, trim: true, uppercase: true })
  scaleCode: string;

  @Prop({ type: Types.ObjectId, ref: CurriculumSource.name, required: true })
  sourceId: Types.ObjectId;

  @Prop({ required: true, trim: true })
  sourceCode: string;

  @Prop({ required: true, trim: true })
  title: string;

  @Prop({ type: [Number], required: true })
  grades: number[];

  @Prop({ required: true, enum: ['learning_outcome_level', 'percentage_grade'] })
  scaleType: string;

  @Prop({ type: [Object], default: [] })
  levels: Array<{ level?: number; minPercent?: number; maxPercent?: number; grade?: string; gpa?: number; title?: string; description?: string }>;

  @Prop({ trim: true })
  calculationRule?: string;

  @Prop({ type: Object, required: true })
  sourceLocation: { page?: number; section?: string };

  @Prop({ default: true })
  isActive: boolean;
}
export const AssessmentScaleSchema = SchemaFactory.createForClass(AssessmentScale);
skipSchoolTenant(AssessmentScaleSchema);

/**
 * A learning outcome can have multiple independently traceable indicators.
 * The legacy LearningOutcome.indicator field is retained for compatibility
 * while existing source records are migrated into this collection.
 */
@Schema({ timestamps: true, collection: 'cdc_learning_indicators' })
export class LearningIndicator {
  @Prop({ required: true, trim: true, uppercase: true })
  indicatorCode: string;

  @Prop({ type: Types.ObjectId, ref: LearningOutcome.name, required: true, index: true })
  outcomeId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: CurriculumSource.name, required: true })
  sourceId: Types.ObjectId;

  @Prop({ required: true, trim: true })
  sourceCode: string;

  @Prop({ required: true, trim: true })
  sourceVersion: string;

  @Prop({ required: true, enum: ['ECED', 'BASIC', 'SECONDARY'] })
  educationLevel: string;

  @Prop({ required: true, min: 0, max: 12 })
  grade: number;

  @Prop({ required: true, min: 1 })
  order: number;

  @Prop({ required: true, trim: true })
  statement: string;

  @Prop({ trim: true })
  statementNe?: string;

  @Prop({ type: Object, required: true })
  sourceLocation: { pdfPage?: number; printedPage?: number; section?: string; table?: string };

  @Prop({ trim: true, default: 'pending_review' })
  verificationStatus: string;

  @Prop({ default: true })
  isActive: boolean;
}
export const LearningIndicatorSchema = SchemaFactory.createForClass(LearningIndicator);
skipSchoolTenant(LearningIndicatorSchema);
LearningIndicatorSchema.index({ sourceCode: 1, sourceVersion: 1, indicatorCode: 1 }, { unique: true });
LearningIndicatorSchema.index({ outcomeId: 1, order: 1 }, { unique: true });
