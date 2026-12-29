import mongoose from 'mongoose';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

type CdcCollectionName =
  | 'cdc_curriculum_frameworks'
  | 'cdc_curriculum_versions'
  | 'cdc_education_levels'
  | 'cdc_grades'
  | 'cdc_programmes'
  | 'cdc_subjects'
  | 'cdc_curriculum_subjects'
  | 'cdc_workload_rules'
  | 'cdc_subject_workloads'
  | 'cdc_textbooks'
  | 'cdc_textbook_editions'
  | 'cdc_content_nodes'
  | 'cdc_learning_outcomes';

type SeedRecord = {
  code: string;
  curriculumVersionCode?: string;
  parentCode?: string | null;
  verificationStatus: 'verified' | 'needs_review' | 'draft';
  sourceCodes: string[];
  [key: string]: unknown;
};

type Dataset = {
  formatVersion: 1;
  datasetCode: string;
  datasetVersion: string;
  status: 'draft' | 'verified';
  generatedAt?: string;
  sources: Array<{
    code: string;
    title: string;
    publisher: string;
    url: string;
    publicationYear?: string | number;
    retrievedAt?: string;
  }>;
  collections: Record<CdcCollectionName, SeedRecord[]>;
};

const COLLECTIONS: CdcCollectionName[] = [
  'cdc_curriculum_frameworks',
  'cdc_curriculum_versions',
  'cdc_education_levels',
  'cdc_grades',
  'cdc_programmes',
  'cdc_subjects',
  'cdc_curriculum_subjects',
  'cdc_workload_rules',
  'cdc_subject_workloads',
  'cdc_textbooks',
  'cdc_textbook_editions',
  'cdc_content_nodes',
  'cdc_learning_outcomes',
];

const PARENT_REQUIRED: Partial<Record<CdcCollectionName, CdcCollectionName>> = {
  cdc_curriculum_versions: 'cdc_curriculum_frameworks',
  cdc_grades: 'cdc_education_levels',
  cdc_curriculum_subjects: 'cdc_subjects',
  cdc_subject_workloads: 'cdc_subjects',
  cdc_textbook_editions: 'cdc_textbooks',
};

const REFERENCE_FIELDS: Partial<Record<CdcCollectionName, Record<string, CdcCollectionName>>> = {
  cdc_programmes: { educationLevelCode: 'cdc_education_levels' },
  cdc_curriculum_subjects: { curriculumVersionCode: 'cdc_curriculum_versions', subjectCode: 'cdc_subjects' },
  cdc_workload_rules: { curriculumVersionCode: 'cdc_curriculum_versions', gradeCode: 'cdc_grades' },
  cdc_subject_workloads: { curriculumVersionCode: 'cdc_curriculum_versions', gradeCode: 'cdc_grades', subjectCode: 'cdc_subjects' },
  cdc_textbooks: { curriculumVersionCode: 'cdc_curriculum_versions', gradeCode: 'cdc_grades', subjectCode: 'cdc_subjects' },
  cdc_textbook_editions: { textbookCode: 'cdc_textbooks' },
  cdc_content_nodes: { curriculumVersionCode: 'cdc_curriculum_versions', gradeCode: 'cdc_grades', subjectCode: 'cdc_subjects', textbookCode: 'cdc_textbooks', curriculumSubjectCode: 'cdc_curriculum_subjects' },
  cdc_learning_outcomes: { curriculumVersionCode: 'cdc_curriculum_versions', gradeCode: 'cdc_grades', subjectCode: 'cdc_subjects', curriculumSubjectCode: 'cdc_curriculum_subjects' },
};

const REQUIRED_REFERENCES: Partial<Record<CdcCollectionName, string[]>> = {
  cdc_curriculum_subjects: ['curriculumVersionCode'],
  cdc_subject_workloads: ['curriculumVersionCode', 'gradeCode'],
  cdc_textbooks: ['gradeCode', 'subjectCode'],
};

function parseArgs() {
  const args = process.argv.slice(2);
  const mode = args.includes('--apply') ? 'apply' : args.includes('--dry-run') ? 'dry-run' : null;
  const datasetIndex = args.indexOf('--dataset');
  const datasetPath = datasetIndex >= 0 ? args[datasetIndex + 1] : undefined;
  if (!mode || (datasetIndex >= 0 && (!datasetPath || datasetPath.startsWith('--')))) {
    throw new Error(
      'Usage: npm run seed:cdc:master -- --dry-run [--strict] [--dataset <json-path>] | --apply [--dataset <json-path>]',
    );
  }
  return { mode, strict: args.includes('--strict'), datasetPath: resolve(datasetPath ?? 'src/database/seeds/data/cdc/master.dataset.json') };
}

