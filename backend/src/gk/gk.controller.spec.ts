import 'reflect-metadata';
import { GkController } from './gk.controller.js';
import { ROLES_KEY } from '../auth/decorators/roles.decorator.js';
import { UserRole } from '../users/schemas/user.schema.js';

describe('GkController access policy', () => {
  const rolesFor = (method: keyof GkController): UserRole[] =>
    Reflect.getMetadata(ROLES_KEY, GkController.prototype, method as string) ?? [];

  it('allows authorized school roles to read the published global GK bank', () => {
    for (const method of ['categories', 'findAll', 'knowledgeRecords'] as const) {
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
      'create',
      'update',
      'review',
      'remove',
    ] as const) {
      expect(rolesFor(method)).toEqual([UserRole.PLATFORM_ADMIN]);
    }
  });

  it('does not grant school roles access to global content mutations', () => {
    const schoolRoles = [
      UserRole.ADMIN,
      UserRole.TEACHER,
      UserRole.ACADEMIC_COORDINATOR,
      UserRole.ACADEMIC_HEAD,
      UserRole.PRINCIPAL,
      UserRole.QUIZ_COORDINATOR,
      UserRole.QUIZ_ORGANIZER,
    ];
    const mutationMethods = [
      'createKnowledgeRecord',
      'importKnowledgeRecords',
      'updateKnowledgeRecord',
      'reviewKnowledgeRecord',
      'generateFromKnowledge',
      'create',
      'update',
      'review',
      'remove',
    ] as const;

    for (const method of mutationMethods) {
      const allowedRoles = rolesFor(method);
      for (const schoolRole of schoolRoles) {
        expect(allowedRoles).not.toContain(schoolRole);
      }
    }
  });
});
