import { BadRequestException } from '@nestjs/common';
import type { Model } from 'mongoose';
import { Types } from 'mongoose';
import { ParentStudentsService } from './parent-students.service.js';
import { ParentRelationship, ParentStudent } from './schemas/parent-student.schema.js';
import { Student } from '../students/schemas/student.schema.js';
import { User } from '../users/schemas/user.schema.js';
import { Enrollment } from '../enrollments/schemas/enrollment.schema.js';
import { Fee } from '../fees/schemas/fee.schema.js';
import { SchoolClass } from '../classes/schemas/class.schema.js';
import { AcademicYear } from '../academic-years/schemas/academic-year.schema.js';

describe('ParentStudentsService', () => {
  const linkModel = { findOne: vi.fn(), create: vi.fn() };
  const studentModel = { create: vi.fn() };
  const userModel = { findById: vi.fn() };
  const enrollmentModel = { findOne: vi.fn(), create: vi.fn() };
  const feeModel = {};
  const classModel = {};
  const academicYearModel = {};
  let service: ParentStudentsService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new ParentStudentsService(
      linkModel as unknown as Model<ParentStudent>,
      studentModel as unknown as Model<Student>,
      userModel as unknown as Model<User>,
      enrollmentModel as unknown as Model<Enrollment>,
      feeModel as unknown as Model<Fee>,
      classModel as unknown as Model<SchoolClass>,
      academicYearModel as unknown as Model<AcademicYear>,
    );
  });

  it('requires exactly one existing student or new student details', async () => {
    await expect(service.addStudent(
      new Types.ObjectId().toString(),
      { relationship: ParentRelationship.MOTHER },
      new Types.ObjectId().toString(),
    )).rejects.toBeInstanceOf(BadRequestException);

    expect(userModel.findById).not.toHaveBeenCalled();
  });

  it('creates a student record and primary parent relationship together', async () => {
    const parentId = new Types.ObjectId();
    const studentId = new Types.ObjectId();
    const parent = {
      _id: parentId,
      role: 'parent',
      isActive: true,
      displayName: 'Parent Name',
      email: 'parent@example.com',
      phoneNumber: '+9779812345678',
    };
    const student = { _id: studentId };
    const relationship = { _id: new Types.ObjectId(), studentId, parentUserId: parentId };

    userModel.findById.mockReturnValue({ exec: vi.fn().mockResolvedValue(parent) });
    studentModel.create.mockResolvedValue(student);
    linkModel.findOne.mockReturnValue({ lean: vi.fn().mockResolvedValue(null) });
    linkModel.create.mockResolvedValue(relationship);

    const result = await service.addStudent(parentId.toString(), {
      student: {
        admissionNumber: ' adm-100 ',
        firstName: ' Taylor ',
        lastName: ' Student ',
      },
      relationship: ParentRelationship.MOTHER,
    }, new Types.ObjectId().toString());

    expect(studentModel.create).toHaveBeenCalledWith(expect.objectContaining({
      admissionNumber: 'ADM-100',
      firstName: 'Taylor',
      lastName: 'Student',
      guardianName: 'Parent Name',
      guardianEmail: 'parent@example.com',
      status: 'new',
    }));
    expect(linkModel.create).toHaveBeenCalledWith(expect.objectContaining({
      parentUserId: parentId,
      studentId,
      relationship: ParentRelationship.MOTHER,
      isPrimaryContact: true,
    }));
    expect(result).toMatchObject({ student, parentStudent: relationship, createdStudent: true, enrollment: null });
  });
});
