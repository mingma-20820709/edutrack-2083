import { describe, expect, it } from 'vitest';
import { getImportReadiness, getSourceProvenanceReadiness, hasVersionAwareReference, withInheritedCurriculumVersion } from './cdc-master.audit-utils.js';

describe('CDC master audit utilities', () => {
  describe('hasVersionAwareReference', () => {
    it('accepts a global reference target', () => {
      expect(
        hasVersionAwareReference([{ code: 'SUBJECT-1' }], 'SUBJECT-1', {
          code: 'NODE-1',
          curriculumVersionCode: 'CURR-2082',
        }),
      ).toBe(true);
    });

    it('accepts a target in the same curriculum version', () => {
      expect(
        hasVersionAwareReference(
          [{ code: 'GRADE-10', curriculumVersionCode: 'CURR-2082' }],
          'GRADE-10',
          { code: 'NODE-1', curriculumVersionCode: 'CURR-2082' },
        ),
      ).toBe(true);
    });

    it('rejects a target from a different curriculum version', () => {
      expect(
        hasVersionAwareReference(
          [{ code: 'GRADE-10', curriculumVersionCode: 'CURR-2078' }],
          'GRADE-10',
          { code: 'NODE-1', curriculumVersionCode: 'CURR-2082' },
        ),
      ).toBe(false);
    });

    it('does not let an unversioned record reference a version-specific target', () => {
      expect(
        hasVersionAwareReference(
          [{ code: 'GRADE-10', curriculumVersionCode: 'CURR-2082' }],
          'GRADE-10',
          { code: 'NODE-1' },
        ),
      ).toBe(false);
    });
  });

  describe('withInheritedCurriculumVersion', () => {
    it('inherits the curriculum version from a textbook parent when the edition omits it', () => {
      const edition = { code: 'EDITION-1', parentCode: 'TEXTBOOK-1' };
      const result = withInheritedCurriculumVersion(edition, [
        { code: 'TEXTBOOK-1', curriculumVersionCode: 'CURR-2078' },
      ]);

      expect(result.curriculumVersionCode).toBe('CURR-2078');
    });

    it('does not overwrite an explicitly versioned child', () => {
      const edition = { code: 'EDITION-1', parentCode: 'TEXTBOOK-1', curriculumVersionCode: 'CURR-2082' };
      const result = withInheritedCurriculumVersion(edition, [
        { code: 'TEXTBOOK-1', curriculumVersionCode: 'CURR-2078' },
      ]);

      expect(result.curriculumVersionCode).toBe('CURR-2082');
    });
  });

  describe('getImportReadiness', () => {
    it('marks a fully verified structurally valid dataset as eligible', () => {
      expect(
        getImportReadiness({
          datasetStatus: 'verified',
          recordVerificationStatus: { verified: 12 },
          sourceRecordsHaveCodes: true,
          hasValidationErrors: false,
        }),
      ).toEqual({ importerEligible: true, blockedReasons: [] });
    });

    it('blocks drafts and records that are not content-verified', () => {
      const result = getImportReadiness({
        datasetStatus: 'draft',
        recordVerificationStatus: { verified: 8, catalog_verified: 1, needs_review: 2, draft: 1 },
        sourceRecordsHaveCodes: true,
        hasValidationErrors: false,
      });

      expect(result.importerEligible).toBe(false);
      expect(result.blockedReasons).toContain('dataset status is not verified');
      expect(result.blockedReasons).toContain(
        'one or more records are not verified (catalog_verified is not content verification)',
      );
    });

    it('blocks datasets with missing source codes or structural errors', () => {
      const result = getImportReadiness({
        datasetStatus: 'verified',
        recordVerificationStatus: { verified: 4 },
        sourceRecordsHaveCodes: false,
        hasValidationErrors: true,
      });

      expect(result.importerEligible).toBe(false);
      expect(result.blockedReasons).toContain('one or more source records lack a code');
      expect(result.blockedReasons).toContain('structural or reference validation errors exist');
    });


    it('blocks import readiness when source provenance is incomplete', () => {
      const result = getImportReadiness({
        datasetStatus: 'verified',
        recordVerificationStatus: { verified: 4 },
        sourceRecordsHaveCodes: true,
        hasValidationErrors: false,
        hasSourceProvenanceErrors: true,
      });
      expect(result.importerEligible).toBe(false);
      expect(result.blockedReasons).toContain(
        'one or more source records are missing from the verified source register',
      );
    });

    it('does not treat an empty dataset as importable', () => {
      expect(
        getImportReadiness({
          datasetStatus: 'verified',
          recordVerificationStatus: {},
          sourceRecordsHaveCodes: true,
          hasValidationErrors: false,
        }).importerEligible,
      ).toBe(false);
    });
  });
  describe('getSourceProvenanceReadiness', () => {
    it('accepts dataset and record sources only when all are registered and verified', () => {
      expect(getSourceProvenanceReadiness({
        datasetSourceCodes: ['CDC-PDF-1'],
        referencedSourceCodes: ['CDC-PDF-1'],
        registeredSources: [{ code: 'CDC-PDF-1', verificationStatus: 'verified' }],
      })).toEqual({
        provenanceEligible: true,
        missingFromRegister: [],
        nonVerifiedRegisteredSources: [],
      });
    });

    it('blocks unregistered source codes', () => {
      const result = getSourceProvenanceReadiness({
        datasetSourceCodes: ['CDC-PDF-1'],
        referencedSourceCodes: ['CDC-PDF-1', 'CDC-UNKNOWN'],
        registeredSources: [{ code: 'CDC-PDF-1', verificationStatus: 'verified' }],
      });
      expect(result.provenanceEligible).toBe(false);
      expect(result.missingFromRegister).toEqual(['CDC-UNKNOWN']);
    });

    it('blocks catalogue-only and review-needed source metadata', () => {
      const result = getSourceProvenanceReadiness({
        datasetSourceCodes: ['CDC-CATALOG', 'CDC-REVIEW'],
        referencedSourceCodes: ['CDC-CATALOG', 'CDC-REVIEW'],
        registeredSources: [
          { code: 'CDC-CATALOG', verificationStatus: 'catalog_verified' },
          { code: 'CDC-REVIEW', verificationStatus: 'needs_review' },
        ],
      });
      expect(result.provenanceEligible).toBe(false);
      expect(result.nonVerifiedRegisteredSources).toEqual(['CDC-CATALOG', 'CDC-REVIEW']);
    });

    it('requires at least one source code', () => {
      expect(getSourceProvenanceReadiness({
        datasetSourceCodes: [],
        referencedSourceCodes: [],
        registeredSources: [],
      }).provenanceEligible).toBe(false);
    });
  });

});
