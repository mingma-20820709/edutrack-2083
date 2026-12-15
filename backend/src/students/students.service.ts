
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
import { Enrollment } from '../enrollments/schemas/enrollment.schema.js';
import { Fee } from '../fees/schemas/fee.schema.js';
import { FeePayment } from '../fees/schemas/fee-payment.schema.js';
import { AcademicYear, AcademicYearStatus } from '../academic-years/schemas/academic-year.schema.js';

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

    @InjectModel(Enrollment.name)
    private readonly enrollmentModel: Model<Enrollment>,

    @InjectModel(Fee.name)
    private readonly feeModel: Model<Fee>,

    @InjectModel(FeePayment.name)
    private readonly feePaymentModel: Model<FeePayment>,

    @InjectModel(AcademicYear.name)
    private readonly academicYearModel: Model<AcademicYear>,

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
      nameNepali: dto.nameNepali?.trim(),
      gender: dto.gender,
      dateOfBirth: dto.dateOfBirth
        ? new Date(dto.dateOfBirth)
        : undefined,
      guardianName: dto.guardianName,
      guardianNameNepali: dto.guardianNameNepali?.trim(),
      guardianPhone: dto.guardianPhone,
      guardianEmail: dto.guardianEmail?.trim().toLowerCase(),
      address: dto.address,
      bloodGroup: dto.bloodGroup,
      hobbies: dto.hobbies?.trim(),
      physicalConditions: dto.physicalConditions?.trim(),
      mentalHealthConditions: dto.mentalHealthConditions?.trim(),
      permanentAddress: dto.permanentAddress?.trim(),
      temporaryAddress: dto.temporaryAddress?.trim(),
      livesWith: dto.livesWith?.trim(),
      admissionDate: dto.admissionDate
        ? new Date(dto.admissionDate)
        : new Date(),
      status: dto.status ?? StudentStatus.ACTIVE,
      profileImage: dto.profileImage,
      rollNumber: dto.rollNumber,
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
          phoneNumber: guardianPhone,
          displayName: dto.guardianName,
          displayNameNepali: dto.guardianNameNepali,
          occupation: dto.parentOccupation,
          employerName: dto.parentEmployerName,
          workplaceAddress: dto.parentWorkplaceAddress,
          permanentAddress: dto.parentPermanentAddress,
          temporaryAddress: dto.parentTemporaryAddress,
          spouseName: dto.spouseName,
          spousePhoneNumber: dto.spousePhoneNumber,
          spouseOccupation: dto.spouseOccupation,
          spouseEmployerName: dto.spouseEmployerName,
          spouseWorkplaceAddress: dto.spouseWorkplaceAddress,
          profileImage: dto.parentProfileImage,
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



  // Class teachers receive only the active students in the section assigned to them.
  async findMyClassStudents(userId: string) {
    const schoolClass = await this.classModel
      .findOne({ classTeacherId: new Types.ObjectId(userId), isActive: true })
      .sort({ academicYear: -1, className: 1, section: 1 })
      .lean();
    if (!schoolClass) {
      return { class: null, data: [], total: 0, message: 'No active class section is assigned to your account.' };
    }

    const students = await this.studentModel
      .find({ currentClassId: schoolClass._id, status: StudentStatus.ACTIVE })
      .select('admissionNumber firstName middleName lastName nameNepali gender rollNumber profileImage currentClassId houseId status')
      .populate('houseId', 'name color')
      .populate('currentClassId', 'className section academicYear')
      .sort({ rollNumber: 1, firstName: 1, lastName: 1 })
      .lean();

    return { class: schoolClass, data: students, total: students.length };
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

  if (query.houseId) {
    filter.houseId = new Types.ObjectId(query.houseId);
  }

  if (query.className || query.section) {
    const classFilter: Record<string, string | Types.ObjectId> = {};
    if (query.className) classFilter.className = query.className;
    if (query.section) classFilter.section = query.section;
    if (query.currentClassId) classFilter._id = new Types.ObjectId(query.currentClassId);
    const matchingClasses = await this.classModel.find(classFilter).select('_id').lean();
    filter.currentClassId = {
      $in: matchingClasses.map((schoolClass) => schoolClass._id),
    };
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

  return {
    data: students,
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

async getRosterReport() {
  const academicYears = await this.academicYearModel
    .find({ status: { $ne: AcademicYearStatus.UPCOMING } })
    .sort({ startDate: -1 })
    .limit(2)
    .lean();

  if (academicYears.length === 0) {
    return { academicYears: [], rowLimitPerGradeSection: 30, data: [] };
  }

  const yearNames = academicYears.map((year) => year.name);
  const classes = await this.classModel.find({
    academicYear: { $in: yearNames },
  }).lean();
  const gradeOf = (className: string) => {
    const grade = className.match(/\d+/)?.[0];
    return grade && ['3', '4', '5'].includes(grade) ? grade : null;
  };
  const latestYearClasses = classes.filter(
    (schoolClass) => schoolClass.academicYear === academicYears[0].name,
  );
  const sectionsByGrade = new Map<string, string[]>();

  for (const grade of ['3', '4', '5']) {
    const latestSections = latestYearClasses
      .filter((schoolClass) => gradeOf(schoolClass.className) === grade)
      .map((schoolClass) => schoolClass.section);
    const availableSections = latestSections.length
      ? latestSections
      : classes
          .filter((schoolClass) => gradeOf(schoolClass.className) === grade)
          .map((schoolClass) => schoolClass.section);
    sectionsByGrade.set(grade, [...new Set(availableSections)].sort().slice(0, 2));
  }

  const selectedClasses = classes.filter((schoolClass) => {
    const grade = gradeOf(schoolClass.className);
    return grade && sectionsByGrade.get(grade)?.includes(schoolClass.section);
  });
  const classIds = selectedClasses.map((schoolClass) => schoolClass._id);
  const yearIds = academicYears.map((year) => year._id);
  const yearOrder = new Map(academicYears.map((year, index) => [year.name, index]));
  const enrollmentRows = await this.enrollmentModel
    .find({ academicYearId: { $in: yearIds }, classId: { $in: classIds } })
    .populate<{ studentId: (Student & { _id: Types.ObjectId }) | null }>(
      'studentId',
      'admissionNumber firstName middleName lastName nameNepali gender dateOfBirth status bloodGroup hobbies physicalConditions mentalHealthConditions address permanentAddress temporaryAddress guardianName guardianNameNepali guardianPhone guardianEmail livesWith',
    )
    .populate<{ classId: SchoolClass | null }>('classId', 'className section academicYear')
    .populate<{ academicYearId: AcademicYear | null }>('academicYearId', 'name')
    .lean();

  const eligibleRows = enrollmentRows
    .filter((row) => row.studentId && row.classId && row.academicYearId)
    .filter((row) => {
      const grade = gradeOf(row.classId!.className);
      return grade && sectionsByGrade.get(grade)?.includes(row.classId!.section);
    })
    .sort((left, right) => {
      const leftYear = yearOrder.get(left.academicYearId!.name) ?? Number.MAX_SAFE_INTEGER;
      const rightYear = yearOrder.get(right.academicYearId!.name) ?? Number.MAX_SAFE_INTEGER;
      if (leftYear !== rightYear) return leftYear - rightYear;
      return right.enrollmentDate.getTime() - left.enrollmentDate.getTime();
    });

  const countsBySection = new Map<string, number>();
  const studentsBySection = new Map<string, Set<string>>();
  const selectedRows = eligibleRows.filter((row) => {
    const grade = gradeOf(row.classId!.className)!;
    const key = `${grade}:${row.classId!.section}`;
    const count = countsBySection.get(key) ?? 0;
    if (count >= 30) return false;
    const studentKey = row.studentId!._id.toString();
    const seenStudents = studentsBySection.get(key) ?? new Set<string>();
    if (seenStudents.has(studentKey)) return false;
    seenStudents.add(studentKey);
    studentsBySection.set(key, seenStudents);
    countsBySection.set(key, count + 1);
    return true;
  });
  const yearsByStudentSection = new Map<string, string[]>();
  for (const row of eligibleRows) {
    const grade = gradeOf(row.classId!.className)!;
    const key = `${row.studentId!._id.toString()}:${grade}:${row.classId!.section}`;
    const years = yearsByStudentSection.get(key) ?? [];
    if (!years.includes(row.academicYearId!.name)) years.push(row.academicYearId!.name);
    yearsByStudentSection.set(key, years);
  }
  const studentIds = selectedRows.map((row) => row.studentId!._id);
  const parentLinks = studentIds.length
    ? await this.parentStudentModel
        .find({ studentId: { $in: studentIds }, isActive: true })
        .populate<{ parentUserId: User | null }>(
          'parentUserId',
          'displayName displayNameNepali username email phoneNumber spouseName spousePhoneNumber occupation employerName workplaceAddress permanentAddress temporaryAddress spouseOccupation spouseEmployerName spouseWorkplaceAddress',
        )
        .lean()
    : [];
  const parentsByStudent = new Map<string, typeof parentLinks>();
  for (const link of parentLinks) {
    const key = link.studentId.toString();
    const studentParents = parentsByStudent.get(key) ?? [];
    studentParents.push(link);
    parentsByStudent.set(key, studentParents);
  }

  return {
    academicYears: academicYears.map((year) => ({ _id: year._id, name: year.name })),
    rowLimitPerGradeSection: 30,
    data: selectedRows.map((row) => ({
      student: row.studentId,
      academicYear: row.academicYearId!.name,
      academicYears: yearsByStudentSection.get(
        `${row.studentId!._id.toString()}:${gradeOf(row.classId!.className)}:${row.classId!.section}`,
      ) ?? [row.academicYearId!.name],
      className: row.classId!.className,
      section: row.classId!.section,
      enrollmentType: row.enrollmentType,
      parents: (parentsByStudent.get(row.studentId!._id.toString()) ?? [])
        .flatMap((link) => {
          const parent = link.parentUserId;
          if (!parent) return [];
          return [{
            relationship: link.relationship,
            displayName: parent.displayName,
            username: parent.username,
            email: parent.email,
            phoneNumber: parent.phoneNumber,
            occupation: parent.occupation,
            employerName: parent.employerName,
            workplaceAddress: parent.workplaceAddress,
            permanentAddress: parent.permanentAddress,
            temporaryAddress: parent.temporaryAddress,
            spouseName: parent.spouseName,
            spousePhoneNumber: parent.spousePhoneNumber,
            spouseOccupation: parent.spouseOccupation,
            spouseEmployerName: parent.spouseEmployerName,
            spouseWorkplaceAddress: parent.spouseWorkplaceAddress,
          }];
        }),
    })),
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
    .populate('parentUserId', 'displayName displayNameNepali username email phoneNumber spouseName spousePhoneNumber occupation employerName workplaceAddress permanentAddress temporaryAddress spouseOccupation spouseEmployerName spouseWorkplaceAddress profileImage role isActive')
    .lean();

  const parentIds = parentLinks.map((link) => {
    const parent = link.parentUserId;
    return typeof parent === 'object' && parent !== null && '_id' in parent
      ? parent._id
      : parent;
  });
  const [relatedLinks, enrollments, fees, payments] = await Promise.all([
        parentIds.length
          ? this.parentStudentModel.find({
          parentUserId: { $in: parentIds },
          studentId: { $ne: new Types.ObjectId(id) },
          isActive: true,
        }).populate({
          path: 'studentId',
          select: 'admissionNumber firstName middleName lastName status currentClassId profileImage',
          populate: { path: 'currentClassId', select: 'className section academicYear' },
        })
          .populate('parentUserId', 'displayName')
          .lean()
          : Promise.resolve([]),
        this.enrollmentModel.find({ studentId: new Types.ObjectId(id) })
          .populate('classId', 'className section academicYear')
          .populate('academicYearId', 'name')
          .sort({ enrollmentDate: -1 })
          .lean(),
        this.feeModel.find({ studentId: new Types.ObjectId(id) })
          .populate('academicYearId', 'name')
          .sort({ createdAt: -1 })
          .lean(),
        this.feePaymentModel.find({ studentId: new Types.ObjectId(id) })
          .populate('feeId', 'category month academicYearId')
          .populate('receivedBy', 'displayName username')
          .sort({ paidAt: -1 })
          .lean(),
      ]);

  const parentLinksWithRelatives = parentLinks.map((link) => {
    const parent = link.parentUserId;
    const parentId = typeof parent === 'object' && parent !== null && '_id' in parent
      ? String(parent._id)
      : String(parent);
    return {
      ...link,
      relatedStudents: relatedLinks
        .filter((relatedLink) => {
          const relatedParent = relatedLink.parentUserId;
          const relatedParentId = typeof relatedParent === 'object' && relatedParent !== null && '_id' in relatedParent
            ? String(relatedParent._id)
            : String(relatedParent);
          return relatedParentId === parentId;
        })
        .map((relatedLink) => ({
          ...(typeof relatedLink.studentId === 'object' && relatedLink.studentId !== null
            ? relatedLink.studentId
            : {}),
          relationship: relatedLink.relationship,
        })),
    };
  });

  const totalFees = fees.reduce((sum, fee) => sum + fee.amount, 0);
  const totalPaid = fees.reduce((sum, fee) => sum + fee.paidAmount, 0);
  return {
    ...student,
    parentLinks: parentLinksWithRelatives,
    enrollments,
    feeSummary: {
      total: totalFees,
      paid: totalPaid,
      due: totalFees - totalPaid,
    },
    feeCharges: fees,
    feePayments: payments,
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

    if (dto.nameNepali !== undefined) {
      student.nameNepali = dto.nameNepali.trim() || undefined;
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

    if (dto.guardianNameNepali !== undefined) {
      student.guardianNameNepali = dto.guardianNameNepali.trim() || undefined;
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
      student.address = dto.address.trim() || undefined;
    }

    if (dto.bloodGroup !== undefined) {
      student.bloodGroup = dto.bloodGroup ?? undefined;
    }

    if (dto.hobbies !== undefined) {
      student.hobbies = dto.hobbies.trim() || undefined;
    }

    if (dto.physicalConditions !== undefined) {
      student.physicalConditions = dto.physicalConditions.trim() || undefined;
    }

    if (dto.mentalHealthConditions !== undefined) {
      student.mentalHealthConditions = dto.mentalHealthConditions.trim() || undefined;
    }

    if (dto.permanentAddress !== undefined) {
      student.permanentAddress = dto.permanentAddress.trim() || undefined;
    }

    if (dto.temporaryAddress !== undefined) {
      student.temporaryAddress = dto.temporaryAddress.trim() || undefined;
    }

    if (dto.livesWith !== undefined) {
      student.livesWith = dto.livesWith.trim() || undefined;
    }

    if (dto.rollNumber !== undefined) {
      student.rollNumber = dto.rollNumber ?? undefined;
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
