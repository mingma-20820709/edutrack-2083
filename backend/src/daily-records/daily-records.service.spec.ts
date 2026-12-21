import { ForbiddenException } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import { Types } from 'mongoose';
import { SchoolClass } from '../classes/schemas/class.schema.js';
import { Student } from '../students/schemas/student.schema.js';
import { User } from '../users/schemas/user.schema.js';
import { Timetable } from '../academic-management/schemas/timetable.schema.js';
import { Teacher } from '../teachers/schemas/teacher.schema.js';
import { AcademicPeriod } from '../academic-management/schemas/period.schema.js';
import { UserRole } from '../users/schemas/user.schema.js';
import { DailyRecordsService } from './daily-records.service.js';
import { DailyAttendance } from './schemas/daily-attendance.schema.js';

describe('DailyRecordsService', () => {
  let service: DailyRecordsService;
  const classId = new Types.ObjectId().toString();
  const teacherId = new Types.ObjectId().toString();
  const studentId = new Types.ObjectId().toString();
  const attendanceModel = {
    find: vi.fn(),
    findOne: vi.fn(),
    findOneAndUpdate: vi.fn(),
  };
  const classModel = {
    find: vi.fn(),
    findById: vi.fn(),
    updateOne: vi.fn(),
  };
  const studentModel = { find: vi.fn() };
  const userModel = { findById: vi.fn() };
  const timetableModel = { findOne: vi.fn() };
  const teacherModel = { findById: vi.fn() };
  const periodModel = { findOne: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DailyRecordsService,
        { provide: getModelToken(DailyAttendance.name), useValue: attendanceModel },
        { provide: getModelToken(SchoolClass.name), useValue: classModel },
        { provide: getModelToken(Student.name), useValue: studentModel },
        { provide: getModelToken(User.name), useValue: userModel },
        { provide: getModelToken(Timetable.name), useValue: timetableModel },
        { provide: getModelToken(Teacher.name), useValue: teacherModel },
        { provide: getModelToken(AcademicPeriod.name), useValue: periodModel },
      ],
    }).compile();

    service = module.get<DailyRecordsService>(DailyRecordsService);
  });

  it('returns attendance only for a teacher assigned to the class', async () => {
    classModel.findById.mockReturnValue({
      lean: vi.fn().mockResolvedValue({
        _id: new Types.ObjectId(classId),
        classTeacherId: new Types.ObjectId(teacherId),
        className: 'Grade 5',
        section: 'A',
      }),
    });
    const periodId = new Types.ObjectId();
    timetableModel.findOne.mockReturnValue({ lean: vi.fn().mockResolvedValue({
      academicYearId: new Types.ObjectId(),
      entries: [{ periodId, teacherId: new Types.ObjectId() , dayOfWeek: 'monday' }],
    }) });
    periodModel.findOne.mockReturnValue({ select: vi.fn().mockReturnThis(), lean: vi.fn().mockResolvedValue({ _id: periodId }) });
    teacherModel.findById.mockReturnValue({ select: vi.fn().mockReturnThis(), lean: vi.fn().mockResolvedValue({ userId: new Types.ObjectId(teacherId) }) });
    studentModel.find.mockReturnValue({
      select: vi.fn().mockReturnThis(),
      sort: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue([{
        _id: new Types.ObjectId(studentId),
        admissionNumber: 'ST-01',
        firstName: 'Asha',
        middleName: '',
        lastName: 'Karki',
      }]),
    });
    attendanceModel.findOne.mockReturnValue({
      lean: vi.fn().mockResolvedValue(null),
    });

    const result = await service.findDailyAttendance(
      classId,
      '2026-04-14',
      teacherId,
      UserRole.TEACHER,
    );

    expect(result.students).toMatchObject([
      { studentId: expect.any(Types.ObjectId), firstName: 'Asha', status: undefined },
    ]);
    expect(result.isMarked).toBe(false);
  });

  it('rejects a teacher who is not assigned to the requested class', async () => {
    timetableModel.findOne.mockReturnValue({ lean: vi.fn().mockResolvedValue(null) });
    classModel.findById.mockReturnValue({
      lean: vi.fn().mockResolvedValue({
        _id: new Types.ObjectId(classId),
        classTeacherId: new Types.ObjectId(),
      }),
    });

    await expect(service.findDailyAttendance(
      classId,
      '2026-04-14',
      teacherId,
      UserRole.TEACHER,
    )).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('does not allow administrators to save attendance', async () => {
    await expect(service.saveDailyAttendance(
      classId,
      { date: '2026-04-14', entries: [] },
      teacherId,
      UserRole.ADMIN,
    )).rejects.toBeInstanceOf(ForbiddenException);
  });
});