function validateDataset(dataset: Dataset) {
  const errors: string[] = [];
  if (dataset.formatVersion !== 1) errors.push('Unsupported dataset formatVersion; expected 1.');
  if (!dataset.datasetCode?.trim()) errors.push('datasetCode is required.');
  if (!dataset.datasetVersion?.trim()) errors.push('datasetVersion is required.');
  if (!Array.isArray(dataset.sources) || dataset.sources.length === 0) errors.push('At least one CDC source record is required.');

  for (const name of COLLECTIONS) {
    const rows = dataset.collections?.[name];
    if (!Array.isArray(rows)) {
      errors.push(`Missing collection array: ${name}`);
      continue;
    }
    const seen = new Set<string>();
    for (const row of rows) {
      if (!row.code?.trim()) {
        errors.push(`${name}: every record needs a stable code.`);
        continue;
      }
      const key = `${row.curriculumVersionCode ?? 'GLOBAL'}::${row.code}`;
      if (seen.has(key)) errors.push(`${name}: duplicate natural key ${key}.`);
      seen.add(key);
      if (!Array.isArray(row.sourceCodes) || row.sourceCodes.length === 0) {
        errors.push(`${name}/${row.code}: sourceCodes must identify supporting CDC sources.`);
      }
      if (!['verified', 'needs_review', 'draft'].includes(row.verificationStatus)) {
        errors.push(`${name}/${row.code}: invalid verificationStatus.`);
      }
    }
  }

  const sourceCodes = new Set((dataset.sources ?? []).map((source) => source.code));
  for (const name of COLLECTIONS) {
    for (const row of dataset.collections?.[name] ?? []) {
      for (const sourceCode of row.sourceCodes ?? []) {
        if (!sourceCodes.has(sourceCode)) errors.push(`${name}/${row.code}: unknown sourceCode ${sourceCode}.`);
      }
    }
  }

  const codesByCollection = new Map<CdcCollectionName, Set<string>>();
  for (const name of COLLECTIONS) {
    codesByCollection.set(name, new Set((dataset.collections?.[name] ?? []).map((row) => row.code)));
  }
  for (const [childName, parentName] of Object.entries(PARENT_REQUIRED) as Array<[CdcCollectionName, CdcCollectionName]>) {
    for (const row of dataset.collections?.[childName] ?? []) {
      if (!row.parentCode || !codesByCollection.get(parentName)?.has(row.parentCode)) {
        errors.push(`${childName}/${row.code}: parentCode must reference an existing ${parentName} record.`);
      }
    }
  }

  for (const name of COLLECTIONS) {
    for (const row of dataset.collections?.[name] ?? []) {
      for (const field of REQUIRED_REFERENCES[name] ?? []) {
        const value = row[field];
        if (typeof value !== 'string' || !value.trim()) {
          errors.push(`${name}/${row.code}: ${field} is required.`);
        }
      }
      if (name === 'cdc_content_nodes') {
        const linkedSubjects = Array.isArray(row.curriculumSubjectCodes) ? row.curriculumSubjectCodes : [];
        if (!row.textbookCode && !row.curriculumSubjectCode && linkedSubjects.length === 0) {
          errors.push(`cdc_content_nodes/${row.code}: textbookCode, curriculumSubjectCode or curriculumSubjectCodes is required.`);
        }
        for (const subjectLinkCode of linkedSubjects) {
          if (typeof subjectLinkCode !== 'string' || !codesByCollection.get('cdc_curriculum_subjects')?.has(subjectLinkCode)) {
            errors.push(`cdc_content_nodes/${row.code}: curriculumSubjectCodes must reference existing cdc_curriculum_subjects records.`);
          }
        }
      }
      for (const [field, targetCollection] of Object.entries(REFERENCE_FIELDS[name] ?? {})) {
        const value = row[field];
        if (value === undefined || value === null || value === '') continue;
        if (typeof value !== 'string' || !codesByCollection.get(targetCollection)?.has(value)) {
          errors.push(`${name}/${row.code}: ${field} must reference an existing ${targetCollection} record.`);
        }
      }
    }
  }

  const contentNodeCodes = codesByCollection.get('cdc_content_nodes');
  for (const row of dataset.collections?.cdc_content_nodes ?? []) {
    if (row.parentCode && !contentNodeCodes?.has(row.parentCode)) {
      errors.push(`cdc_content_nodes/${row.code}: parentCode must reference another content node in this dataset version.`);
    }
  }

  if (dataset.status !== 'verified') {
    errors.push('Dataset status is draft. It may be dry-run inspected but cannot be applied.');
  }
  for (const name of COLLECTIONS) {
    const unverified = (dataset.collections?.[name] ?? []).filter((row) => row.verificationStatus !== 'verified');
    if (unverified.length) errors.push(`${name}: ${unverified.length} record(s) are not verified.`);
  }
  return errors;
}

const CATALOGUE_COLLECTIONS: CdcCollectionName[] = [
  'cdc_curriculum_frameworks',
  'cdc_curriculum_versions',
  'cdc_education_levels',
  'cdc_grades',
  'cdc_programmes',
  'cdc_subjects',
];

