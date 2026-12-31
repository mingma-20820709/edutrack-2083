import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ParentStudent } from './schemas/parent-student.schema.js';
import { Student, StudentStatus } from '../students/schemas/student.schema.js';
import { User, UserRole } from '../users/schemas/user.schema.js';
import { Enrollment, EnrollmentStatus, EnrollmentType } from '../enrollments/schemas/enrollment.schema.js';
import { Fee } from '../fees/schemas/fee.schema.js';
import { FeePayment } from '../fees/schemas/fee-payment.schema.js';
import { SchoolClass } from '../classes/schemas/class.schema.js';
import { AcademicYear, AcademicYearStatus } from '../academic-years/schemas/academic-year.schema.js';
import { ParentStudentWorkflowDto, UpdateParentStudentLinkDto } from './dto/parent-student-workflow.dto.js';
import { QueryParentsDto } from './dto/query-parents.dto.js';

@Injectable()
export class ParentStudentsService {
  constructor(
    @InjectModel(ParentStudent.name)
    private readonly linkModel: Model<ParentStudent>,
    @InjectModel(Student.name)
    private readonly studentModel: Model<Student>,
    @InjectModel(User.name)
    private readonly userModel: Model<User>,
    @InjectModel(Enrollment.name)
    private readonly enrollmentModel: Model<Enrollment>,
    @InjectModel(Fee.name)
    private readonly feeModel: Model<Fee>,
    @InjectModel(FeePayment.name)
    private readonly feePaymentModel: Model<FeePayment>,
    @InjectModel(SchoolClass.name)
    private readonly classModel: Model<SchoolClass>,
    @InjectModel(AcademicYear.name)
    private readonly academicYearModel: Model<AcademicYear>,
  ) {}

  async getProfile(parentUserId: string) {
    this.validateId(parentUserId, 'parent');
    const parent = await this.userModel.findById(parentUserId)
      .select('-passwordHash -refreshTokenHash')
      .lean();
    if (!parent || parent.role !== UserRole.PARENT) throw new NotFoundException('Parent not found');

    const links = await this.linkModel.find({
      parentUserId: new Types.ObjectId(parentUserId),
      isActive: true,
    }).lean();
    const studentIds = links.map((link) => link.studentId);
    const children = await this.studentModel.find({ _id: { $in: studentIds } })
      .populate('currentClassId', 'className section')
      .lean();
    const [enrollments, fees, payments] = studentIds.length
      ? await Promise.all([
          this.enrollmentModel.find({ studentId: { $in: studentIds } })
            .populate('classId', 'className section')
            .populate('academicYearId', 'name')
            .sort({ enrollmentDate: -1 })
            .lean(),
          this.feeModel.find({ studentId: { $in: studentIds } })
            .populate('academicYearId', 'name')
            .lean(),
          this.feePaymentModel.find({ studentId: { $in: studentIds } })
            .populate('feeId', 'category month academicYearId')
            .populate('receivedBy', 'displayName username')
            .sort({ paidAt: -1 })
            .lean(),
        ])
      : [[], [], []];

    return {
      parent,
      spouse: parent.spouseName
        ? {
            name: parent.spouseName,
            phoneNumber: parent.spousePhoneNumber,
            relationship: 'spouse',
          }
        : null,
      children: children.map((child) => ({
        ...child,
        relationship: links.find((link) => link.studentId.toString() === child._id.toString()),
        enrollments: enrollments.filter((entry) => entry.studentId.toString() === child._id.toString()),
        feeSummary: this.summarizeFees(fees.filter((fee) => fee.studentId.toString() === child._id.toString())),
        feeCharges: fees.filter((fee) => fee.studentId.toString() === child._id.toString()),
        feePayments: payments.filter((payment) => payment.studentId.toString() === child._id.toString()),
      })),
    };
  }

