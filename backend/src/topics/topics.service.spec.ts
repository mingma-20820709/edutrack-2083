import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TopicsService } from './topics.service.js';
import { UserRole } from '../users/schemas/user.schema.js';

describe('TopicsService', () => {
  const topicModel = vi.fn().mockImplementation((value) => ({ ...value, save: vi.fn().mockResolvedValue(value) })) as unknown as { findById: ReturnType<typeof vi.fn> };
  const subjectModel = { findOne: vi.fn() };
  const teacherModel = { findOne: vi.fn() };
  const teacherAssignmentModel = { exists: vi.fn() };
  const service = new TopicsService(topicModel as never, subjectModel as never, teacherModel as never, teacherAssignmentModel as never);

  beforeEach(() => vi.clearAllMocks());

  it('rejects an unknown subject when creating a topic', async () => {
    subjectModel.findOne.mockReturnValue({ select: vi.fn().mockReturnThis(), lean: vi.fn().mockResolvedValue(null) });
    await expect(service.create({ subjectId: new Types.ObjectId().toString(), title: 'Fractions' }))
      .rejects.toBeInstanceOf(NotFoundException);
  });

  it('requires teachers to filter topics by an assigned subject', async () => {
    await expect(service.findAll({}, { userId: new Types.ObjectId().toString(), role: UserRole.TEACHER }))
      .rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects teachers who are not assigned to the requested subject', async () => {
    const subjectId = new Types.ObjectId();
    teacherModel.findOne.mockReturnValue({ select: vi.fn().mockReturnThis(), lean: vi.fn().mockResolvedValue({ _id: new Types.ObjectId() }) });
    teacherAssignmentModel.exists.mockResolvedValue(false);
    await expect(service.findAll({ subjectId: subjectId.toString() }, { userId: new Types.ObjectId().toString(), role: UserRole.TEACHER }))
      .rejects.toBeInstanceOf(ForbiddenException);
  });
});
