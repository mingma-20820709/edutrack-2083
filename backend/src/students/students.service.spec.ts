import type { Model } from 'mongoose';
import { Types } from 'mongoose';
import { StudentsService } from './students.service.js';
import { Student, StudentBloodGroup } from './schemas/student.schema.js';
import { ParentStudent } from '../parent-students/schemas/parent-student.schema.js';
import { User } from '../users/schemas/user.schema.js';
import { SchoolClass } from '../classes/schemas/class.schema.js';
import { Enrollment } from '../enrollments/schemas/enrollment.schema.js';
import { Fee } from '../fees/schemas/fee.schema.js';
import { FeePayment } from '../fees/schemas/fee-payment.schema.js';
import { AcademicYear } from '../academic-years/schemas/academic-year.schema.js';
import { UsersService } from '../users/users.service.js';

describe('StudentsService roster report', () => {
  it('uses the latest two years and caps each grade section at 30 rows', async () => {
    const newestYearId = new Types.ObjectId();
    const previousYearId = new Types.ObjectId();
    const newestClassId = new Types.ObjectId();
    const previousClassId = new Types.ObjectId();
    const newestYear = { _id: newestYearId, name: '2026', startDate: new Date('2026-01-01') };
    const previousYear = { _id: previousYearId, name: '2025', startDate: new Date('2025-01-01') };
    const classes = [
      { _id: newestClassId, className: 'Class 3', section: 'A', academicYear: '2026' },
      { _id: previousClassId, className: 'Class 3', section: 'A', academicYear: '2025' },
      { _id: new Types.ObjectId(), className: 'Class 3', section: 'B', academicYear: '2026' },
      { _id: new Types.ObjectId(), className: 'Class 4', section: 'A', academicYear: '2026' },
      { _id: new Types.ObjectId(), className: 'Class 4', section: 'B', academicYear: '2026' },
      { _id: new Types.ObjectId(), className: 'Class 5', section: 'A', academicYear: '2026' },
      { _id: new Types.ObjectId(), className: 'Class 5', section: 'B', academicYear: '2026' },
      { _id: new Types.ObjectId(), className: 'Class 6', section: 'A', academicYear: '2026' },
    ];
    const newestRows = Array.from({ length: 30 }, (_, index) => ({
      studentId: {
        _id: new Types.ObjectId(),
        admissionNumber: `N-${index}`,
        firstName: `Newest${index}`,
        lastName: 'Student',
      },
      classId: { _id: newestClassId, className: 'Class 3', section: 'A', academicYear: '2026' },
      academicYearId: { _id: newestYearId, name: '2026' },
      enrollmentDate: new Date('2026-02-01'),
      enrollmentType: 'continuing',
    }));
    const olderRow = {
      studentId: {
        _id: new Types.ObjectId(),
        admissionNumber: 'OLD-1',
        firstName: 'Older',
        lastName: 'Student',
      },
      classId: { _id: previousClassId, className: 'Class 3', section: 'A', academicYear: '2025' },
      academicYearId: { _id: previousYearId, name: '2025' },
      enrollmentDate: new Date('2025-02-01'),
      enrollmentType: 'continuing',
    };
    const olderRepeat = {
      ...olderRow,
      studentId: newestRows[0].studentId,
    };
    const enrollmentQuery = {
      populate: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue([...newestRows, olderRow, olderRepeat]),
    };
    const parentQuery = {
      populate: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue([]),
    };
    const academicYearQuery = {
      sort: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue([newestYear, previousYear]),
    };
    const classQuery = { lean: vi.fn().mockResolvedValue(classes) };
    const academicYearModel = { find: vi.fn().mockReturnValue(academicYearQuery) };
    const classModel = { find: vi.fn().mockReturnValue(classQuery) };
    const enrollmentModel = { find: vi.fn().mockReturnValue(enrollmentQuery) };
    const parentStudentModel = { find: vi.fn().mockReturnValue(parentQuery) };
    const service = new StudentsService(
      {} as Model<Student>,
      parentStudentModel as unknown as Model<ParentStudent>,
      {} as Model<User>,
      classModel as unknown as Model<SchoolClass>,
      enrollmentModel as unknown as Model<Enrollment>,
      {} as Model<Fee>,
      {} as Model<FeePayment>,
      academicYearModel as unknown as Model<AcademicYear>,
      {} as UsersService,
    );

    const result = await service.getRosterReport();

    expect(result.academicYears.map((year) => year.name)).toEqual(['2026', '2025']);
    expect(result.data).toHaveLength(30);
    expect(result.data.every((row) => row.academicYear === '2026')).toBe(true);
    expect(result.data.every((row) => row.className === 'Class 3' && row.section === 'A')).toBe(true);
    expect(result.data[0].academicYears).toEqual(['2026', '2025']);
    expect(parentStudentModel.find).toHaveBeenCalledOnce();
  });

  it('updates health, hobby, and address fields and allows clearing notes', async () => {
    const student = {
      _id: new Types.ObjectId(),
      save: vi.fn().mockResolvedValue(undefined),
    };
    const studentModel = { findById: vi.fn().mockResolvedValue(student) };
    const service = new StudentsService(
      studentModel as unknown as Model<Student>,
      {} as Model<ParentStudent>,
      {} as Model<User>,
      {} as Model<SchoolClass>,
      {} as Model<Enrollment>,
      {} as Model<Fee>,
      {} as Model<FeePayment>,
      {} as Model<AcademicYear>,
      {} as UsersService,
    );

    await service.update(student._id.toString(), {
      bloodGroup: StudentBloodGroup.O_POSITIVE,
      hobbies: 'Reading',
      physicalConditions: '',
      mentalHealthConditions: 'No support notes recorded',
      permanentAddress: 'Demo permanent address',
      temporaryAddress: 'Demo temporary address',
    });

    expect(student).toMatchObject({
      bloodGroup: StudentBloodGroup.O_POSITIVE,
      hobbies: 'Reading',
      physicalConditions: undefined,
      mentalHealthConditions: 'No support notes recorded',
      permanentAddress: 'Demo permanent address',
      temporaryAddress: 'Demo temporary address',
    });
    expect(student.save).toHaveBeenCalledOnce();
  });
});
