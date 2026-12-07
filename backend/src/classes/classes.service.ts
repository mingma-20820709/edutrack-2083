import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types, type QueryFilter } from 'mongoose';
import { SchoolClass } from './schemas/class.schema.js';
import { CreateClassDto } from './dto/create-class.dto.js';
import { UpdateClassDto } from './dto/update-class.dto.js';
import { QueryClassesDto } from './dto/query-classes.dto.js';
import { User, UserRole } from '../users/schemas/user.schema.js';

@Injectable()
export class ClassesService {
  constructor(
    @InjectModel(SchoolClass.name)
    private readonly classModel: Model<SchoolClass>,

    @InjectModel(User.name)
    private readonly userModel: Model<User>,
  ) {}

  async create(dto: CreateClassDto) {
    await this.validateClassTeacher(dto.classTeacherId);
    const { classTeacherId, ...classFields } = dto;
    try {
      return await this.classModel.create({
        ...classFields,
        className: dto.className.trim(),
        section: dto.section.trim().toUpperCase(),
        academicYear: dto.academicYear.trim(),
        ...(classTeacherId
          ? { classTeacherId: new Types.ObjectId(classTeacherId) }
          : {}),
        roomNumber: dto.roomNumber?.trim(),
        description: dto.description?.trim(),
      });
    } catch (error) {
      this.handleDatabaseError(error);
    }
  }

  async findAll(query: QueryClassesDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const filter: QueryFilter<SchoolClass> = {};

    if (query.academicYear?.trim()) {
      filter.academicYear = query.academicYear.trim();
    }

    if (query.isActive !== undefined) {
      filter.isActive = query.isActive;
    }

    if (query.search?.trim()) {
      const search = query.search
        .trim()
        .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { className: { $regex: search, $options: 'i' } },
        { section: { $regex: search, $options: 'i' } },
        { academicYear: { $regex: search, $options: 'i' } },
        { roomNumber: { $regex: search, $options: 'i' } },
      ];
    }

    const skip = (page - 1) * limit;
    const [data, total] = await Promise.all([
      this.classModel
        .find(filter)
        .populate('classTeacherId', 'displayName username')
        .sort({ academicYear: -1, className: 1, section: 1, _id: 1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      this.classModel.countDocuments(filter),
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

  async findOne(id: string) {
    this.validateObjectId(id);
    const schoolClass = await this.classModel
      .findById(id)
      .populate('classTeacherId', 'displayName username')
      .lean();

    if (!schoolClass) {
      throw new NotFoundException('Class not found');
    }

    return schoolClass;
  }

  async update(id: string, dto: UpdateClassDto) {
    this.validateObjectId(id);
    const schoolClass = await this.classModel.findById(id);

    if (!schoolClass) {
      throw new NotFoundException('Class not found');
    }

    if (dto.classTeacherId !== undefined) {
      await this.validateClassTeacher(dto.classTeacherId);
      schoolClass.classTeacherId = dto.classTeacherId
        ? new Types.ObjectId(dto.classTeacherId)
        : undefined;
    }

    if (dto.className !== undefined) {
      schoolClass.className = dto.className.trim();
    }
    if (dto.section !== undefined) {
      schoolClass.section = dto.section.trim().toUpperCase();
    }
    if (dto.academicYear !== undefined) {
      schoolClass.academicYear = dto.academicYear.trim();
    }
    if (dto.roomNumber !== undefined) {
      schoolClass.roomNumber = dto.roomNumber.trim();
    }
    if (dto.description !== undefined) {
      schoolClass.description = dto.description.trim();
    }
    if (dto.isActive !== undefined) {
      schoolClass.isActive = dto.isActive;
    }

    try {
      return await schoolClass.save();
    } catch (error) {
      this.handleDatabaseError(error);
    }
  }

  async activate(id: string) {
    return this.setActiveStatus(id, true);
  }

  async deactivate(id: string) {
    return this.setActiveStatus(id, false);
  }

  private async setActiveStatus(id: string, isActive: boolean) {
    this.validateObjectId(id);
    const schoolClass = await this.classModel.findByIdAndUpdate(
      id,
      { isActive },
      { new: true, runValidators: true },
    );

    if (!schoolClass) {
      throw new NotFoundException('Class not found');
    }

    return schoolClass;
  }

  private validateObjectId(id: string) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid ID format');
    }
  }

  private async validateClassTeacher(id?: string | null) {
    if (!id) return;
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid class teacher ID');
    }
    const teacher = await this.userModel
      .findOne({ _id: id, role: UserRole.TEACHER, isActive: true })
      .select('_id')
      .lean();
    if (!teacher) {
      throw new NotFoundException('Active teacher account not found');
    }
  }

  private handleDatabaseError(error: unknown): never {
    if (
      error &&
      typeof error === 'object' &&
      Reflect.get(error, 'code') === 11000
    ) {
      throw new ConflictException(
        'A class with this name, section, and academic year already exists',
      );
    }

    throw error;
  }
}
