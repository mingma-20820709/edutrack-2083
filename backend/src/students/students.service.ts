
import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';

import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { createHash, randomBytes } from 'crypto';
import { ParentStudent, ParentRelationship } from '../parent-students/schemas/parent-student.schema.js';

import {
  Student,
  StudentStatus,
} from './schemas/student.schema.js';

import { User } from '../users/schemas/user.schema.js';

import { UsersService } from '../users/users.service.js';
import { UserRole } from '../users/schemas/user.schema.js';
import { SchoolClass } from '../classes/schemas/class.schema.js';

import { CreateStudentDto } from './dto/create-student.dto.js';
import { UpdateStudentDto } from './dto/update-student.dto.js';
import { QueryStudentsDto } from './dto/query-students.dto.js';

@Injectable()
export class StudentsService {
  constructor(
    @InjectModel(Student.name)
    private readonly studentModel: Model<Student>,

    @InjectModel(ParentStudent.name)
    private readonly parentStudentModel: Model<ParentStudent>,

    @InjectModel(User.name)
    private readonly userModel: Model<User>,

    @InjectModel(SchoolClass.name)
    private readonly classModel: Model<SchoolClass>,

    private readonly usersService: UsersService,
  ) {}

  // ----------------------------------
  // CREATE STUDENT
  // ----------------------------------


async create(dto: CreateStudentDto) {
  const admissionNumber = dto.admissionNumber.trim().toUpperCase();

  const existingStudent = await this.studentModel.findOne({
    admissionNumber,
  });

  if (existingStudent) {
    throw new ConflictException('Admission number already exists');
  }

  const createAccount = dto.createAccount ?? true;
  const createParentAccount = dto.createParentAccount ?? false;

  if (dto.userId && createAccount) {
    throw new BadRequestException(
      'Set createAccount to false when linking an existing user account',
    );
  }

  if (dto.userId) {
    await this.validateUser(dto.userId);
    await this.ensureUserNotLinked(dto.userId);
  }

  if (dto.currentClassId) {
    await this.validateClass(dto.currentClassId);
  }

  if (
    createParentAccount &&
    !dto.guardianEmail &&
    !dto.guardianPhone
  ) {
    throw new BadRequestException(
      'A guardian email or phone number is required to create a parent account',
    );
  }

  let student: any;
  let studentAccount:
    | { user: any; temporaryPassword: string }
    | undefined;

  let parentAccount:
    | { user: any; temporaryPassword: string }
    | undefined;

  let parentUser: any;
  let parentLink: any;

  try {
    student = await this.studentModel.create({
      admissionNumber,
      firstName: dto.firstName.trim(),
      middleName: dto.middleName?.trim() ?? '',
      lastName: dto.lastName.trim(),
      gender: dto.gender,
      dateOfBirth: dto.dateOfBirth
        ? new Date(dto.dateOfBirth)
        : undefined,
      guardianName: dto.guardianName,
      guardianPhone: dto.guardianPhone,
      guardianEmail: dto.guardianEmail?.trim().toLowerCase(),
      address: dto.address,
      admissionDate: dto.admissionDate
        ? new Date(dto.admissionDate)
        : new Date(),
      status: dto.status ?? StudentStatus.ACTIVE,
      profileImage: dto.profileImage,
      userId: dto.userId
        ? new Types.ObjectId(dto.userId)
        : undefined,
      currentClassId: dto.currentClassId
        ? new Types.ObjectId(dto.currentClassId)
        : undefined,
    });

    // Create the student's login account.
    if (createAccount) {
      const username = this.generateStudentUsername(admissionNumber);

      studentAccount = await this.usersService.createProvisionedAccount({
        username,
        role: UserRole.STUDENT,
      });

      student.userId = new Types.ObjectId(
        studentAccount.user._id.toString(),
      );

      await student.save();
    }

    // Create or reuse the parent's login account, if requested.
    if (createParentAccount) {
      const guardianEmail = dto.guardianEmail?.trim().toLowerCase();
      const guardianPhone = dto.guardianPhone?.trim();

      let parentUsername: string | undefined;

      if (guardianEmail) {
        parentUser = await this.userModel.findOne({
          email: guardianEmail,
        });
      } else if (guardianPhone) {
        const phoneHash = createHash('sha256')
          .update(guardianPhone)
          .digest('hex')
          .slice(0, 12);

        parentUsername = `par-${phoneHash}`;

        parentUser = await this.userModel.findOne({
          username: parentUsername,
        });
      }

      if (parentUser) {
        if (parentUser.role !== UserRole.PARENT) {
          throw new ConflictException(
            'This guardian contact is already linked to a non-parent account',
          );
        }

        if (!parentUser.isActive) {
          throw new BadRequestException(
            'The existing parent account is inactive',
          );
        }
      } else {
        if (!parentUsername) {
          const emailPrefix = guardianEmail!
            .split('@')[0]
            .toLowerCase()
            .replace(/[^a-z0-9]/g, '')
            .slice(0, 12) || 'parent';

          parentUsername = `par-${emailPrefix}-${randomBytes(3).toString('hex')}`;
        }

        parentAccount = await this.usersService.createProvisionedAccount({
          username: parentUsername,
          email: guardianEmail,
          role: UserRole.PARENT,
        });

        parentUser = parentAccount.user;
      }

      // Link the parent account to this student.
      parentLink = await this.parentStudentModel.create({
        parentUserId: new Types.ObjectId(parentUser._id.toString()),
        studentId: student._id,
        relationship:
          dto.parentRelationship ?? ParentRelationship.GUARDIAN,
        isPrimaryContact: true,
        canViewResults: true,
        canViewAttendance: true,
        canReceiveNotifications: true,
        isActive: true,
      });
    }

    return {
      message: 'Student registered successfully',
      student,
      account: studentAccount
        ? {
            username: studentAccount.user.username,
            temporaryPassword: studentAccount.temporaryPassword,
            mustChangePassword: true,
          }
        : null,
      parentAccount: parentAccount
        ? {
            username: parentAccount.user.username,
            temporaryPassword: parentAccount.temporaryPassword,
            mustChangePassword: true,
          }
        : parentUser
          ? {
              username: parentUser.username,
              accountReused: true,
            }
          : null,
    };
  } catch (error) {
    // Remove the relationship first, if it was created.
    if (parentLink?._id) {
      await this.parentStudentModel
        .deleteOne({ _id: parentLink._id })
        .exec();
    }

    // Remove the student if registration failed.
    if (student?._id) {
      await this.studentModel
        .deleteOne({ _id: student._id })
        .exec();
    }

    // Remove only accounts created during this registration.
    if (studentAccount?.user?._id) {
      await this.usersService.deleteProvisionedAccount(
        studentAccount.user._id.toString(),
      );
    }

    if (parentAccount?.user?._id) {
      await this.usersService.deleteProvisionedAccount(
        parentAccount.user._id.toString(),
      );
    }

    if (this.isDuplicateKeyError(error)) {
      throw new ConflictException(
        'Admission number, username, email, or parent-student link already exists',
      );
    }

    throw error;
  }
}


