import { readFile, readdir } from 'node:fs/promises';
import { basename, resolve } from 'node:path';

type Row = {
  code?: string;
  curriculumVersionCode?: string;
  parentCode?: string | null;
  sourceCodes?: string[];
  verificationStatus?: string;
  [key: string]: unknown;
};

type Dataset = {
  datasetCode?: string;
  datasetVersion?: string;
  status?: string;
  sources?: Array<{ code?: string }>;
  collections?: Record<string, Row[]>;
};

const root = resolve('src/database/seeds/data/cdc');
const parentRequired: Record<string, string> = {
  cdc_curriculum_versions: 'cdc_curriculum_frameworks',
  cdc_grades: 'cdc_education_levels',
  cdc_curriculum_subjects: 'cdc_subjects',
  cdc_subject_workloads: 'cdc_subjects',
  cdc_textbook_editions: 'cdc_textbooks',
};
const references: Record<string, Record<string, string>> = {
  cdc_programmes: { educationLevelCode: 'cdc_education_levels' },
  cdc_curriculum_subjects: { curriculumVersionCode: 'cdc_curriculum_versions', subjectCode: 'cdc_subjects' },
  cdc_workload_rules: { curriculumVersionCode: 'cdc_curriculum_versions', gradeCode: 'cdc_grades' },
  cdc_subject_workloads: { curriculumVersionCode: 'cdc_curriculum_versions', gradeCode: 'cdc_grades', subjectCode: 'cdc_subjects' },
  cdc_textbooks: { curriculumVersionCode: 'cdc_curriculum_versions', gradeCode: 'cdc_grades', subjectCode: 'cdc_subjects' },
  cdc_textbook_editions: { textbookCode: 'cdc_textbooks' },
  cdc_content_nodes: { curriculumVersionCode: 'cdc_curriculum_versions', gradeCode: 'cdc_grades', subjectCode: 'cdc_subjects', textbookCode: 'cdc_textbooks', curriculumSubjectCode: 'cdc_curriculum_subjects' },
  cdc_learning_outcomes: { curriculumVersionCode: 'cdc_curriculum_versions', gradeCode: 'cdc_grades', subjectCode: 'cdc_subjects', curriculumSubjectCode: 'cdc_curriculum_subjects' },
};
const requiredReferences: Record<string, string[]> = {
  cdc_curriculum_subjects: ['curriculumVersionCode'],
  cdc_subject_workloads: ['curriculumVersionCode', 'gradeCode'],
  cdc_textbooks: ['gradeCode', 'subjectCode'],
};

function addCount(target: Record<string, number>, key: string, count = 1) {
  target[key] = (target[key] ?? 0) + count;
}

function hasReference(rows: Row[] | undefined, code: unknown, source: Row) {
  if (typeof code !== 'string' || !rows) return false;
  return rows.some((candidate) => {
    if (candidate.code !== code) return false;
    const sourceVersion = source.curriculumVersionCode;
    const targetVersion = candidate.curriculumVersionCode;
    return !sourceVersion || !targetVersion || sourceVersion === targetVersion;
  });
}

