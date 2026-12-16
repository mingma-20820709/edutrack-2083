import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { randomBytes } from 'node:crypto';
import { UsersService } from '../users/users.service.js';
import { UserRole } from '../users/schemas/user.schema.js';
import { RegisterSchoolDto } from './dto/register-school.dto.js';
import { School } from './schemas/school.schema.js';
import { withSchoolId } from './school-context.js';

@Injectable()
export class SchoolsService {
  constructor(
    @InjectModel(School.name)
    private readonly schoolModel: Model<School>,
    private readonly usersService: UsersService,
  ) {}

  async register(dto: RegisterSchoolDto) {
    const school = await this.schoolModel.create({
      name: dto.schoolName.trim(),
      code: `EDU-${randomBytes(5).toString('hex').toUpperCase()}`,
      contactEmail: dto.email.trim().toLowerCase(),
      contactPhone: dto.phoneNumber,
    });

    try {
      const administrator = await withSchoolId(
        school._id.toString(),
        () => this.usersService.create({
          email: dto.email,
          username: dto.username,
          password: dto.password,
          role: UserRole.ADMIN,
          displayName: dto.administratorName.trim(),
          phoneNumber: dto.phoneNumber,
        }),
      );

      school.administratorId = administrator._id;
      await school.save();

      return {
        message: 'School registration successful',
        school: {
          id: school._id.toString(),
          name: school.name,
          code: school.code,
        },
        administrator: {
          id: administrator._id.toString(),
          displayName: administrator.displayName,
          email: administrator.email,
          username: administrator.username,
        },
      };
    } catch (error) {
      await this.schoolModel.deleteOne({ _id: school._id }).exec();
      throw error;
    }
  }

  async isActiveById(schoolId: string): Promise<boolean> {
    const school = await this.schoolModel.findById(schoolId).select('isActive').lean().exec();
    return Boolean(school?.isActive);
  }

  async findByCode(code: string) {
    const school = await this.schoolModel.findOne({
      code: code.trim().toUpperCase(),
      isActive: true,
    }).lean();

    if (!school) {
      throw new NotFoundException('School not found');
    }
    return school;
  }

  async findByCodeOrNull(code: string) {
    return this.schoolModel.findOne({
      code: code.trim().toUpperCase(),
      isActive: true,
    }).lean();
  }
}
