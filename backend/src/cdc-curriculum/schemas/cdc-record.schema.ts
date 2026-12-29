import { Schema } from 'mongoose';

export const CDC_COLLECTIONS = [
  'cdc_curriculum_frameworks','cdc_curriculum_versions','cdc_education_levels',
  'cdc_grades','cdc_programmes','cdc_subjects','cdc_curriculum_subjects',
  'cdc_workload_rules','cdc_subject_workloads','cdc_textbooks',
  'cdc_textbook_editions','cdc_content_nodes','cdc_learning_outcomes','cdc_sources',
] as const;

const nonNegativeNumber = { type: Number, min: 0 };
const nonEmptyString = { type: String, trim: true };

export const CdcRecordSchema = new Schema({
  code: { type: String, required: true, trim: true },
  datasetCode: { type: String, required: true, trim: true },
  datasetVersion: { type: String, required: true, trim: true },
  title: nonEmptyString,
  titleNe: nonEmptyString,
  description: { type: String, trim: true },
  descriptionNe: { type: String, trim: true },
  verificationStatus: { type: String, enum: ['verified','needs_review','draft'], default: 'draft' },
  sourceCodes: { type: [String], default: [] },
  parentCode: { type: String, default: null, trim: true },
  curriculumVersionCode: nonEmptyString,
  educationLevelCode: nonEmptyString,
  gradeCode: nonEmptyString,
  programmeCode: nonEmptyString,
  curriculumScope: { type: String, enum: ['national', 'provincial', 'local', 'institutional', 'programme'] },
  jurisdictionLevel: { type: String, enum: ['country', 'province', 'district', 'municipality', 'institution'] },
  jurisdictionCode: nonEmptyString,
  jurisdictionName: nonEmptyString,
  curriculumTrack: { type: String, enum: ['general', 'technical_vocational', 'local', 'mother_tongue', 'sanskrit', 'gurukul', 'madarsa', 'gonpa', 'mundhum', 'special_education', 'eced', 'other'] },
  hierarchyProfile: { type: String, enum: ['eced_developmental', 'integrated_primary', 'subject_based', 'technical_vocational'] },
  stageKind: { type: String, enum: ['age_stage', 'grade', 'level', 'programme'] },
  subjectKind: { type: String, enum: ['learning_area', 'subject', 'integrated_programme', 'optional_subject'] },
  learningOutcomeType: { type: String, enum: ['competency', 'learning_outcome', 'indicator', 'performance_standard', 'assessment_outcome', 'skill_indicator'] },
  publicationStatus: { type: String, enum: ['draft', 'in_review', 'approved', 'published', 'superseded'], default: 'draft' },
  reviewNotes: { type: String, trim: true },
  reviewedAt: Date,
  reviewedBy: { type: Schema.Types.ObjectId, default: null },
  approvalStatus: { type: String, enum: ['approved', 'draft', 'test', 'pilot', 'superseded', 'historical', 'unknown'] },
  isNationallyApplicable: Boolean,
  languageCode: nonEmptyString,
  script: nonEmptyString,
  mediumOfInstruction: nonEmptyString,
  publicationDate: Date,
  subjectCode: nonEmptyString,
  curriculumSubjectCode: nonEmptyString,
  textbookCode: nonEmptyString,
  nodeType: nonEmptyString,
  order: nonNegativeNumber,
  allocatedHours: nonNegativeNumber,
  language: nonEmptyString,
  edition: nonEmptyString,
  publicationYear: Schema.Types.Mixed,
  publisher: nonEmptyString,
  url: nonEmptyString,
  sourcePage: nonEmptyString,
  sourceSection: nonEmptyString,
  creditHours: nonNegativeNumber,
  annualWorkingHours: nonNegativeNumber,
  calculatedAnnualWorkingHours: nonNegativeNumber,
  theoryHours: nonNegativeNumber,
  practicalHours: nonNegativeNumber,
  projectHours: nonNegativeNumber,
  weeklyPeriods: nonNegativeNumber,
  periodDurationMinutes: nonNegativeNumber,
  workloadBasis: { type: String, enum: ['official','calculated','not_applicable'] },
  effectiveFrom: Date,
  effectiveTo: Date,
  schoolId: { type: Schema.Types.ObjectId, default: null },
}, { strict: false, timestamps: true, versionKey: false });

CdcRecordSchema.index({ datasetCode: 1, datasetVersion: 1, code: 1 }, { unique: true });
CdcRecordSchema.index({ datasetCode: 1, datasetVersion: 1, gradeCode: 1, subjectCode: 1 });
CdcRecordSchema.index({ curriculumScope: 1, jurisdictionCode: 1, curriculumVersionCode: 1 });
CdcRecordSchema.index({ curriculumTrack: 1, programmeCode: 1, gradeCode: 1 });
CdcRecordSchema.index({ datasetCode: 1, datasetVersion: 1, textbookCode: 1, parentCode: 1 });
CdcRecordSchema.index({ curriculumVersionCode: 1, parentCode: 1, order: 1 });
CdcRecordSchema.index({ curriculumVersionCode: 1, gradeCode: 1, subjectCode: 1, learningOutcomeType: 1 });