async function upsertCatalogue(db: NonNullable<typeof mongoose.connection.db>, dataset: Dataset, now: Date) {
  const rows = CATALOGUE_COLLECTIONS.flatMap((entityType) =>
    (dataset.collections[entityType] ?? []).map((row) => ({
      identityKey: `${entityType}:${row.code}`,
      entityType,
      code: row.code,
      title: row.title ?? row.code,
      titleNe: row.titleNe,
      parentCode: row.parentCode ?? null,
      sourceDataset: { datasetCode: dataset.datasetCode, datasetVersion: dataset.datasetVersion },
      variant: {
        datasetCode: dataset.datasetCode,
        datasetVersion: dataset.datasetVersion,
        title: row.title ?? row.code,
        titleNe: row.titleNe,
        parentCode: row.parentCode ?? null,
        sourceCodes: row.sourceCodes,
      },
    })),
  );

  if (rows.length) {
    await db.collection('cdc_catalogue_records').bulkWrite(rows.map((row) => ({
      updateOne: {
        filter: { identityKey: row.identityKey },
        update: {
          $setOnInsert: {
            identityKey: row.identityKey,
            entityType: row.entityType,
            code: row.code,
            title: row.title,
            titleNe: row.titleNe,
            parentCode: row.parentCode,
            createdAt: now,
          },
          $addToSet: {
            sourceDatasets: row.sourceDataset,
            variants: row.variant,
          },
          $set: { updatedAt: now },
        },
        upsert: true,
      },
    })), { ordered: false });
  }
  await db.collection('cdc_catalogue_records').createIndex(
    { identityKey: 1 },
    { unique: true, name: 'cdc_catalogue_identity_unique' },
  );
  await db.collection('cdc_catalogue_records').createIndex(
    { entityType: 1, code: 1 },
    { name: 'cdc_catalogue_type_code' },
  );
}

async function main() {
  const { mode, strict, datasetPath } = parseArgs();
  const raw = await readFile(datasetPath, 'utf8');
  const dataset = JSON.parse(raw) as Dataset;
  const errors = validateDataset(dataset);

  const counts = COLLECTIONS.map((name) => ({
    collection: name,
    planned: dataset.collections[name]?.length ?? 0,
  }));
  console.log(JSON.stringify({
    mode,
    dataset: dataset.datasetCode,
    version: dataset.datasetVersion,
    status: dataset.status,
    sourceDocuments: dataset.sources?.length ?? 0,
    totals: counts.reduce((sum, row) => sum + row.planned, 0),
    collections: counts,
    validationErrors: errors,
    strictValidation: strict,
    safety: 'Upsert only. No collection drops, deletes, truncation, or writes to school-owned collections.',
  }, null, 2));

  if (errors.length) {
    if (mode === 'apply' || strict) throw new Error('CDC dataset failed validation; no records were written.');
    return;
  }
  if (mode === 'dry-run') return;
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is not configured.');

  await mongoose.connect(process.env.MONGODB_URI);
  try {
    const db = mongoose.connection.db;
    if (!db) throw new Error('Database connection was not established.');
    const now = new Date();
    await upsertCatalogue(db, dataset, now);

    const sourceRows = dataset.sources.map((source) => ({
      ...source,
      datasetCode: dataset.datasetCode,
      datasetVersion: dataset.datasetVersion,
      updatedAt: now,
    }));
    if (sourceRows.length) {
      await db.collection('cdc_sources').bulkWrite(sourceRows.map((row) => ({
        updateOne: {
          filter: { code: row.code, datasetCode: row.datasetCode, datasetVersion: row.datasetVersion },
          update: { $set: row, $setOnInsert: { createdAt: now } },
          upsert: true,
        },
      })), { ordered: false });
    }

    for (const name of COLLECTIONS) {
      const rows = dataset.collections[name] ?? [];
      if (!rows.length) continue;
      await db.collection(name).bulkWrite(rows.map((row) => {
        const document = {
          ...row,
          datasetCode: dataset.datasetCode,
          datasetVersion: dataset.datasetVersion,
          updatedAt: now,
        };
        return {
          updateOne: {
            filter: {
              code: row.code,
              datasetCode: dataset.datasetCode,
              datasetVersion: dataset.datasetVersion,
            },
            update: { $set: document, $setOnInsert: { createdAt: now } },
            upsert: true,
          },
        };
      }), { ordered: false });
      await db.collection(name).createIndex(
        { datasetCode: 1, datasetVersion: 1, code: 1 },
        { unique: true, name: 'cdc_dataset_version_code_unique' },
      );
    }
    await db.collection('cdc_sources').createIndex(
      { datasetCode: 1, datasetVersion: 1, code: 1 },
      { unique: true, name: 'cdc_source_dataset_version_code_unique' },
    );
    console.log('CDC master dataset applied successfully. Existing versions and school data were preserved.');
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((error: unknown) => {
  console.error('CDC master seed failed:', error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
