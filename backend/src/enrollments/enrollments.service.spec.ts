import { BadRequestException } from '@nestjs/common';
import type { Model } from 'mongoose';
import { EnrollmentsService } from './enrollments.service.js';
import { Enrollment } from './schemas/enrollment.schema.js';
import { Student } from '../students/schemas/student.schema.js';
import { SchoolClass } from '../classes/schemas/class.schema.js';
import { AcademicYear, AcademicYearStatus } from '../academic-years/schemas/academic-year.schema.js';

describe('EnrollmentsService', () => {
  const enrollmentModel = { findOne: vi.fn(), create: vi.fn() };
  const studentModel = { findById: vi.fn() };
  const classModel = { findById: vi.fn() };
  const academicYearModel = { findById: vi.fn() };
  let service: EnrollmentsService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new EnrollmentsService(
      enrollmentModel as unknown as Model<Enrollment>,
      studentModel as unknown as Model<Student>,
      classModel as unknown as Model<SchoolClass>,
      academicYearModel as unknown as Model<AcademicYear>,
    );
    studentModel.findById.mockReturnValue({ exec: vi.fn().mockResolvedValue({}) });
    classModel.findById.mockReturnValue({
      exec: vi.fn().mockResolvedValue({ isActive: true, academicYear: '2083' }),
    });
    academicYearModel.findById.mockReturnValue({
      exec: vi.fn().mockResolvedValue({ name: '2084', status: AcademicYearStatus.ACTIVE }),
    });
  });

  it('rejects classes that do not belong to the selected academic year', async () => {
    await expect(service.create({
      studentId: '507f1f77bcf86cd799439011',
      classId: '507f1f77bcf86cd799439012',
      academicYearId: '507f1f77bcf86cd799439013',
    }, '507f1f77bcf86cd799439014')).rejects.toBeInstanceOf(BadRequestException);

    expect(enrollmentModel.create).not.toHaveBeenCalled();
  });
});
