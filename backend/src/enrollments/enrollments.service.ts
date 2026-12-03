import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Enrollment, EnrollmentStatus, EnrollmentType } from './schemas/enrollment.schema.js';
import { Student } from '../students/schemas/student.schema.js';
import { SchoolClass } from '../classes/schemas/class.schema.js';
import { AcademicYear, AcademicYearStatus } from '../academic-years/schemas/academic-year.schema.js';

@Injectable()
export class EnrollmentsService {
  constructor(
    @InjectModel(Enrollment.name)
    private readonly enrollmentModel: Model<Enrollment>,
    @InjectModel(Student.name)
    private readonly studentModel: Model<Student>,
    @InjectModel(SchoolClass.name)
    private readonly classModel: Model<SchoolClass>,
    @InjectModel(AcademicYear.name)
    private readonly academicYearModel: Model<AcademicYear>,
  ) {}

  async create(dto: {
    studentId: string;
    classId: string;
    academicYearId: string;
    previousClassId?: string;
    enrollmentType?: EnrollmentType;
    enrollmentDate?: string;
    remarks?: string;
  }, createdBy: string) {
    const [student, schoolClass, academicYear] = await Promise.all([
      this.studentModel.findById(dto.studentId).exec(),
      this.classModel.findById(dto.classId).exec(),
      this.academicYearModel.findById(dto.academicYearId).exec(),
    ]);
    if (!student) throw new NotFoundException('Student not found');
    if (!schoolClass || !schoolClass.isActive) throw new NotFoundException('Active class not found');
    if (!academicYear) throw new NotFoundException('Academic year not found');
    if (academicYear.status === AcademicYearStatus.COMPLETED) {
      throw new BadRequestException('Cannot enroll a student in a completed academic year');
    }
    if (schoolClass.academicYear !== academicYear.name) {
      throw new BadRequestException('The selected class does not belong to the selected academic year');
    }

    const existing = await this.enrollmentModel.findOne({
      studentId: new Types.ObjectId(dto.studentId),
      academicYearId: new Types.ObjectId(dto.academicYearId),
    }).lean();
    if (existing) {
      throw new ConflictException('Student already has an enrollment in this academic year');
    }

    const enrollmentType = dto.enrollmentType ?? EnrollmentType.NEW;
    const previousClassId = dto.previousClassId ?? student.currentClassId?.toString();
    const enrollment = await this.enrollmentModel.create({
        studentId: new Types.ObjectId(dto.studentId),
        classId: new Types.ObjectId(dto.classId),
        academicYearId: new Types.ObjectId(dto.academicYearId),
        previousClassId: previousClassId ? new Types.ObjectId(previousClassId) : undefined,
        enrollmentType,
        outcome: ['promotion', 'repetition', 'downgrade'].includes(enrollmentType)
          ? enrollmentType
          : undefined,
        enrollmentDate: dto.enrollmentDate ? new Date(dto.enrollmentDate) : new Date(),
        remarks: dto.remarks?.trim(),
        status: EnrollmentStatus.ACTIVE,
        statusHistory: [{
          status: EnrollmentStatus.ACTIVE,
          changedAt: new Date(),
          remarks: dto.remarks?.trim(),
          changedBy: new Types.ObjectId(createdBy),
        }],
      }).catch((error: unknown) => {
        if (error && typeof error === 'object' && Reflect.get(error, 'code') === 11000) {
          throw new ConflictException('Student already has an enrollment in this academic year');
        }
        throw error;
      });

    student.currentClassId = schoolClass._id;
    await student.save();
    return enrollment;
  }

  async transition(id: string, dto: { status: EnrollmentStatus; remarks?: string; completionDate?: string }, changedBy: string) {
    const enrollment = await this.enrollmentModel.findById(id);
    if (!enrollment) throw new NotFoundException('Enrollment not found');
    if (enrollment.status === dto.status) {
      throw new BadRequestException(`Enrollment is already ${dto.status}`);
    }
    enrollment.status = dto.status;
    enrollment.remarks = dto.remarks?.trim() || enrollment.remarks;
    if (dto.status !== EnrollmentStatus.ACTIVE) {
      enrollment.completionDate = dto.completionDate ? new Date(dto.completionDate) : new Date();
    }
    enrollment.statusHistory.push({
      status: dto.status,
      changedAt: new Date(),
      remarks: dto.remarks?.trim(),
      changedBy: new Types.ObjectId(changedBy),
    });
    await enrollment.save();
    return enrollment;
  }

  findAll(query: { studentId?: string; classId?: string; academicYearId?: string; status?: EnrollmentStatus }) {
    const filter: Record<string, unknown> = {};
    if (query.studentId) filter.studentId = new Types.ObjectId(query.studentId);
    if (query.classId) filter.classId = new Types.ObjectId(query.classId);
    if (query.academicYearId) filter.academicYearId = new Types.ObjectId(query.academicYearId);
    if (query.status) filter.status = query.status;
    return this.enrollmentModel.find(filter)
      .populate('studentId', 'admissionNumber firstName middleName lastName')
      .populate('classId', 'className section academicYear')
      .populate('previousClassId', 'className section academicYear')
      .populate('academicYearId', 'name startDate endDate')
      .sort({ enrollmentDate: -1 })
      .lean();
  }

  async findHistory(studentId: string) {
    return this.enrollmentModel.find({ studentId: new Types.ObjectId(studentId) })
      .populate('classId', 'className section')
      .populate('academicYearId', 'name startDate endDate')
      .sort({ enrollmentDate: -1 })
      .lean();
  }
}