  private generateStudentUsername(
    admissionNumber: string,
  ): string {
    const base = admissionNumber
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '')
      .slice(0, 16) || 'student';

    const suffix = randomBytes(3).toString('hex');

    return `stu-${base}-${suffix}`;
  }



  // ----------------------------------
  // GET ALL STUDENTS
  // ----------------------------------

  
async findAll(query: QueryStudentsDto) {
  const page = query.page ?? 1;
  const limit = query.limit ?? 10;

  const filter: Record<string, any> = {};

  if (query.status) {
    filter.status = query.status;
  }

  if (query.gender) {
    filter.gender = query.gender;
  }

  if (query.currentClassId) {
    filter.currentClassId = new Types.ObjectId(
      query.currentClassId,
    );
  }

  if (query.search?.trim()) {
    const search = query.search
      .trim()
      .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    filter.$or = [
      { admissionNumber: { $regex: search, $options: 'i' } },
      { firstName: { $regex: search, $options: 'i' } },
      { middleName: { $regex: search, $options: 'i' } },
      { lastName: { $regex: search, $options: 'i' } },
      { guardianName: { $regex: search, $options: 'i' } },
      { guardianPhone: { $regex: search, $options: 'i' } },
      { guardianEmail: { $regex: search, $options: 'i' } },
    ];
  }

  const skip = (page - 1) * limit;

  const sortBy = query.sortBy ?? 'createdAt';
  const sortOrder = query.sortOrder === 'asc' ? 1 : -1;

  const [students, total] = await Promise.all([
    this.studentModel
      .find(filter)
      .populate('userId', 'email username role isActive')
      .populate('currentClassId', 'className section academicYear')
      .sort({
        [sortBy]: sortOrder,
        _id: -1,
      })
      .skip(skip)
      .limit(limit)
      .lean(),

    this.studentModel.countDocuments(filter),
  ]);

  // Fetch parent relationships for the current page.
  const studentIds = students.map((student) => student._id);

  const parentLinks = studentIds.length
    ? await this.parentStudentModel
        .find({
          studentId: { $in: studentIds },
          isActive: true,
        })
        .populate('parentUserId', 'username email role isActive')
        .lean()
    : [];

  const parentLinksByStudent = new Map<string, any[]>();

  for (const link of parentLinks) {
    const studentId = link.studentId.toString();

    const existing = parentLinksByStudent.get(studentId) ?? [];
    existing.push(link);

    parentLinksByStudent.set(studentId, existing);
  }

  const data = students.map((student) => ({
    ...student,
    parentLinks:
      parentLinksByStudent.get(student._id.toString()) ?? [],
  }));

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
    sorting: {
      sortBy,
      sortOrder: query.sortOrder ?? 'desc',
    },
    filters: {
      search: query.search ?? null,
      status: query.status ?? null,
      gender: query.gender ?? null,
      currentClassId: query.currentClassId ?? null,
    },
  };
}


  // ----------------------------------
  // GET STUDENT BY ID
  // ----------------------------------


