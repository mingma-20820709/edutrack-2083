import { NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import { describe, expect, it, beforeEach, vi } from 'vitest';
import { NotificationsService } from './notifications.service.js';
import { NotificationCategory } from './schemas/notification.schema.js';

describe('NotificationsService', () => {
  const notificationModel = {
    find: vi.fn(),
    countDocuments: vi.fn(),
    findOneAndUpdate: vi.fn(),
    updateMany: vi.fn(),
    insertMany: vi.fn(),
  };
  const studentModel = { find: vi.fn() };
  const parentStudentModel = { find: vi.fn() };
  const userModel = { find: vi.fn() };
  const service = new NotificationsService(
    notificationModel as never,
    studentModel as never,
    parentStudentModel as never,
    userModel as never,
  );

  beforeEach(() => vi.clearAllMocks());

  it('creates one notification for each active student or opted-in parent account', async () => {
    const studentUserId = new Types.ObjectId();
    const parentUserId = new Types.ObjectId();
    const studentId = new Types.ObjectId();
    const query = (value: unknown[]) => ({
      select: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue(value),
    });
    studentModel.find.mockReturnValue(query([{ _id: studentId, userId: studentUserId }]));
    parentStudentModel.find.mockReturnValue(query([{ parentUserId, studentId }]));
    userModel.find.mockReturnValue(query([{ _id: studentUserId }, { _id: parentUserId }]));
    notificationModel.insertMany.mockResolvedValue([{}, {}]);

    const count = await service.notifyStudents([studentId, studentId], {
      category: NotificationCategory.ASSIGNMENT,
      title: 'New homework assigned',
      message: 'A new homework assignment is available.',
      parentPermission: 'canViewResults',
    });

    expect(count).toBe(2);
    expect(parentStudentModel.find).toHaveBeenCalledWith({
      studentId: { $in: [studentId] },
      isActive: true,
      canReceiveNotifications: true,
      canViewResults: true,
    });
    expect(notificationModel.insertMany).toHaveBeenCalledOnce();
    expect(notificationModel.insertMany.mock.calls[0][0]).toEqual(expect.arrayContaining([
      expect.objectContaining({ recipientUserId: studentUserId, metadata: { studentIds: [studentId.toString()] } }),
      expect.objectContaining({ recipientUserId: parentUserId, metadata: { studentIds: [studentId.toString()] } }),
    ]));
  });

  it('only marks a notification belonging to the signed-in user as read', async () => {
    const notificationId = new Types.ObjectId();
    const userId = new Types.ObjectId();
    const document = { _id: notificationId, recipientUserId: userId, readAt: new Date() };
    notificationModel.findOneAndUpdate.mockReturnValue({
      lean: vi.fn().mockResolvedValue(document),
    });

    const result = await service.markRead(notificationId.toString(), userId.toString());

    expect(result).toBe(document);
    expect(notificationModel.findOneAndUpdate).toHaveBeenCalledWith(
      { _id: notificationId, recipientUserId: userId },
      expect.objectContaining({ $set: expect.objectContaining({ readAt: expect.any(Date) }) }),
      { new: true, runValidators: true },
    );
  });

  it('does not reveal another user notification', async () => {
    const notificationId = new Types.ObjectId();
    const userId = new Types.ObjectId();
    notificationModel.findOneAndUpdate.mockReturnValue({
      lean: vi.fn().mockResolvedValue(null),
    });

    await expect(service.markRead(notificationId.toString(), userId.toString()))
      .rejects.toBeInstanceOf(NotFoundException);
  });
});
