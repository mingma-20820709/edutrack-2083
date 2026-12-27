import { Schema } from 'mongoose';

export const CDC_COLLECTIONS = [
  'cdc_curriculum_frameworks','cdc_curriculum_versions','cdc_education_levels',
  'cdc_grades','cdc_programmes','cdc_subjects','cdc_curriculum_subjects',
  'cdc_workload_rules','cdc_subject_workloads','cdc_textbooks',
  'cdc_textbook_editions','cdc_content_nodes','cdc_learning_outcomes','cdc_sources',
] as const;

export const CdcRecordSchema = new Schema({
  code: { type: String, required: true, trim: true },
  datasetCode: { type: String, required: true, trim: true },
  datasetVersion: { type: String, required: true, trim: true },
  verificationStatus: { type: String, enum: ['verified','needs_review','draft'], default: 'draft' },
  sourceCodes: { type: [String], default: [] },
  parentCode: { type: String, default: null },
  schoolId: { type: Schema.Types.ObjectId, default: null },
}, { strict: false, timestamps: true, versionKey: false });

CdcRecordSchema.index({ datasetCode: 1, datasetVersion: 1, code: 1 }, { unique: true });
