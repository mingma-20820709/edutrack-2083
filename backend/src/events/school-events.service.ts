import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import { SchoolEvent } from './schemas/school-event.schema.js';
import { CreateSchoolEventDto, ListSchoolEventsQueryDto } from './dto/school-events.dto.js';

@Injectable()
export class SchoolEventsService {
  constructor(
    @InjectModel(SchoolEvent.name) private readonly eventModel: Model<SchoolEvent>,
  ) {}

  async create(dto: CreateSchoolEventDto, userId: string, schoolId: string) {
    const startsAt = new Date(dto.startsAt);
    const endsAt = dto.endsAt ? new Date(dto.endsAt) : undefined;
    if (Number.isNaN(startsAt.getTime()) || (endsAt && Number.isNaN(endsAt.getTime()))) {
      throw new BadRequestException('Enter valid event dates');
    }
    if (endsAt && endsAt < startsAt) {
      throw new BadRequestException('Event end cannot be earlier than its start');
    }
    if (!isValidObjectId(userId)) throw new BadRequestException('Invalid creator ID');
    if (!isValidObjectId(schoolId)) throw new BadRequestException('A valid school context is required');

    const organizerIds = [...new Set([...(dto.organizerIds ?? []), userId])]
      .map((id) => new Types.ObjectId(id));
    return this.eventModel.create({
      ...dto,
      schoolId: new Types.ObjectId(schoolId),
      moduleRecordId: dto.moduleRecordId ? new Types.ObjectId(dto.moduleRecordId) : undefined,
      academicYearId: dto.academicYearId ? new Types.ObjectId(dto.academicYearId) : undefined,
      startsAt,
      endsAt,
      status: dto.status ?? 'scheduled',
      organizerIds,
      createdBy: new Types.ObjectId(userId),
      tags: [...new Set((dto.tags ?? []).map((tag) => tag.trim()).filter(Boolean))],
    });
  }

  async findAll(query: ListSchoolEventsQueryDto, schoolId: string) {
    if (!isValidObjectId(schoolId)) throw new BadRequestException('A valid school context is required');
    const filter: Record<string, unknown> = { schoolId: new Types.ObjectId(schoolId) };
    if (query.activityType) filter.activityType = query.activityType;
    if (query.status) filter.status = query.status;
    if (query.academicYearId) filter.academicYearId = new Types.ObjectId(query.academicYearId);
    return this.eventModel.find(filter)
      .populate('academicYearId', 'name startDate endDate')
      .populate('createdBy', 'displayName username')
      .populate('organizerIds', 'displayName username role')
      .sort({ startsAt: 1 })
      .lean();
  }

  async findOne(id: string, schoolId: string) {
    if (!isValidObjectId(id)) throw new BadRequestException('Invalid event ID');
    if (!isValidObjectId(schoolId)) throw new BadRequestException('A valid school context is required');
    const event = await this.eventModel.findOne({ _id: id, schoolId: new Types.ObjectId(schoolId) })
      .populate('academicYearId', 'name startDate endDate')
      .populate('createdBy', 'displayName username')
      .populate('organizerIds', 'displayName username role')
      .lean();
    if (!event) throw new NotFoundException('Event not found');
    return event;
  }
}
