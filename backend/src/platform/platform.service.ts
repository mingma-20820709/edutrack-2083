import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { School } from '../schools/schemas/school.schema.js';
import { User } from '../users/schemas/user.schema.js';

interface SchoolListQuery {
  search?: string;
  status?: 'active' | 'inactive';
  page?: string;
  limit?: string;
}

@Injectable()
export class PlatformService {
  constructor(
    @InjectModel(School.name) private readonly schoolModel: Model<School>,
    @InjectModel(User.name) private readonly userModel: Model<User>,
  ) {}

  async getSummary() {
    const [totalSchools, activeSchools, inactiveSchools, totalUsers] = await Promise.all([
      this.schoolModel.countDocuments({}).exec(),
      this.schoolModel.countDocuments({ isActive: true }).exec(),
      this.schoolModel.countDocuments({ isActive: false }).exec(),
      this.userModel.collection.countDocuments({}),
    ]);

    return {
      schools: { total: totalSchools, active: activeSchools, inactive: inactiveSchools },
      users: { total: totalUsers },
      generatedAt: new Date().toISOString(),
    };
  }

  async listSchools(query: SchoolListQuery) {
    const page = Math.max(Number.parseInt(query.page ?? '1', 10) || 1, 1);
    const limit = Math.min(Math.max(Number.parseInt(query.limit ?? '20', 10) || 20, 1), 100);
    const filter: Record<string, unknown> = {};

    if (query.status === 'active') filter.isActive = true;
    if (query.status === 'inactive') filter.isActive = false;
    if (query.search?.trim()) {
      const escaped = query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { name: { $regex: escaped, $options: 'i' } },
        { code: { $regex: escaped, $options: 'i' } },
        { contactEmail: { $regex: escaped, $options: 'i' } },
        { contactPhone: { $regex: escaped, $options: 'i' } },
      ];
    }

    const skip = (page - 1) * limit;
    const [schools, total] = await Promise.all([
      this.schoolModel.find(filter).sort({ createdAt: -1, _id: -1 }).skip(skip).limit(limit).lean().exec(),
      this.schoolModel.countDocuments(filter).exec(),
    ]);

    const data = await Promise.all(schools.map(async (school) => {
      const schoolId = new Types.ObjectId(String(school._id));
      const userCount = await this.userModel.collection.countDocuments({ schoolId });
      return {
        _id: String(school._id),
        name: school.name,
        code: school.code,
        contactEmail: school.contactEmail,
        contactPhone: school.contactPhone,
        administratorId: school.administratorId ? String(school.administratorId) : null,
        isActive: school.isActive,
        createdAt: school.createdAt,
        updatedAt: school.updatedAt,
        userCount,
      };
    }));

    return {
      data,
      pagination: {
        total, page, limit,
        totalPages: Math.ceil(total / limit),
        hasNextPage: skip + data.length < total,
        hasPreviousPage: page > 1,
      },
    };
  }
}
