import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { DashboardService } from './dashboard.service.js';
import { UserRole } from '../users/schemas/user.schema.js';

describe('DashboardService access control', () => {
  const service = new DashboardService(
    {} as never, {} as never, {} as never, {} as never, {} as never,
    {} as never, {} as never, {} as never, {} as never, {} as never,
    {} as never, {} as never,
  );

  it('rejects a teacher from the administration dashboard', async () => {
    await expect(service.getAdminDashboard(UserRole.TEACHER))
      .rejects.toBeInstanceOf(ForbiddenException);
  });

  it('rejects a student from the teacher dashboard', async () => {
    await expect(service.getTeacherDashboard('507f1f77bcf86cd799439011', UserRole.STUDENT))
      .rejects.toBeInstanceOf(ForbiddenException);
  });

  it('rejects students from the daily teaching overview', async () => {
    await expect(service.getDailyTeachingOverview('507f1f77bcf86cd799439011', UserRole.STUDENT))
      .rejects.toBeInstanceOf(ForbiddenException);
  });

  it('validates the requested daily overview date before database access', async () => {
    await expect(service.getDailyTeachingOverview('507f1f77bcf86cd799439011', UserRole.ADMIN, 'not-a-date'))
      .rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects a malformed teacher session id before database access', async () => {
    await expect(service.getTeacherDashboard('not-an-object-id', UserRole.TEACHER))
      .rejects.toBeInstanceOf(ForbiddenException);
  });
});
