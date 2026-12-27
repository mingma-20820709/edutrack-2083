import { Schema } from 'mongoose';

export const CDC_COLLECTIONS = [
  'cdc_curriculum_frameworks','cdc_curriculum_versions','cdc_education_levels',
  'cdc_grades','cdc_programmes','cdc_subjects','cdc_curriculum_subjects',
  'cdc_workload_rules','cdc_subject_workloads','cdc_textbooks',
  'cdc_textbook_editions','cdc_content_nodes','cdc_learning_outcomes','cdc_sources',
  'cdc_catalogue_records',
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
CdcRecordSchema.index({ datasetCode: 1, datasetVersion: 1, textbookCode: 1, parentCode: 1 });
