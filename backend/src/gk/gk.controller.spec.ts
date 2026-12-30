import 'reflect-metadata';
import { ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { GkController } from './gk.controller.js';
import { ROLES_KEY } from '../auth/decorators/roles.decorator.js';
import { UserRole } from '../users/schemas/user.schema.js';

describe('GkController access policy', () => {
  const rolesFor = (method: keyof GkController): UserRole[] =>
    Reflect.getMetadata(ROLES_KEY, GkController.prototype[method]) ?? [];

  const guard = new RolesGuard(new Reflector());
  const canActivate = (method: keyof GkController, role: UserRole) =>
    guard.canActivate({
      getHandler: () => GkController.prototype[method],
      getClass: () => GkController,
      switchToHttp: () => ({ getRequest: () => ({ user: { role } }) }),
    } as any);

  const mutationMethods = [
    'createKnowledgeRecord',
    'importKnowledgeRecords',
    'updateKnowledgeRecord',
    'reviewKnowledgeRecord',
    'generateFromKnowledge',
    'generateFromComparison',
    'createQuestionTemplate',
    'createCountryProfile', 'reviewCountryProfile',
    'createAdministrativeAreaProfile', 'reviewAdministrativeAreaProfile',
    'createCountryLanguageRelation', 'reviewCountryLanguageRelation',
    'createCountryCurrencyRelation', 'reviewCountryCurrencyRelation',
    'createOrganizationMembership', 'reviewOrganizationMembership',
    'importQuestions',
    'create',
    'update',
    'review',
    'remove',
    'reviewQuestionReport',
    'reviewEntity', 'reviewEntityRelationship', 'reviewGeographicProfile', 'reviewCommunityProfile',
    'reviewComparisonSnapshot', 'auditComparisonDependencies',
    'createNote', 'updateNote', 'reviewNote', 'auditNoteDependencies', 'noteRevisions',
  ] as const;

  it('allows authorized school roles to read the published global GK bank', () => {
    for (const method of ['categories', 'findAll', 'knowledgeRecords', 'questionTemplates', 'countryProfiles', 'countryLanguageRelations', 'countryCurrencyRelations', 'organizationMemberships', 'administrativeAreaProfiles'] as const) {
      const roles = rolesFor(method);
      expect(roles).toContain(UserRole.PLATFORM_ADMIN);
      expect(roles).toContain(UserRole.ADMIN);
      expect(roles).toContain(UserRole.TEACHER);
      expect(roles).toContain(UserRole.QUIZ_COORDINATOR);
    }
  });

  it('restricts every global knowledge-record mutation to Platform Admin', () => {
    for (const method of [
      'createKnowledgeRecord',
      'importKnowledgeRecords',
      'updateKnowledgeRecord',
      'reviewKnowledgeRecord',
    ] as const) {
      expect(rolesFor(method)).toEqual([UserRole.PLATFORM_ADMIN]);
    }
  });

  it('restricts every global question mutation to Platform Admin', () => {
    for (const method of [
      'generateFromKnowledge',
      'generateFromComparison',
      'createQuestionTemplate',
      'createCountryProfile', 'reviewCountryProfile',
      'createAdministrativeAreaProfile', 'reviewAdministrativeAreaProfile',
      'createCountryLanguageRelation', 'reviewCountryLanguageRelation',
      'createCountryCurrencyRelation', 'reviewCountryCurrencyRelation',
      'createOrganizationMembership', 'reviewOrganizationMembership',
      'reviewEntity', 'reviewEntityRelationship', 'reviewGeographicProfile', 'reviewCommunityProfile',
      'reviewComparisonSnapshot', 'auditComparisonDependencies',
      'createNote', 'updateNote', 'reviewNote', 'auditNoteDependencies', 'noteRevisions',
      'importQuestions',
      'create',
      'update',
      'review',
      'remove',
    ] as const) {
      expect(rolesFor(method)).toEqual([UserRole.PLATFORM_ADMIN]);
    }
  });

  it('allows Platform Admin and rejects school roles on every global mutation route', () => {
    const schoolRoles = [
      UserRole.ADMIN,
      UserRole.TEACHER,
      UserRole.ACADEMIC_COORDINATOR,
      UserRole.ACADEMIC_HEAD,
      UserRole.PRINCIPAL,
      UserRole.QUIZ_COORDINATOR,
      UserRole.QUIZ_ORGANIZER,
      UserRole.EXAM_COORDINATOR,
      UserRole.ECA_COORDINATOR,
      UserRole.QUIZ_CLUB_COACH,
    ];

    for (const method of mutationMethods) {
      expect(canActivate(method, UserRole.PLATFORM_ADMIN)).toBe(true);
      for (const schoolRole of schoolRoles) {
        expect(() => canActivate(method, schoolRole)).toThrow(ForbiddenException);
      }
    }
  });
  it('allows school staff to submit correction reports but reserves review for Platform Admin', () => {
    const reportRoles = rolesFor('createQuestionReport');
    expect(reportRoles).toContain(UserRole.ADMIN);
    expect(reportRoles).toContain(UserRole.TEACHER);
    expect(reportRoles).toContain(UserRole.QUIZ_COORDINATOR);
    expect(reportRoles).not.toContain(UserRole.PLATFORM_ADMIN);
    expect(rolesFor('questionReports')).toEqual([UserRole.PLATFORM_ADMIN]);
    expect(rolesFor('reviewQuestionReport')).toEqual([UserRole.PLATFORM_ADMIN]);
    expect(canActivate('createQuestionReport', UserRole.TEACHER)).toBe(true);
    expect(() => canActivate('createQuestionReport', UserRole.PLATFORM_ADMIN)).toThrow(ForbiddenException);
    expect(canActivate('questionReports', UserRole.PLATFORM_ADMIN)).toBe(true);
    expect(() => canActivate('questionReports', UserRole.ADMIN)).toThrow(ForbiddenException);
  });

});
