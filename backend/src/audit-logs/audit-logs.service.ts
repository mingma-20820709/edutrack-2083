import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AuditLog } from './schemas/audit-log.schema.js';
import { QueryAuditLogsDto } from './dto/query-audit-logs.dto.js';

export interface AuditEntryInput {
  actorId: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId?: string | null;
  route: string;
  method: string;
}

@Injectable()
export class AuditLogsService {
  constructor(@InjectModel(AuditLog.name) private readonly auditLogModel: Model<AuditLog>) {}

  async record(input: AuditEntryInput) {
    if (!Types.ObjectId.isValid(input.actorId)) return;
    try {
      await this.auditLogModel.create({
        actorId: new Types.ObjectId(input.actorId),
        actorRole: input.actorRole,
        action: input.action.slice(0, 180),
        entityType: input.entityType.slice(0, 120),
        entityId: input.entityId && Types.ObjectId.isValid(input.entityId) ? new Types.ObjectId(input.entityId) : null,
        route: input.route.slice(0, 500),
        method: input.method.slice(0, 10),
      });
    } catch {
      // Audit storage must not cause a successful business operation to fail.
    }
  }

  async findAll(query: QueryAuditLogsDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 50;
    const filter: Record<string, unknown> = {};
    if (query.actorId) filter.actorId = new Types.ObjectId(query.actorId);
    if (query.entityType) filter.entityType = query.entityType;
    if (query.action) {
      const escapedAction = query.action.split('').map((character) =>
        '.*+?^${}()|[]\\'.includes(character) ? '\\' + character : character,
      ).join('');
      filter.action = { $regex: escapedAction, $options: 'i' };
    }
    if (query.from || query.to) {
      const createdAt: Record<string, Date> = {};
      if (query.from) createdAt.$gte = new Date(query.from);
      if (query.to) {
        const toDate = new Date(query.to);
        if (/^\\d{4}-\\d{2}-\\d{2}$/.test(query.to)) toDate.setUTCHours(23, 59, 59, 999);
        createdAt.$lte = toDate;
      }
      filter.createdAt = createdAt;
    }
    const [data, total] = await Promise.all([
      this.auditLogModel.find(filter as never)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate('actorId', 'displayName username role')
        .lean(),
      this.auditLogModel.countDocuments(filter as never),
    ]);
    return { data, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  }
}