async function main() {
  const names = (await readdir(root)).filter((name) => name.endsWith('.dataset.json') && name !== 'master.dataset.json').sort();
  const errors: string[] = [];
  const totals = { datasets: names.length, records: 0, verifiedRecords: 0, nonVerifiedRecords: 0 };
  const collectionTotals: Record<string, number> = {};
  const verificationTotals: Record<string, number> = {};
  const perDataset: Array<Record<string, unknown>> = [];

  let sourceRegister: { sources?: Array<{ code?: string; verificationStatus?: string }> } | undefined;
  try {
    sourceRegister = JSON.parse(await readFile(resolve(root, 'source-register.json'), 'utf8')) as typeof sourceRegister;
  } catch {
    errors.push('source-register.json could not be read.');
  }
  const registeredSources = new Map((sourceRegister?.sources ?? []).filter((source) => source.code).map((source) => [source.code!, source]));
  const sourceStatusTotals: Record<string, number> = {};
  for (const source of sourceRegister?.sources ?? []) addCount(sourceStatusTotals, source.verificationStatus ?? 'missing');

  for (const name of names) {
    const dataset = JSON.parse(await readFile(resolve(root, name), 'utf8')) as Dataset;
    const collections = dataset.collections ?? {};
    const sourceCodes = new Set((dataset.sources ?? []).map((source) => source.code).filter((code): code is string => Boolean(code)));
    const beforeErrors = errors.length;
    const fileCounts: Record<string, number> = {};
    const recordStatuses: Record<string, number> = {};
    let fileTotal = 0;

    if (!dataset.datasetCode || !dataset.datasetVersion) errors.push(`${name}: datasetCode and datasetVersion are required.`);
    if (!Array.isArray(dataset.sources) || dataset.sources.length === 0) errors.push(`${name}: dataset has no source records.`);
    if (!['verified', 'draft'].includes(dataset.status ?? '')) errors.push(`${name}: unsupported dataset status "${dataset.status}".`);

    for (const [collection, rows] of Object.entries(collections)) {
      if (!Array.isArray(rows)) {
        errors.push(`${name}: ${collection} is not an array.`);
        continue;
      }
      const seen = new Set<string>();
      for (const row of rows) {
        if (!row.code || typeof row.code !== 'string') {
          errors.push(`${name}/${collection}: record has no string code.`);
          continue;
        }
        const naturalKey = `${row.curriculumVersionCode ?? 'GLOBAL'}::${row.code}`;
        if (seen.has(naturalKey)) errors.push(`${name}/${collection}: duplicate natural key ${naturalKey}.`);
        seen.add(naturalKey);
        if (!Array.isArray(row.sourceCodes) || row.sourceCodes.length === 0) {
          errors.push(`${name}/${collection}/${row.code}: sourceCodes is empty.`);
        } else {
          for (const sourceCode of row.sourceCodes) {
            if (!sourceCodes.has(sourceCode)) errors.push(`${name}/${collection}/${row.code}: unknown sourceCode ${sourceCode}.`);
          }
        }
        const verification = row.verificationStatus ?? 'missing';
        addCount(recordStatuses, verification);
        addCount(verificationTotals, verification);
        if (verification === 'verified') totals.verifiedRecords += 1;
        else totals.nonVerifiedRecords += 1;
        if (!['verified', 'catalog_verified', 'needs_review', 'draft'].includes(verification)) {
          errors.push(`${name}/${collection}/${row.code}: invalid verificationStatus "${verification}".`);
        }
      }
      fileCounts[collection] = rows.length;
      fileTotal += rows.length;
      addCount(collectionTotals, collection, rows.length);
    }

    for (const [child, parent] of Object.entries(parentRequired)) {
      for (const row of collections[child] ?? []) {
        if (!row.parentCode || !hasReference(collections[parent], row.parentCode, row)) {
          errors.push(`${name}/${child}/${row.code}: parentCode must reference ${parent} in the same curriculum version (or a global record).`);
        }
      }
    }
    for (const [collection, fields] of Object.entries(references)) {
      for (const row of collections[collection] ?? []) {
        for (const [field, target] of Object.entries(fields)) {
          const value = row[field];
          if (value === undefined || value === null || value === '') continue;
          if (!hasReference(collections[target], value, row)) {
            errors.push(`${name}/${collection}/${row.code}: ${field} must reference ${target} in the same curriculum version (or a global record).`);
          }
        }
        if (collection === 'cdc_content_nodes') {
          const links = Array.isArray(row.curriculumSubjectCodes) ? row.curriculumSubjectCodes : [];
          if (!row.textbookCode && !row.curriculumSubjectCode && links.length === 0) {
            errors.push(`${name}/cdc_content_nodes/${row.code}: no curriculum-subject or textbook link.`);
          }
          for (const link of links) {
            if (!hasReference(collections.cdc_curriculum_subjects, link, row)) {
              errors.push(`${name}/cdc_content_nodes/${row.code}: invalid curriculumSubjectCodes link for this curriculum version.`);
            }
          }
          if (row.parentCode && !hasReference(collections.cdc_content_nodes, row.parentCode, row)) {
            errors.push(`${name}/cdc_content_nodes/${row.code}: parentCode is not a content node in the same curriculum version.`);
          }
        }
      }
    }
    for (const [collection, fields] of Object.entries(requiredReferences)) {
      for (const row of collections[collection] ?? []) {
        for (const field of fields) {
          const value = row[field];
          if (typeof value !== 'string' || !value.trim()) errors.push(`${name}/${collection}/${row.code}: ${field} is required.`);
        }
      }
    }

    const datasetRecords = Object.values(recordStatuses).reduce((sum, count) => sum + count, 0);
    const allRecordsVerified = datasetRecords > 0 && recordStatuses.verified === datasetRecords;
    const sourceRefsExist = [...(dataset.sources ?? [])].every((source) => Boolean(source.code));
    const blockedReasons: string[] = [];
    if (dataset.status !== 'verified') blockedReasons.push('dataset status is not verified');
    if (!allRecordsVerified) blockedReasons.push('one or more records are not verified (catalog_verified is not content verification)');
    if (!sourceRefsExist) blockedReasons.push('one or more source records lack a code');
    if (errors.length > beforeErrors) blockedReasons.push('structural or reference validation errors exist');
    const importerEligible = blockedReasons.length === 0;
    const unregisteredSourceCodes = [...sourceCodes].filter((code) => !registeredSources.has(code));
    const nonVerifiedRegisteredSources = [...sourceCodes].filter((code) => {
      const status = registeredSources.get(code)?.verificationStatus;
      return status !== undefined && status !== 'verified';
    });
    perDataset.push({
      file: basename(name),
      datasetCode: dataset.datasetCode,
      datasetVersion: dataset.datasetVersion,
      datasetStatus: dataset.status,
      records: fileTotal,
      recordVerificationStatus: recordStatuses,
      importerEligible,
      blockedReasons,
      sourceEvidence: {
        referencedSourceCodes: sourceCodes.size,
        unregisteredSourceCodes,
        nonVerifiedRegisteredSources,
      },
      collections: fileCounts,
    });
    totals.records += fileTotal;
  }

  const report = {
    scope: 'Checked-in CDC datasets only; no database connection or writes.',
    totals,
    sourceRegister: { records: sourceRegister?.sources?.length ?? 0, verificationStatus: sourceStatusTotals },
    collections: collectionTotals,
    recordVerificationStatus: verificationTotals,
    readinessPolicy: {
      importerEligible: 'Mirrors the current importer gates: dataset status verified, all records verified, source codes present, and structural/reference checks pass.',
      sourceEvidence: 'Reported separately. Catalogue-verified source metadata is not treated as verification of curriculum content.',
      limitation: 'The audit does not import data and does not certify that a human reviewer has checked every cited source page.',
    },
    errors: errors.length,
    errorSamples: errors.slice(0, 100),
    datasets: perDataset,
  };
  console.log(JSON.stringify(report, null, 2));
  if (errors.length) process.exitCode = 1;
}

main().catch((error: unknown) => {
  console.error('CDC audit failed:', error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
