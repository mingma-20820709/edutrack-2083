import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuditLogsService } from './audit-logs.service.js';
import { Types } from 'mongoose';

describe('AuditLogsService', () => {
  const auditLogModel = {
    create: vi.fn(),
    find: vi.fn(),
    countDocuments: vi.fn(),
  };
  const service = new AuditLogsService(auditLogModel as never);

  beforeEach(() => vi.clearAllMocks());

  it('records a valid actor action', async () => {
    auditLogModel.create.mockResolvedValue({ _id: new Types.ObjectId() });
    await service.record({
      actorId: new Types.ObjectId().toString(),
      actorRole: 'admin',
      action: 'POST /classes',
      entityType: 'Classes',
      route: '/classes',
      method: 'POST',
    });
    expect(auditLogModel.create).toHaveBeenCalledOnce();
  });

  it('ignores an invalid actor id', async () => {
    await service.record({
      actorId: 'invalid',
      actorRole: 'admin',
      action: 'POST /classes',
      entityType: 'Classes',
      route: '/classes',
      method: 'POST',
    });
    expect(auditLogModel.create).not.toHaveBeenCalled();
  });
});
