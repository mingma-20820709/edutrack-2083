import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { ReportsService } from './reports.service.js';

describe('ReportsService', () => {
  const service = new ReportsService(
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
  );

  it('restricts the self-service endpoint to student accounts', async () => {
    await expect(
      service.getMyProgress('user-id', { from: '2026-01-01', to: '2026-01-31' }, 'teacher' as never),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('rejects an invalid student id before querying models', async () => {
    await expect(
      service.getStudentProgress('not-an-object-id', { from: '2026-01-01', to: '2026-01-31' }, 'user-id', 'admin' as never),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects malformed report dates', async () => {
    await expect(
      service.getStudentProgress('507f1f77bcf86cd799439011', { from: '01-01-2026', to: '2026-01-31' }, 'user-id', 'admin' as never),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects a date range where the start is after the end', async () => {
    await expect(
      service.getStudentProgress('507f1f77bcf86cd799439011', { from: '2026-02-01', to: '2026-01-31' }, 'user-id', 'admin' as never),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('limits report ranges to 400 days', async () => {
    await expect(
      service.getStudentProgress('507f1f77bcf86cd799439011', { from: '2025-01-01', to: '2026-12-31' }, 'user-id', 'admin' as never),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects an invalid class id before querying models', async () => {
    await expect(
      service.getClassProgress('not-an-object-id', {
        from: '2026-01-01',
        to: '2026-01-31',
        page: 1,
        limit: 20,
      }, 'user-id', 'admin' as never),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