async findOne(id: string) {
  this.validateObjectId(id);

  const student = await this.studentModel
    .findById(id)
    .populate('userId', 'email username role isActive')
    .populate('currentClassId', 'className section academicYear')
    .lean();

  if (!student) {
    throw new NotFoundException('Student not found');
  }

  const parentLinks = await this.parentStudentModel
    .find({
      studentId: new Types.ObjectId(id),
      isActive: true,
    })
    .populate('parentUserId', 'username email role isActive')
    .lean();

  return {
    ...student,
    parentLinks,
  };
}

  // ----------------------------------
  // UPDATE STUDENT
  // ----------------------------------

  async update(id: string, dto: UpdateStudentDto) {
    this.validateObjectId(id);

    const student = await this.studentModel.findById(id);

    if (!student) {
      throw new NotFoundException('Student not found');
    }

    if (dto.admissionNumber !== undefined) {
      const admissionNumber = dto.admissionNumber
        .trim()
        .toUpperCase();

      const existing = await this.studentModel.findOne({
        admissionNumber,
        _id: { $ne: id },
      });

      if (existing) {
        throw new ConflictException(
          'Admission number already exists',
        );
      }

      student.admissionNumber = admissionNumber;
    }

    if (dto.userId !== undefined) {
      await this.validateUser(dto.userId);
      await this.ensureUserNotLinked(dto.userId, id);

      student.userId = new Types.ObjectId(dto.userId);
    }

    if (dto.currentClassId !== undefined) {
      await this.validateClass(dto.currentClassId);

      student.currentClassId = new Types.ObjectId(
        dto.currentClassId,
      );
    }

    if (dto.firstName !== undefined) {
      student.firstName = dto.firstName.trim();
    }

    if (dto.middleName !== undefined) {
      student.middleName = dto.middleName.trim();
    }

    if (dto.lastName !== undefined) {
      student.lastName = dto.lastName.trim();
    }

    if (dto.gender !== undefined) {
      student.gender = dto.gender;
    }

    if (dto.dateOfBirth !== undefined) {
      student.dateOfBirth = new Date(dto.dateOfBirth);
    }

    if (dto.guardianName !== undefined) {
      student.guardianName = dto.guardianName.trim();
    }

    if (dto.guardianPhone !== undefined) {
      student.guardianPhone = dto.guardianPhone.trim();
    }

    if (dto.guardianEmail !== undefined) {
  student.guardianEmail = dto.guardianEmail
    .trim()
    .toLowerCase();
}

    if (dto.address !== undefined) {
      student.address = dto.address.trim();
    }

    if (dto.status !== undefined) {
      student.status = dto.status;
    }

    if (dto.admissionDate !== undefined) {
      student.admissionDate = new Date(dto.admissionDate);
    }

    if (dto.profileImage !== undefined) {
      student.profileImage = dto.profileImage;
    }

    try {
      await student.save();
    } catch (error) {
      if (this.isDuplicateKeyError(error)) {
        throw new ConflictException(
          'Admission number already exists',
        );
      }

      throw error;
    }

    return student;
  }

  // ----------------------------------
  // ACTIVATE STUDENT
  // ----------------------------------

  async activate(id: string) {
    return this.changeStatus(id, StudentStatus.ACTIVE);
  }

  // ----------------------------------
  // DEACTIVATE STUDENT
  // ----------------------------------

  async deactivate(id: string) {
    return this.changeStatus(id, StudentStatus.INACTIVE);
  }

  // ----------------------------------
  // TRANSFER STUDENT
  // ----------------------------------

  async transfer(id: string) {
    return this.changeStatus(id, StudentStatus.TRANSFERRED);
  }

  // ----------------------------------
  // GRADUATE STUDENT
  // ----------------------------------

  async graduate(id: string) {
    return this.changeStatus(id, StudentStatus.GRADUATED);
  }

  // ----------------------------------
  // CHANGE STATUS
  // ----------------------------------

  private async changeStatus(
    id: string,
    status: StudentStatus,
  ) {
    this.validateObjectId(id);

    const student = await this.studentModel.findByIdAndUpdate(
      id,
      { status },
      { new: true, runValidators: true },
    );

    if (!student) {
      throw new NotFoundException('Student not found');
    }

    return student;
  }

  // ----------------------------------
  // VALIDATE USER ACCOUNT
  // ----------------------------------

  private async validateUser(userId: string) {
    this.validateObjectId(userId);

    const user = await this.userModel.findById(userId);

    if (!user) {
      throw new NotFoundException(
        'Linked user account not found',
      );
    }

    if (!user.isActive) {
      throw new BadRequestException(
        'Cannot link an inactive user account',
      );
    }

    if (user.role !== 'student') {
      throw new BadRequestException(
        'Linked user account must have the student role',
      );
    }
  }

  // ----------------------------------
  // PREVENT DUPLICATE USER LINKING
  // ----------------------------------

  private async ensureUserNotLinked(
    userId: string,
    excludeStudentId?: string,
  ) {
    const filter: Record<string, any> = {
      userId: new Types.ObjectId(userId),
    };

    if (excludeStudentId) {
      filter._id = { $ne: excludeStudentId };
    }

    const existing = await this.studentModel.findOne(filter);

    if (existing) {
      throw new ConflictException(
        'This user account is already linked to another student',
      );
    }
  }

  // ----------------------------------
  // VALIDATE CLASS
  // ----------------------------------

  private async validateClass(classId: string) {
    this.validateObjectId(classId);

    const schoolClass = await this.classModel.findById(classId);

    if (!schoolClass) {
      throw new NotFoundException('Class not found');
    }

    if (!schoolClass.isActive) {
      throw new BadRequestException(
        'Cannot assign student to an inactive class',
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
  // DUPLICATE KEY CHECK
  // ----------------------------------

  private isDuplicateKeyError(error: unknown): boolean {
    if (!error || typeof error !== 'object') {
      return false;
    }

    return Reflect.get(error, 'code') === 11000;
  }
}