  /**
   * Self-service parent dashboard data. Identity comes from the authenticated
   * JWT, and only explicitly linked, active children are returned.
   */
  async getMyChildren(parentUserId: string) {
    this.validateId(parentUserId, 'parent');
    const parent = await this.userModel.findOne({
      _id: new Types.ObjectId(parentUserId),
      role: UserRole.PARENT,
      isActive: true,
    }).select('_id displayName displayNameNepali profileImage email phoneNumber')
      .lean().exec();
    if (!parent) throw new NotFoundException('Active parent account not found');

    const links = await this.linkModel.find({
      parentUserId: parent._id,
      isActive: true,
    }).sort({ isPrimaryContact: -1, createdAt: 1, _id: 1 })
      .populate({
        path: 'studentId',
        select: 'firstName middleName lastName nameNepali admissionNumber currentClassId rollNumber status profileImage',
        populate: { path: 'currentClassId', select: 'className section' },
      }).lean().exec();

    const children = links.flatMap((link) => {
      const student = link.studentId as unknown as {
        _id: Types.ObjectId;
        admissionNumber: string;
        firstName: string;
        middleName?: string;
        lastName: string;
        nameNepali?: string;
        profileImage?: string;
        rollNumber?: number;
        status: StudentStatus;
        currentClassId?: { className?: string; section?: string } | Types.ObjectId;
      } | null;
      if (!student || !student._id) return [];
      const currentClass = student.currentClassId && typeof student.currentClassId === 'object'
        && 'className' in student.currentClassId
        ? student.currentClassId
        : null;
      return [{
        id: student._id.toString(),
        admissionNumber: student.admissionNumber,
        name: [student.firstName, student.middleName, student.lastName].filter(Boolean).join(' '),
        nameNepali: student.nameNepali ?? null,
        profileImage: student.profileImage ?? null,
        rollNumber: student.rollNumber ?? null,
        status: student.status,
        class: currentClass
          ? { name: currentClass.className ?? null, section: currentClass.section ?? null }
          : null,
        relationship: link.relationship,
        isPrimaryContact: link.isPrimaryContact,
        permissions: {
          canViewResults: link.canViewResults,
          canViewAttendance: link.canViewAttendance,
          canReceiveNotifications: link.canReceiveNotifications,
        },
      }];
    });

    return {
      parent: {
        id: parent._id.toString(),
        displayName: parent.displayName ?? null,
        displayNameNepali: parent.displayNameNepali ?? null,
        profileImage: parent.profileImage ?? null,
        email: parent.email ?? null,
        phoneNumber: parent.phoneNumber ?? null,
      },
      children,
      summary: { linkedChildren: children.length },
    };
  }

