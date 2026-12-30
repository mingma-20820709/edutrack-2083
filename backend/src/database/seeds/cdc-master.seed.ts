import mongoose from 'mongoose';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { getSourceProvenanceReadiness } from './cdc-master.audit-utils.js';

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

type SourceRegister = { sources: Array<{ code: string; verificationStatus?: string; [key: string]: unknown }> };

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
  const modes = args.filter((arg) => arg === '--apply' || arg === '--dry-run');
  const datasetIndex = args.indexOf('--dataset');
  const confirmIndex = args.indexOf('--confirm-dataset-code');
  const datasetPath = datasetIndex >= 0 ? args[datasetIndex + 1] : undefined;
  const confirmDatasetCode = confirmIndex >= 0 ? args[confirmIndex + 1] : undefined;

  if (modes.length !== 1 || (datasetIndex >= 0 && (!datasetPath || datasetPath.startsWith('--'))) ||
      (confirmIndex >= 0 && (!confirmDatasetCode || confirmDatasetCode.startsWith('--')))) {
    throw new Error(
      'Usage: npm run seed:cdc:master -- --dry-run [--strict] [--strict-provenance] --dataset <json-path> | --apply --dataset <json-path> --confirm-dataset-code <datasetCode>',
    );
  }
  const mode = modes[0] === '--apply' ? 'apply' : 'dry-run';
  if (mode === 'apply' && (!datasetPath || !confirmDatasetCode)) {
    throw new Error('Apply requires an explicit --dataset path and matching --confirm-dataset-code.');
  }
  return {
    mode,
    strict: args.includes('--strict'),
    strictProvenance: args.includes('--strict-provenance'),
    datasetPath: resolve(datasetPath ?? 'src/database/seeds/data/cdc/master.dataset.json'),
    confirmDatasetCode,
  };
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
  const { mode, strict, strictProvenance, datasetPath, confirmDatasetCode } = parseArgs();
  const raw = await readFile(datasetPath, 'utf8');
  const dataset = JSON.parse(raw) as Dataset;
  const sourceRegister = JSON.parse(
    await readFile(resolve('src/database/seeds/data/cdc/source-register.json'), 'utf8'),
  ) as SourceRegister;
  const errors = validateDataset(dataset);
  const datasetSourceCodes = (dataset.sources ?? []).map((source) => source.code).filter(Boolean);
  const referencedSourceCodes = COLLECTIONS.flatMap((name) =>
    (dataset.collections?.[name] ?? []).flatMap((row) => row.sourceCodes ?? []),
  );
  const provenance = getSourceProvenanceReadiness({
    datasetSourceCodes,
    referencedSourceCodes,
    registeredSources: sourceRegister.sources ?? [],
  });
  const provenanceErrors = [
    ...provenance.missingFromRegister.map((code) => `Source code is missing from source-register.json: ${code}`),
    ...provenance.nonVerifiedRegisteredSources.map((code) =>
      `Source code is not content-verified in source-register.json: ${code}`),
  ];
  const datasetContentHash = createHash('sha256').update(raw).digest('hex');
  const counts = COLLECTIONS.map((name) => ({
    collection: name,
    planned: dataset.collections[name]?.length ?? 0,
  }));
  const totals = counts.reduce((sum, row) => sum + row.planned, 0);

  if (mode === 'apply' && confirmDatasetCode !== dataset.datasetCode) {
    throw new Error(
      `Confirmation mismatch: --confirm-dataset-code must exactly match datasetCode "${dataset.datasetCode}". No records were written.`,
    );
  }

  console.log(JSON.stringify({
    mode,
    dataset: dataset.datasetCode,
    version: dataset.datasetVersion,
    status: dataset.status,
    datasetContentHash,
    sourceDocuments: dataset.sources?.length ?? 0,
    sourceProvenance: {
      eligible: provenance.provenanceEligible,
      missingFromRegister: provenance.missingFromRegister,
      nonVerifiedRegisteredSources: provenance.nonVerifiedRegisteredSources,
    },
    totals,
    collections: counts,
    validationErrors: errors,
    provenanceErrors,
    strictValidation: strict,
    strictSourceProvenance: strictProvenance,
    safety: 'Explicit dataset confirmation; verified source provenance required; upsert only; import manifest and count reconciliation; no collection drops, deletes, truncation, or school-owned writes.',
  }, null, 2));

  if ((errors.length && (mode === 'apply' || strict)) ||
      (mode === 'apply' && !provenance.provenanceEligible) ||
      (strictProvenance && provenanceErrors.length > 0)) {
    throw new Error('CDC dataset preflight failed; no records were written.');
  }
  if (mode === 'dry-run') return;
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is not configured.');

  await mongoose.connect(process.env.MONGODB_URI);
  const db = mongoose.connection.db;
  if (!db) {
    await mongoose.disconnect();
    throw new Error('Database connection was not established.');
  }

  const importHistory = db.collection('cdc_dataset_imports');
  const now = new Date();
  const filter = { datasetCode: dataset.datasetCode, datasetVersion: dataset.datasetVersion };
  const plannedCounts = Object.fromEntries(counts.map((row) => [row.collection, row.planned]));
  const expectedSourceCount = dataset.sources.length;
  let manifestStarted = false;

  const readActualCounts = async () => {
    const actual: Record<string, number> = {};
    for (const name of COLLECTIONS) {
      actual[name] = await db.collection(name).countDocuments(filter);
      actual[`${name}HashMatched`] = await db.collection(name).countDocuments({
        ...filter,
        datasetContentHash,
      });
    }
    actual.cdc_sources = await db.collection('cdc_sources').countDocuments(filter);
    actual.cdc_sourcesHashMatched = await db.collection('cdc_sources').countDocuments({
      ...filter,
      datasetContentHash,
    });
    return actual;
  };

  try {
    await importHistory.createIndex(
      { datasetCode: 1, datasetVersion: 1 },
      { unique: true, name: 'cdc_dataset_import_identity_unique' },
    );
    const existingManifest = await importHistory.findOne(filter);
    const existingCounts = await readActualCounts();
    const existingRecordCount = Object.values(existingCounts).reduce((sum, count) => sum + count, 0);

    if (existingManifest && existingManifest.contentHash !== datasetContentHash) {
      throw new Error('This dataset version already has an import manifest with a different content hash. Create a new datasetVersion; existing versions are immutable.');
    }
    if (!existingManifest && existingRecordCount > 0) {
      throw new Error('Records for this dataset/version already exist without an import manifest. Stop for manual reconciliation; no records were written.');
    }
    if (existingManifest?.status === 'running') {
      throw new Error('An import manifest is already marked running. Check the previous process before retrying.');
    }
    if (existingManifest?.status === 'completed') {
      const matches = COLLECTIONS.every((name) =>
        existingCounts[name] === plannedCounts[name] &&
        existingCounts[`${name}HashMatched`] === plannedCounts[name]) &&
        existingCounts.cdc_sources === expectedSourceCount &&
        existingCounts.cdc_sourcesHashMatched === expectedSourceCount;
      if (matches) {
        console.log(JSON.stringify({
          result: 'already-imported-and-reconciled',
          dataset: dataset.datasetCode,
          version: dataset.datasetVersion,
          contentHash: datasetContentHash,
          actualCounts: existingCounts,
          note: 'No database writes were needed.',
        }, null, 2));
        return;
      }
    }

    if (existingManifest) {
      await importHistory.updateOne(filter, {
        $set: { status: 'running', startedAt: now, lastAttemptAt: now, lastError: null },
      });
    } else {
      await importHistory.insertOne({
        ...filter,
        contentHash: datasetContentHash,
        status: 'running',
        startedAt: now,
        createdAt: now,
        sourceCodes: [...new Set(datasetSourceCodes)].sort(),
        plannedCounts,
        plannedSourceCount: expectedSourceCount,
      });
    }
    manifestStarted = true;

    await db.collection('cdc_catalogue_records').createIndex(
      { identityKey: 1 },
      { unique: true, name: 'cdc_catalogue_identity_unique' },
    );
    await db.collection('cdc_catalogue_records').createIndex(
      { entityType: 1, code: 1 },
      { name: 'cdc_catalogue_type_code' },
    );
    for (const name of COLLECTIONS) {
      await db.collection(name).createIndex(
        { datasetCode: 1, datasetVersion: 1, code: 1 },
        { unique: true, name: 'cdc_dataset_version_code_unique' },
      );
    }
    await db.collection('cdc_sources').createIndex(
      { datasetCode: 1, datasetVersion: 1, code: 1 },
      { unique: true, name: 'cdc_source_dataset_version_code_unique' },
    );

    await upsertCatalogue(db, dataset, now);
    const sourceRegisterByCode = new Map(sourceRegister.sources.map((source) => [source.code, source]));
    const sourceRows = dataset.sources.map((source) => ({
      ...source,
      sourceRegisterVerificationStatus: sourceRegisterByCode.get(source.code)?.verificationStatus,
      datasetCode: dataset.datasetCode,
      datasetVersion: dataset.datasetVersion,
      datasetContentHash,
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
          datasetContentHash,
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
    }

    const actualCounts = await readActualCounts();
    const mismatches = [
      ...COLLECTIONS.flatMap((name) => [
        ...(actualCounts[name] !== plannedCounts[name]
          ? [`${name}: expected ${plannedCounts[name]}, found ${actualCounts[name]}`]
          : []),
        ...(actualCounts[`${name}HashMatched`] !== plannedCounts[name]
          ? [`${name}: expected ${plannedCounts[name]} records with the current dataset hash, found ${actualCounts[`${name}HashMatched`]}`]
          : []),
      ]),
      ...(actualCounts.cdc_sources !== expectedSourceCount
        ? [`cdc_sources: expected ${expectedSourceCount}, found ${actualCounts.cdc_sources}`]
        : []),
      ...(actualCounts.cdc_sourcesHashMatched !== expectedSourceCount
        ? [`cdc_sources: expected ${expectedSourceCount} records with the current dataset hash, found ${actualCounts.cdc_sourcesHashMatched}`]
        : []),
    ];
    if (mismatches.length) throw new Error(`Post-import reconciliation failed: ${mismatches.join('; ')}`);

    await importHistory.updateOne(filter, {
      $set: {
        status: 'completed',
        completedAt: new Date(),
        actualCounts,
        totalRecords: totals,
        sourceCount: actualCounts.cdc_sources,
        lastError: null,
      },
    });
    console.log(JSON.stringify({
      result: 'imported-and-reconciled',
      dataset: dataset.datasetCode,
      version: dataset.datasetVersion,
      contentHash: datasetContentHash,
      actualCounts,
      importHistoryCollection: 'cdc_dataset_imports',
      safety: 'All expected dataset/version record counts reconciled. Existing versions and school data were preserved.',
    }, null, 2));
  } catch (error) {
    if (manifestStarted) {
      await importHistory.updateOne(filter, {
        $set: {
          status: 'failed',
          failedAt: new Date(),
          lastError: error instanceof Error ? error.message : String(error),
        },
      }).catch(() => undefined);
    }
    throw error;
  } finally {
    await mongoose.disconnect();
  }
}
main().catch((error: unknown) => {
  console.error('CDC master seed failed:', error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
