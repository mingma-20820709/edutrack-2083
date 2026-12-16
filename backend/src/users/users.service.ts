
import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  UnauthorizedException,
  ForbiddenException,
} from '@nestjs/common';

import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import bcrypt from 'bcryptjs';
import { randomBytes } from 'crypto';

import { User, UserDocument, UserRole } from './schemas/user.schema.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { QueryUsersDto } from './dto/query-users.dto.js';
import { getCurrentSchoolId } from '../schools/school-context.js';

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name)
    private readonly userModel: Model<User>,
  ) {}

  // ----------------------------------
  // CREATE USER
  // ----------------------------------

  async create(dto: CreateUserDto) {
    if ((dto.role as UserRole) === UserRole.PLATFORM_ADMIN) {
      throw new ForbiddenException('Platform administrator accounts cannot be created by school administrators');
    }
    if (dto.role === UserRole.LEVEL_COORDINATOR && !dto.attendanceLevel) {
      throw new BadRequestException('Choose the attendance level for this coordinator');
    }
    const email = dto.email.toLowerCase().trim();
    const username = dto.username?.trim().toLowerCase();

    this.validatePassword(dto.password);

    const existingEmail = await this.userModel.findOne({ email });

    if (existingEmail) {
      throw new ConflictException('Email already exists');
    }

    if (username) {
      const existingUsername = await this.userModel.findOne({
        username,
      });

      if (existingUsername) {
        throw new ConflictException('Username already exists');
      }
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);
    const schoolId = getCurrentSchoolId();
    if (!schoolId) {
      throw new ForbiddenException('School context is required');
    }

    try {
      const user = await this.userModel.create({
        schoolId,
        email,
        username,
        displayName: dto.displayName?.trim(),
        displayNameNepali: dto.displayNameNepali?.trim(),
        phoneNumber: dto.phoneNumber?.trim(),
        occupation: dto.occupation?.trim(),
        employerName: dto.employerName?.trim(),
        workplaceAddress: dto.workplaceAddress?.trim(),
        permanentAddress: dto.permanentAddress?.trim(),
        temporaryAddress: dto.temporaryAddress?.trim(),
        passwordHash,
        role: dto.role,
        attendanceLevel: dto.attendanceLevel,
        isActive: dto.isActive ?? true,
      });

      return this.toSafeUser(user);
    } catch (error) {
      if (this.isDuplicateKeyError(error)) {
        throw new ConflictException(
          'Email or username already exists',
        );
      }

      throw error;
    }
  }


  async createProvisionedAccount(data: {
    username: string;
    email?: string;
    phoneNumber?: string;
    displayName?: string;
    displayNameNepali?: string;
    occupation?: string;
    employerName?: string;
    workplaceAddress?: string;
    permanentAddress?: string;
    temporaryAddress?: string;
    spouseName?: string;
    spousePhoneNumber?: string;
    spouseOccupation?: string;
    spouseEmployerName?: string;
    spouseWorkplaceAddress?: string;
    profileImage?: string;
    role: UserRole.STUDENT | UserRole.PARENT;
  }) {
    const username = data.username.trim().toLowerCase();

    const email = data.email?.trim().toLowerCase() || undefined;

    if (!username) {
      throw new BadRequestException(
        'Username is required',
      );
    }

    const existingUsername = await this.userModel.findOne({
      username,
    });

    if (existingUsername) {
      throw new ConflictException(
        'Username already exists',
      );
    }

    if (email) {
      const existingEmail = await this.userModel.findOne({
        email,
      });

      if (existingEmail) {
        throw new ConflictException(
          'Email already exists',
        );
      }
    }

    // Generate a cryptographically secure temporary password.
    const temporaryPassword = randomBytes(24).toString('base64url');
    const schoolId = getCurrentSchoolId();
    if (!schoolId) {
      throw new ForbiddenException('School context is required');
    }

    const passwordHash = await bcrypt.hash(
      temporaryPassword,
      12,
    );

    try {
      const user = await this.userModel.create({
        schoolId,
        username,
        email,
        phoneNumber: data.phoneNumber?.trim(),
        displayName: data.displayName?.trim(),
        displayNameNepali: data.displayNameNepali?.trim(),
        occupation: data.occupation?.trim(),
        employerName: data.employerName?.trim(),
        workplaceAddress: data.workplaceAddress?.trim(),
        permanentAddress: data.permanentAddress?.trim(),
        temporaryAddress: data.temporaryAddress?.trim(),
        spouseName: data.spouseName?.trim(),
        spousePhoneNumber: data.spousePhoneNumber?.trim(),
        spouseOccupation: data.spouseOccupation?.trim(),
        spouseEmployerName: data.spouseEmployerName?.trim(),
        spouseWorkplaceAddress: data.spouseWorkplaceAddress?.trim(),
        profileImage: data.profileImage?.trim(),
        passwordHash,
        role: data.role,
        isActive: true,
        mustChangePassword: true,
      });

      return {
        user: this.toSafeUser(user),
        temporaryPassword,
      };
    } catch (error) {
      if (this.isDuplicateKeyError(error)) {
        throw new ConflictException(
          'Username or email already exists',
        );
      }

      throw error;
    }
  }


  // ----------------------------------
  // GET ALL USERS
  // ----------------------------------

  async findAll(query: QueryUsersDto) {
    const page = query.page || 1;
    const limit = query.limit || 10;

    const filter: Record<string, any> = {};

    if (query.role) {
      filter.role = query.role;
    }

    if (query.isActive !== undefined) {
      filter.isActive = query.isActive;
    }

    if (query.search?.trim()) {
      const search = query.search
        .trim()
        .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

      filter.$or = [
        { email: { $regex: search, $options: 'i' } },
        { username: { $regex: search, $options: 'i' } },
      ];
    }

    const skip = (page - 1) * limit;

    const [users, total] = await Promise.all([
      this.userModel
        .find(filter)
        .select('-passwordHash -refreshTokenHash -passwordChangedAt')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),

      this.userModel.countDocuments(filter),
    ]);

    return {
      data: users,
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
  // GET USER BY ID
  // ----------------------------------

  async findOne(id: string) {
    const user = await this.userModel
      .findById(id)
      .select('-passwordHash -refreshTokenHash -passwordChangedAt')
      .lean();

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  // ----------------------------------
  // INTERNAL: FIND USER FOR AUTH
  // ----------------------------------

    
  async findByIdentifierForAuth(identifier: string) {
    const normalized = identifier.trim().toLowerCase();

    const escaped = normalized.replace(
      /[.*+?^${}()|[\]\\]/g,
      '\\$&',
    );

    return this.userModel
      .findOne({
        $or: [
          { email: normalized },
          { phoneNumber: identifier.trim() },
          {
            username: {
              $regex: `^${escaped}$`,
              $options: 'i',
            },
          },
        ],
      })
      .select('+passwordHash +refreshTokenHash')
      .exec();
  }

  async findForPasswordRecovery(identifier: string) {
    const normalized = identifier.trim().toLowerCase();
    const escaped = normalized.replace(
      /[.*+?^${}()|[\]\\]/g,
      '\\$&',
    );

    return this.userModel.findOne({
      $or: [
        { email: normalized },
        { phoneNumber: identifier.trim() },
        { username: { $regex: `^${escaped}$`, $options: 'i' } },
      ],
    }).select('email phoneNumber isActive').exec();
  }


  async findByIdForAuth(id: string) {
    return this.userModel
      .findById(id)
      .select('+refreshTokenHash')
      .exec();
  }

  async setRefreshTokenHash(
    id: string,
    refreshTokenHash: string,
  ): Promise<void> {
    await this.userModel.findByIdAndUpdate(
      id,
      {
        $set: {
          refreshTokenHash,
          lastLogin: new Date(),
        },
      },
    ).exec();
  }

  async clearRefreshTokenHash(id: string): Promise<void> {
    await this.userModel.findByIdAndUpdate(
      id,
      {
        $unset: {
          refreshTokenHash: 1,
        },
      },
    ).exec();
  }

  // ----------------------------------
  // UPDATE USER
  // ----------------------------------

  async update(id: string, dto: UpdateUserDto) {
    if ((dto.role as UserRole | undefined) === UserRole.PLATFORM_ADMIN) {
      throw new ForbiddenException('School administrators cannot grant platform administrator access');
    }
    const user = await this.userModel.findById(id);
    if (user?.role === UserRole.PLATFORM_ADMIN) {
      throw new ForbiddenException('Platform administrator accounts cannot be managed by school administrators');
    }

    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Protect the only active administrator.
    const removesAdminAccess =
      user.role === UserRole.ADMIN &&
      user.isActive &&
      (
        (dto.role !== undefined && dto.role !== UserRole.ADMIN) ||
        dto.isActive === false
      );

    if (removesAdminAccess) {
      await this.ensureNotLastActiveAdmin(user);
    }

    if (dto.email) {
      const email = dto.email.toLowerCase().trim();

      const existing = await this.userModel.findOne({
        email,
        _id: { $ne: id },
      });

      if (existing) {
        throw new ConflictException('Email already exists');
      }

      user.email = email;
    }

    if (dto.username !== undefined) {
      const username = dto.username.trim().toLowerCase() || undefined;

      if (username) {
        const existing = await this.userModel.findOne({
          username,
          _id: { $ne: id },
        });

        if (existing) {
          throw new ConflictException('Username already exists');
        }
      }

      user.username = username;
    }

    if (dto.role !== undefined) {
      user.role = dto.role;
    }

    if (dto.attendanceLevel !== undefined) {
      user.attendanceLevel = dto.attendanceLevel;
    }
    if (user.role === UserRole.LEVEL_COORDINATOR && !user.attendanceLevel) {
      throw new BadRequestException('Choose the attendance level for this coordinator');
    }

    if (dto.displayName !== undefined) {
      user.displayName = dto.displayName.trim() || undefined;
    }

    if (dto.displayNameNepali !== undefined) {
      user.displayNameNepali = dto.displayNameNepali.trim() || undefined;
    }

    if (dto.phoneNumber !== undefined) {
      user.phoneNumber = dto.phoneNumber.trim() || undefined;
    }

    if (dto.spouseName !== undefined) {
      user.spouseName = dto.spouseName.trim() || undefined;
    }

    if (dto.spousePhoneNumber !== undefined) {
      user.spousePhoneNumber = dto.spousePhoneNumber.trim() || undefined;
    }

    if (dto.occupation !== undefined) {
      user.occupation = dto.occupation.trim() || undefined;
    }

    if (dto.employerName !== undefined) {
      user.employerName = dto.employerName.trim() || undefined;
    }

    if (dto.workplaceAddress !== undefined) {
      user.workplaceAddress = dto.workplaceAddress.trim() || undefined;
    }

    if (dto.permanentAddress !== undefined) {
      user.permanentAddress = dto.permanentAddress.trim() || undefined;
    }

    if (dto.temporaryAddress !== undefined) {
      user.temporaryAddress = dto.temporaryAddress.trim() || undefined;
    }

    if (dto.spouseOccupation !== undefined) {
      user.spouseOccupation = dto.spouseOccupation.trim() || undefined;
    }

    if (dto.spouseEmployerName !== undefined) {
      user.spouseEmployerName = dto.spouseEmployerName.trim() || undefined;
    }

    if (dto.spouseWorkplaceAddress !== undefined) {
      user.spouseWorkplaceAddress = dto.spouseWorkplaceAddress.trim() || undefined;
    }

    if (dto.profileImage !== undefined) {
      user.profileImage = dto.profileImage.trim() || undefined;
    }

    if (dto.isActive !== undefined) {
      user.isActive = dto.isActive;
    }

    if (dto.isEmailVerified !== undefined) {
      user.isEmailVerified = dto.isEmailVerified;
    }

    try {
      await user.save();
    } catch (error) {
      if (this.isDuplicateKeyError(error)) {
        throw new ConflictException(
          'Email or username already exists',
        );
      }

      throw error;
    }

    return this.toSafeUser(user);
  }

  // ----------------------------------
  // ACTIVATE USER
  // ----------------------------------

  async activate(id: string) {
    return this.setActiveStatus(id, true);
  }

  // ----------------------------------
  // DEACTIVATE USER
  // ----------------------------------

  async deactivate(id: string) {
    return this.setActiveStatus(id, false);
  }

  private async setActiveStatus(id: string, isActive: boolean) {
    const user = await this.userModel.findById(id);

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (user.role === UserRole.PLATFORM_ADMIN) {
      throw new ForbiddenException('Platform administrator accounts cannot be activated or deactivated by school administrators');
    }

    if (!isActive && user.role === UserRole.ADMIN && user.isActive) {
      await this.ensureNotLastActiveAdmin(user);
    }

    user.isActive = isActive;
    await user.save();

    // A deactivated user must not keep an existing refresh session.
    if (!isActive) {
      await this.clearRefreshTokenHash(id);
    }

    return this.toSafeUser(user);
  }

  // ----------------------------------
  // LAST ACTIVE ADMIN PROTECTION
  // ----------------------------------

  private async ensureNotLastActiveAdmin(user: UserDocument) {
    const activeAdminCount = await this.userModel.countDocuments({
      role: UserRole.ADMIN,
      isActive: true,
    });

    if (activeAdminCount <= 1) {
      throw new ForbiddenException(
        'You cannot deactivate or change the role of the last active administrator',
      );
    }
  }

  // ----------------------------------
  // CHANGE PASSWORD
  // ----------------------------------

  async changePassword(
    id: string,
    currentPassword: string,
    newPassword: string,
  ) {
    this.validatePassword(newPassword);

    const user = await this.userModel
      .findById(id)
      .select('+passwordHash');

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const matches = await bcrypt.compare(
      currentPassword,
      user.passwordHash,
    );

    if (!matches) {
      throw new UnauthorizedException(
        'Current password is incorrect',
      );
    }

    // Persist all password-state fields on the same tenant-scoped document.
    // This avoids relying on query-update middleware for the mustChangePassword
    // flag and makes the change explicit before the user is logged out.
    user.passwordHash = await bcrypt.hash(newPassword, 12);
    user.passwordChangedAt = new Date();
    user.mustChangePassword = false;
    user.refreshTokenHash = undefined;
    await user.save();

    // Read the persisted value back so we never report success while the
    // account would still be forced through the temporary-password flow.
    const persistedUser = await this.userModel
      .findById(id)
      .select('+passwordHash')
      .exec();

    if (!persistedUser || persistedUser.mustChangePassword !== false) {
      throw new BadRequestException(
        'The password was updated, but the account security status could not be confirmed. Please contact your school administrator.',
      );
    }

    return {
      message: 'Password changed successfully. Please log in again.',
    };
  }

  async resetPassword(
    id: string,
    newPassword: string,
    recoveryChannel: 'email' | 'sms',
  ) {
    this.validatePassword(newPassword);
    const passwordHash = await bcrypt.hash(newPassword, 12);
    const result = await this.userModel.findByIdAndUpdate(
      { _id: id, isActive: true },
      {
        $set: {
          passwordHash,
          passwordChangedAt: new Date(),
          mustChangePassword: false,
          ...(recoveryChannel === 'email'
            ? { isEmailVerified: true }
            : { isPhoneVerified: true }),
        },
        $unset: {
          refreshTokenHash: 1,
        },
      },
      { new: true, runValidators: true },
    ).exec();

    if (!result) {
      throw new NotFoundException('User account is unavailable');
    }
  }

  // ----------------------------------
  // PASSWORD VALIDATION
  // ----------------------------------

  private validatePassword(password: string) {
    if (Buffer.byteLength(password, 'utf8') > 72) {
      throw new BadRequestException(
        'Password must not exceed 72 bytes',
      );
    }
  }

  // ----------------------------------
  // SAFE USER RESPONSE
  // ----------------------------------

  private toSafeUser(user: UserDocument) {
    const result = user.toObject();

    const {
      passwordHash,
      refreshTokenHash,
      passwordChangedAt,
      ...safeUser
    } = result;

    return safeUser;
  }

  // ----------------------------------
  // MONGODB DUPLICATE KEY CHECK
  // ----------------------------------

  private isDuplicateKeyError(error: unknown): boolean {
    if (!error || typeof error !== 'object') {
      return false;
    }

    return Reflect.get(error, 'code') === 11000;
  }

  
  async deleteProvisionedAccount(id: string): Promise<void> {
    await this.userModel.deleteOne({
      _id: id,
      role: {
        $in: [UserRole.STUDENT, UserRole.PARENT],
      },
    }).exec();
  }

}



