
import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';

import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';

import {
  AcademicYear,
  AcademicYearStatus,
} from './schemas/academic-year.schema.js';

import { Enrollment } from '../enrollments/schemas/enrollment.schema.js';

import { CreateAcademicYearDto } from './dto/create-academic-year.dto.js';
import { UpdateAcademicYearDto } from './dto/update-academic-year.dto.js';
import { QueryAcademicYearsDto } from './dto/query-academic-years.dto.js';

@Injectable()
export class AcademicYearsService {
  constructor(
    @InjectModel(AcademicYear.name)
    private readonly academicYearModel: Model<AcademicYear>,

    @InjectModel(Enrollment.name)
    private readonly enrollmentModel: Model<Enrollment>,
  ) {}

  // ----------------------------------
  // CREATE ACADEMIC YEAR
  // ----------------------------------

  async create(dto: CreateAcademicYearDto) {
    this.validateDateRange(dto.startDate, dto.endDate);

    const isCurrent = dto.isCurrent ?? false;
    const status =
      dto.status ??
      (isCurrent
        ? AcademicYearStatus.ACTIVE
        : AcademicYearStatus.UPCOMING);

    if (isCurrent && status === AcademicYearStatus.COMPLETED) {
      throw new BadRequestException(
        'A completed academic year cannot be current',
      );
    }

    try {
      const academicYear = await this.academicYearModel.create({
        name: dto.name.trim(),
        startDate: new Date(dto.startDate),
        endDate: new Date(dto.endDate),
        status,
        isCurrent: false,
      });

      if (isCurrent) {
        return this.setCurrent(academicYear._id.toString());
      }

      return academicYear;
    } catch (error) {
      this.handleDatabaseError(error);
    }
  }

  // ----------------------------------
  // GET ALL ACADEMIC YEARS
  // ----------------------------------

  async findAll(query: QueryAcademicYearsDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;

    const filter: Record<string, any> = {};

    if (query.status) {
      filter.status = query.status;
    }

    if (query.isCurrent !== undefined) {
      filter.isCurrent = query.isCurrent;
    }

    if (query.search?.trim()) {
      const search = query.search
        .trim()
        .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

      filter.name = {
        $regex: search,
        $options: 'i',
      };
    }

    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      this.academicYearModel
        .find(filter)
        .sort({ startDate: -1, _id: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),

      this.academicYearModel.countDocuments(filter),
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

  // ----------------------------------
  // GET CURRENT ACADEMIC YEAR
  // ----------------------------------

  async findCurrent() {
    const academicYear = await this.academicYearModel
      .findOne({ isCurrent: true })
      .lean();

    if (!academicYear) {
      throw new NotFoundException(
        'No current academic year has been configured',
      );
    }

    return academicYear;
  }

  // ----------------------------------
  // GET ACADEMIC YEAR BY ID
  // ----------------------------------

  async findOne(id: string) {
    this.validateObjectId(id);

    const academicYear = await this.academicYearModel
      .findById(id)
      .lean();

    if (!academicYear) {
      throw new NotFoundException('Academic year not found');
    }

    return academicYear;
  }

  // ----------------------------------
  // UPDATE ACADEMIC YEAR
  // ----------------------------------

  async update(id: string, dto: UpdateAcademicYearDto) {
    this.validateObjectId(id);

    const academicYear = await this.academicYearModel.findById(id);

    if (!academicYear) {
      throw new NotFoundException('Academic year not found');
    }

    if (dto.name !== undefined) {
      academicYear.name = dto.name.trim();
    }

    if (dto.startDate !== undefined) {
      academicYear.startDate = new Date(dto.startDate);
    }

    if (dto.endDate !== undefined) {
      academicYear.endDate = new Date(dto.endDate);
    }

    if (dto.status !== undefined) {
      academicYear.status = dto.status;
    }

    this.validateDateRange(
      academicYear.startDate,
      academicYear.endDate,
    );

    if (
      dto.isCurrent === true &&
      academicYear.status === AcademicYearStatus.COMPLETED
    ) {
      throw new BadRequestException(
        'A completed academic year cannot be current',
      );
    }

    if (dto.isCurrent === false) {
      academicYear.isCurrent = false;
    }

    if (academicYear.status === AcademicYearStatus.COMPLETED) {
      academicYear.isCurrent = false;
    }

    if (
      dto.status === AcademicYearStatus.UPCOMING &&
      dto.isCurrent === undefined
    ) {
      academicYear.isCurrent = false;
    }

    try {
      await academicYear.save();

      if (dto.isCurrent === true) {
        return this.setCurrent(id);
      }

      return academicYear;
    } catch (error) {
      this.handleDatabaseError(error);
    }
  }

  // ----------------------------------
  // SET CURRENT ACADEMIC YEAR
  // ----------------------------------

  async setCurrent(id: string) {
    this.validateObjectId(id);

    const academicYear = await this.academicYearModel.findById(id);

    if (!academicYear) {
      throw new NotFoundException('Academic year not found');
    }

    if (academicYear.status === AcademicYearStatus.COMPLETED) {
      throw new BadRequestException(
        'A completed academic year cannot be set as current',
      );
    }

    try {
      // Remove the current flag from every other academic year.
      await this.academicYearModel.updateMany(
        {
          isCurrent: true,
          _id: { $ne: new Types.ObjectId(id) },
        },
        {
          $set: { isCurrent: false },
        },
      );

      const updated = await this.academicYearModel.findByIdAndUpdate(
        id,
        {
          $set: {
            isCurrent: true,
            status: AcademicYearStatus.ACTIVE,
          },
        },
        {
          new: true,
          runValidators: true,
        },
      );

      if (!updated) {
        throw new NotFoundException('Academic year not found');
      }

      return updated;
    } catch (error) {
      this.handleDatabaseError(error);
    }
  }

  // ----------------------------------
  // DELETE ACADEMIC YEAR
  // ----------------------------------

  async remove(id: string) {
    this.validateObjectId(id);

    const academicYear = await this.academicYearModel.findById(id);

    if (!academicYear) {
      throw new NotFoundException('Academic year not found');
    }

    const enrollmentCount =
      await this.enrollmentModel.countDocuments({
        academicYearId: new Types.ObjectId(id),
      });

    if (enrollmentCount > 0) {
      throw new ConflictException(
        'This academic year cannot be deleted because student enrollments are linked to it',
      );
    }

    await this.academicYearModel.deleteOne({ _id: id });

    return {
      message: 'Academic year deleted successfully',
    };
  }

  // ----------------------------------
  // VALIDATE DATE RANGE
  // ----------------------------------

  private validateDateRange(
    startDate: string | Date,
    endDate: string | Date,
  ) {
    const start = new Date(startDate);
    const end = new Date(endDate);

    if (
      Number.isNaN(start.getTime()) ||
      Number.isNaN(end.getTime())
    ) {
      throw new BadRequestException('Invalid academic year dates');
    }

    if (start >= end) {
      throw new BadRequestException(
        'Academic year end date must be after its start date',
      );
    }
  }

  // ----------------------------------
  // OBJECT ID VALIDATION
  // ----------------------------------

  private validateObjectId(id: string) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid ID format');
    }
  }

  // ----------------------------------
  // DATABASE ERROR HANDLING
  // ----------------------------------

  private handleDatabaseError(error: unknown): never {
    if (
      error &&
      typeof error === 'object' &&
      Reflect.get(error, 'code') === 11000
    ) {
      throw new ConflictException(
        'An academic year with this name already exists, or another current academic year is already configured',
      );
    }

    throw error;
  }
}
