export type VersionedReferenceRow = {
  code?: string;
  curriculumVersionCode?: string;
  parentCode?: string | null;
};

export type ImportReadinessInput = {
  datasetStatus?: string;
  recordVerificationStatus: Record<string, number>;
  sourceRecordsHaveCodes: boolean;
  hasValidationErrors: boolean;
  hasSourceProvenanceErrors?: boolean;
};

export type ImportReadiness = {
  importerEligible: boolean;
  blockedReasons: string[];
};

export function withInheritedCurriculumVersion<T extends VersionedReferenceRow>(
  source: T,
  parentRows: VersionedReferenceRow[] | undefined,
): T {
  if (source.curriculumVersionCode || !source.parentCode) return source;
  const parent = parentRows?.find((candidate) => candidate.code === source.parentCode);
  return parent?.curriculumVersionCode
    ? { ...source, curriculumVersionCode: parent.curriculumVersionCode }
    : source;
}

export function hasVersionAwareReference(
  rows: VersionedReferenceRow[] | undefined,
  code: unknown,
  source: VersionedReferenceRow,
): boolean {
  if (typeof code !== 'string' || !rows) return false;
  return rows.some((candidate) => {
    if (candidate.code !== code) return false;
    const targetVersion = candidate.curriculumVersionCode;
    if (!targetVersion) return true;
    return Boolean(source.curriculumVersionCode) && source.curriculumVersionCode === targetVersion;
  });
}

export function getImportReadiness(input: ImportReadinessInput): ImportReadiness {
  const recordCount = Object.values(input.recordVerificationStatus).reduce((sum, count) => sum + count, 0);
  const allRecordsVerified = recordCount > 0 && input.recordVerificationStatus.verified === recordCount;
  const blockedReasons: string[] = [];

  if (input.datasetStatus !== 'verified') blockedReasons.push('dataset status is not verified');
  if (!allRecordsVerified) blockedReasons.push('one or more records are not verified (catalog_verified is not content verification)');
  if (!input.sourceRecordsHaveCodes) blockedReasons.push('one or more source records lack a code');
  if (input.hasValidationErrors) blockedReasons.push('structural or reference validation errors exist');
  if (input.hasSourceProvenanceErrors) blockedReasons.push('one or more source records are missing from the verified source register');

  return { importerEligible: blockedReasons.length === 0, blockedReasons };
}

export type RegisteredSource = { code?: string; verificationStatus?: string };

export type SourceProvenanceReadiness = {
  provenanceEligible: boolean;
  missingFromRegister: string[];
  nonVerifiedRegisteredSources: string[];
};

/**
 * Import requires every dataset-level and record-level source reference to exist
 * in the central register and to have document-level verification status verified.
 * Catalogue metadata alone is not sufficient evidence for curriculum content.
 */
export function getSourceProvenanceReadiness(input: {
  datasetSourceCodes: string[];
  referencedSourceCodes: string[];
  registeredSources: RegisteredSource[];
}): SourceProvenanceReadiness {
  const register = new Map<string, string | undefined>();
  for (const source of input.registeredSources) {
    if (source.code && !register.has(source.code)) register.set(source.code, source.verificationStatus);
  }

  const allCodes = new Set([...input.datasetSourceCodes, ...input.referencedSourceCodes]);
  const missingFromRegister = [...allCodes].filter((code) => !register.has(code)).sort();
  const nonVerifiedRegisteredSources = [...allCodes]
    .filter((code) => register.has(code) && register.get(code) !== 'verified')
    .sort();

  return {
    provenanceEligible: allCodes.size > 0 && missingFromRegister.length === 0 && nonVerifiedRegisteredSources.length === 0,
    missingFromRegister,
    nonVerifiedRegisteredSources,
  };
}
