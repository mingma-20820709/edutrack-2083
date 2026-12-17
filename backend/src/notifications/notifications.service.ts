import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Student } from '../students/schemas/student.schema.js';
import { ParentStudent } from '../parent-students/schemas/parent-student.schema.js';
import { User, UserRole } from '../users/schemas/user.schema.js';
import { Notification, NotificationCategory } from './schemas/notification.schema.js';
import { QueryNotificationsDto } from './dto/query-notifications.dto.js';

export interface StudentNotificationInput {
  category: NotificationCategory;
  title: string;
  message: string;
  entityType?: string;
  entityId?: Types.ObjectId;
  actionUrl?: string;
  actorUserId?: Types.ObjectId;
  metadata?: Record<string, unknown>;
  parentPermission?: 'canViewResults' | 'canViewAttendance';
}

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    @InjectModel(Notification.name) private readonly notificationModel: Model<Notification>,
    @InjectModel(Student.name) private readonly studentModel: Model<Student>,
    @InjectModel(ParentStudent.name) private readonly parentStudentModel: Model<ParentStudent>,
    @InjectModel(User.name) private readonly userModel: Model<User>,
  ) {}

  async notifyStudents(studentIds: Types.ObjectId[], input: StudentNotificationInput): Promise<number> {
    const uniqueStudentIds = [...new Map(studentIds.map((id) => [id.toString(), id])).values()];
    if (!uniqueStudentIds.length) return 0;
    try {
      const parentLinkFilter: Record<string, unknown> = {
        studentId: { $in: uniqueStudentIds },
        isActive: true,
        canReceiveNotifications: true,
      };
      if (input.parentPermission) parentLinkFilter[input.parentPermission] = true;
      const [students, parentLinks] = await Promise.all([
        this.studentModel.find({ _id: { $in: uniqueStudentIds } }).select('userId').lean(),
        this.parentStudentModel.find(parentLinkFilter as never).select('parentUserId studentId').lean(),
      ]);
      const recipientsByUser = new Map<string, {
        userId: Types.ObjectId;
        studentIds: Map<string, Types.ObjectId>;
      }>();
      const addRecipient = (userId: Types.ObjectId, studentId: Types.ObjectId) => {
        const key = userId.toString();
        const recipient = recipientsByUser.get(key) ?? {
          userId,
          studentIds: new Map<string, Types.ObjectId>(),
        };
        recipient.studentIds.set(studentId.toString(), studentId);
        recipientsByUser.set(key, recipient);
      };
      for (const student of students) {
        if (student.userId) addRecipient(student.userId, student._id);
      }
      for (const link of parentLinks) {
        addRecipient(link.parentUserId, link.studentId);
      }
      const recipientIds = [...recipientsByUser.values()].map((item) => item.userId);
      if (!recipientIds.length) return 0;
      const activeRecipients = await this.userModel.find({
        _id: { $in: recipientIds },
        isActive: true,
        role: { $in: [UserRole.STUDENT, UserRole.PARENT] },
      }).select('_id').lean();
      if (!activeRecipients.length) return 0;
      const created = await this.notificationModel.insertMany(activeRecipients.map((recipient) => ({
        recipientUserId: recipient._id,
        category: input.category,
        title: input.title,
        message: input.message,
        entityType: input.entityType,
        entityId: input.entityId,
        actionUrl: input.actionUrl,
        actorUserId: input.actorUserId,
        metadata: {
          ...(input.metadata ?? {}),
          studentIds: [...(recipientsByUser.get(recipient._id.toString())?.studentIds.values() ?? [])]
            .map((studentId) => studentId.toString()),
        },
      })));
      return created.length;
    } catch (error) {
      this.logger.error('Could not create student/parent notifications', error instanceof Error ? error.stack : String(error));
      return 0;
    }
  }

  async findMine(userId: string, query: QueryNotificationsDto) {
    const recipientUserId = this.objectId(userId, 'user');
    const page = query.page ?? 1;
    const limit = Math.min(query.limit ?? 20, 50);
    const filter: Record<string, unknown> = { recipientUserId };
    if (query.unreadOnly) filter.readAt = { $exists: false };
    const [data, total] = await Promise.all([
      this.notificationModel.find(filter as never)
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      this.notificationModel.countDocuments(filter as never),
    ]);
    return {
      data,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        hasNextPage: page * limit < total,
        hasPreviousPage: page > 1,
      },
    };
  }

  async unreadCount(userId: string) {
    const recipientUserId = this.objectId(userId, 'user');
    const count = await this.notificationModel.countDocuments({
      recipientUserId,
      readAt: { $exists: false },
    });
    return { unreadCount: count };
  }

  async markRead(id: string, userId: string) {
    const notification = await this.notificationModel.findOneAndUpdate(
      { _id: this.objectId(id, 'notification'), recipientUserId: this.objectId(userId, 'user') },
      { $set: { readAt: new Date() } },
      { new: true, runValidators: true },
    ).lean();
    if (!notification) throw new NotFoundException('Notification not found');
    return notification;
  }

  async markAllRead(userId: string) {
    const result = await this.notificationModel.updateMany(
      { recipientUserId: this.objectId(userId, 'user'), readAt: { $exists: false } },
      { $set: { readAt: new Date() } },
    );
    return { updatedCount: result.modifiedCount ?? 0 };
  }

  private objectId(id: string, label: string) {
    if (!Types.ObjectId.isValid(id)) throw new BadRequestException(`Invalid ${label} ID`);
    return new Types.ObjectId(id);
  }
}