  async findAllParents(query: QueryParentsDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const filter: Record<string, unknown> = { role: UserRole.PARENT };
    if (query.search?.trim()) {
      const search = query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { displayName: { $regex: search, $options: 'i' } },
        { username: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { phoneNumber: { $regex: search, $options: 'i' } },
      ];
    }

    const [parents, total] = await Promise.all([
      this.userModel.find(filter)
        .select('displayName username email phoneNumber profileImage isActive createdAt')
        .sort({ displayName: 1, _id: 1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      this.userModel.countDocuments(filter),
    ]);

    const parentIds = parents.map((parent) => parent._id);
    const links = parentIds.length
      ? await this.linkModel.find({ parentUserId: { $in: parentIds }, isActive: true }).lean()
      : [];
    const childCounts = new Map<string, number>();
    for (const link of links) {
      const key = link.parentUserId.toString();
      childCounts.set(key, (childCounts.get(key) ?? 0) + 1);
    }

    return {
      data: parents.map((parent) => ({
        ...parent,
        linkedStudentCount: childCounts.get(parent._id.toString()) ?? 0,
      })),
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

  async findForStudent(studentId: string) {
    this.validateId(studentId, 'student');
    return this.linkModel.find({
      studentId: new Types.ObjectId(studentId),
      isActive: true,
    }).populate('parentUserId', 'displayName username email phoneNumber spouseName spousePhoneNumber occupation employerName workplaceAddress permanentAddress temporaryAddress spouseOccupation spouseEmployerName spouseWorkplaceAddress isActive').lean();
  }

  async addStudent(parentUserId: string, dto: ParentStudentWorkflowDto, actorId: string) {
    this.validateId(parentUserId, 'parent');
    if (Boolean(dto.existingStudentId) === Boolean(dto.student)) {
      throw new BadRequestException('Provide exactly one existing student or new student record');
    }
    if (Boolean(dto.classId) !== Boolean(dto.academicYearId)) {
      throw new BadRequestException('Select both academic year and class to enroll the student now');
    }

    const parent = await this.userModel.findById(parentUserId).exec();
    if (!parent || parent.role !== UserRole.PARENT || !parent.isActive) {
      throw new NotFoundException('Active parent account not found');
    }
    if (dto.classId && dto.academicYearId) {
      const [schoolClass, academicYear] = await Promise.all([
        this.classModel.findById(dto.classId).lean(),
        this.academicYearModel.findById(dto.academicYearId).lean(),
      ]);
      if (!schoolClass || !schoolClass.isActive) throw new NotFoundException('Active class not found');
      if (!academicYear || academicYear.status === AcademicYearStatus.COMPLETED) {
        throw new BadRequestException('Select an active or upcoming academic year');
      }
      if (schoolClass.academicYear !== academicYear.name) {
        throw new BadRequestException('Class does not belong to the selected academic year');
      }
    }

    let student = dto.existingStudentId
      ? await this.studentModel.findById(dto.existingStudentId).exec()
      : null;
    if (dto.existingStudentId && !student) throw new NotFoundException('Student not found');

    let createdStudent = false;
    let createdLink: { _id: Types.ObjectId } | undefined;
    let createdEnrollment: { _id: Types.ObjectId } | undefined;
    let previousPrimaryId: Types.ObjectId | undefined;
    try {
      if (dto.student) {
        student = await this.studentModel.create({
          admissionNumber: dto.student.admissionNumber.trim().toUpperCase(),
          firstName: dto.student.firstName.trim(),
          middleName: dto.student.middleName?.trim() ?? '',
          lastName: dto.student.lastName.trim(),
          nameNepali: dto.student.nameNepali?.trim(),
          gender: dto.student.gender,
          dateOfBirth: dto.student.dateOfBirth ? new Date(dto.student.dateOfBirth) : undefined,
          guardianName: parent.displayName,
          guardianNameNepali: parent.displayNameNepali,
          guardianPhone: parent.phoneNumber,
          guardianEmail: parent.email,
          address: dto.student.address,
          livesWith: dto.student.livesWith?.trim(),
          bloodGroup: dto.student.bloodGroup,
          hobbies: dto.student.hobbies?.trim(),
          physicalConditions: dto.student.physicalConditions?.trim(),
          mentalHealthConditions: dto.student.mentalHealthConditions?.trim(),
          permanentAddress: dto.student.permanentAddress?.trim(),
          temporaryAddress: dto.student.temporaryAddress?.trim(),
          admissionDate: dto.student.admissionDate ? new Date(dto.student.admissionDate) : new Date(),
          profileImage: dto.student.profileImage,
          rollNumber: dto.student.rollNumber,
          status: StudentStatus.NEW,
        });
        createdStudent = true;
      }
      if (!student) throw new NotFoundException('Student not found');

      const previousPrimary = await this.linkModel.findOne({
        studentId: student._id,
        isActive: true,
        isPrimaryContact: true,
      }).lean();
      const makePrimary = dto.isPrimaryContact === true || !previousPrimary;
      if (makePrimary && previousPrimary) {
        previousPrimaryId = previousPrimary._id;
        await this.linkModel.updateOne({ _id: previousPrimary._id }, { $set: { isPrimaryContact: false } }).exec();
      }

      const link = await this.linkModel.create({
        parentUserId: parent._id,
        studentId: student._id,
        relationship: dto.relationship,
        isPrimaryContact: makePrimary,
        isActive: true,
        canViewResults: true,
        canViewAttendance: true,
        canReceiveNotifications: true,
        remarks: dto.remarks?.trim(),
      });
      createdLink = link;

      if (dto.classId && dto.academicYearId) {
        const duplicateEnrollment = await this.enrollmentModel.findOne({
          studentId: student._id,
          academicYearId: new Types.ObjectId(dto.academicYearId),
          rollNumber: dto.rollNumber ?? dto.student?.rollNumber,
        }).lean();
        if (duplicateEnrollment) {
          throw new ConflictException('Student is already enrolled in this academic year');
        }
        const enrollment = await this.enrollmentModel.create({
          studentId: student._id,
          classId: new Types.ObjectId(dto.classId),
          academicYearId: new Types.ObjectId(dto.academicYearId),
          previousClassId: student.currentClassId,
          enrollmentType: dto.enrollmentType ?? EnrollmentType.NEW,
          enrollmentDate: new Date(),
          status: EnrollmentStatus.ACTIVE,
          remarks: dto.remarks?.trim(),
          statusHistory: [{
            status: EnrollmentStatus.ACTIVE,
            changedAt: new Date(),
            remarks: dto.remarks?.trim(),
            changedBy: new Types.ObjectId(actorId),
          }],
        });
        createdEnrollment = enrollment;
        student.currentClassId = new Types.ObjectId(dto.classId);
        const rollNumber = dto.rollNumber ?? dto.student?.rollNumber;
        if (rollNumber !== undefined) student.rollNumber = rollNumber;
        await student.save();
      }

      return {
        parentStudent: link,
        student,
        enrollment: createdEnrollment ?? null,
        createdStudent,
      };
    } catch (error) {
      if (createdEnrollment) await this.enrollmentModel.deleteOne({ _id: createdEnrollment._id }).exec();
      if (createdLink) await this.linkModel.deleteOne({ _id: createdLink._id }).exec();
      if (previousPrimaryId) {
        await this.linkModel.updateOne({ _id: previousPrimaryId }, { $set: { isPrimaryContact: true } }).exec();
      }
      if (createdStudent && student) await this.studentModel.deleteOne({ _id: student._id }).exec();
      if (error && typeof error === 'object' && Reflect.get(error, 'code') === 11000) {
        throw new ConflictException('Student or parent relationship already exists');
      }
      throw error;
    }
  }

  async updateLink(linkId: string, dto: UpdateParentStudentLinkDto) {
    this.validateId(linkId, 'relationship');
    const link = await this.linkModel.findById(linkId).exec();
    if (!link) throw new NotFoundException('Parent-student relationship not found');

    if (dto.isPrimaryContact === true) {
      await this.linkModel.updateMany(
        { studentId: link.studentId, isPrimaryContact: true, _id: { $ne: link._id } },
        { $set: { isPrimaryContact: false } },
      ).exec();
    }
    Object.assign(link, dto);
    return link.save();
  }

  private summarizeFees(fees: Array<{
    amount: number;
    paidAmount: number;
    academicYearId: Types.ObjectId | { _id: Types.ObjectId };
  }>) {
    const byYear = new Map<string, { total: number; paid: number; due: number }>();
    for (const fee of fees) {
      const academicYearId = fee.academicYearId;
      const key = academicYearId instanceof Types.ObjectId
        ? academicYearId.toString()
        : academicYearId._id.toString();
      const summary = byYear.get(key) ?? { total: 0, paid: 0, due: 0 };
      summary.total += fee.amount;
      summary.paid += fee.paidAmount;
      summary.due += fee.amount - fee.paidAmount;
      byYear.set(key, summary);
    }
    return {
      total: [...byYear.values()].reduce((sum, item) => sum + item.total, 0),
      paid: [...byYear.values()].reduce((sum, item) => sum + item.paid, 0),
      due: [...byYear.values()].reduce((sum, item) => sum + item.due, 0),
      byAcademicYear: [...byYear.entries()].map(([academicYearId, amounts]) => ({ academicYearId, ...amounts })),
    };
  }

  private validateId(id: string, label: string) {
    if (!Types.ObjectId.isValid(id)) throw new BadRequestException(`Invalid ${label} ID`);
  }
}
