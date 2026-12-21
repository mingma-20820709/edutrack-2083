import { BadRequestException, ConflictException } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import { Types } from 'mongoose';
import { AcademicYear } from '../academic-years/schemas/academic-year.schema.js';
import { SchoolClass } from '../classes/schemas/class.schema.js';
import { Subject } from '../subjects/schemas/subject.schema.js';
import { Teacher } from '../teachers/schemas/teacher.schema.js';
import { TeacherAssignment } from '../teacher-assignments/schemas/teacher-assignment.schema.js';
import { User } from '../users/schemas/user.schema.js';
import { Student } from '../students/schemas/student.schema.js';
import { ParentStudent } from '../parent-students/schemas/parent-student.schema.js';
import { AcademicManagementService } from './academic-management.service.js';
import { Book } from './schemas/book.schema.js';
import { AcademicPeriod } from './schemas/period.schema.js';
import { ClassPeriodSetting } from './schemas/class-period-setting.schema.js';
import { ScheduleBreak } from './schemas/schedule-break.schema.js';
import { Timetable } from './schemas/timetable.schema.js';

describe('AcademicManagementService', () => {
  const academicYearModel = { findById: vi.fn(), findOne: vi.fn(), exists: vi.fn() };
  const classModel = { findById: vi.fn(), find: vi.fn(), updateOne: vi.fn() };
  const subjectModel = { findById: vi.fn(), find: vi.fn(), findOne: vi.fn(), create: vi.fn() };
  const bookModel = { findById: vi.fn(), find: vi.fn(), aggregate: vi.fn(), create: vi.fn() };
  const teacherModel = { findById: vi.fn(), findOne: vi.fn(), exists: vi.fn(), find: vi.fn(), create: vi.fn() };
  const assignmentModel = { findOne: vi.fn(), findOneAndUpdate: vi.fn(), exists: vi.fn() };
  const userModel = { findById: vi.fn(), findOne: vi.fn(), find: vi.fn() };
  const periodModel = { findById: vi.fn(), findOne: vi.fn(), find: vi.fn(), create: vi.fn() };
  const classPeriodSettingModel = { findOne: vi.fn(), find: vi.fn(), create: vi.fn() };
  const scheduleBreakModel = { findOne: vi.fn(), find: vi.fn(), create: vi.fn() };
  const studentModel = { find: vi.fn(), findById: vi.fn() };
  const parentStudentModel = { find: vi.fn() };
  const timetableModel = { findById: vi.fn(), findOne: vi.fn(), findOneAndUpdate: vi.fn(), exists: vi.fn() };
  let service: AcademicManagementService;

  beforeEach(async () => {
    vi.clearAllMocks();
    classPeriodSettingModel.findOne.mockReturnValue({ lean: vi.fn().mockResolvedValue(null) });
    scheduleBreakModel.findOne.mockReturnValue({ lean: vi.fn().mockResolvedValue(null) });
    scheduleBreakModel.find.mockReturnValue({ lean: vi.fn().mockResolvedValue([]) });
    periodModel.find.mockReturnValue({ select: vi.fn().mockReturnThis(), lean: vi.fn().mockResolvedValue([]) });
    classModel.updateOne.mockReturnValue({ exec: vi.fn().mockResolvedValue({ acknowledged: true }) });
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AcademicManagementService,
        { provide: getModelToken(AcademicYear.name), useValue: academicYearModel },
        { provide: getModelToken(SchoolClass.name), useValue: classModel },
        { provide: getModelToken(Subject.name), useValue: subjectModel },
        { provide: getModelToken(Book.name), useValue: bookModel },
        { provide: getModelToken(Teacher.name), useValue: teacherModel },
        { provide: getModelToken(TeacherAssignment.name), useValue: assignmentModel },
        { provide: getModelToken(User.name), useValue: userModel },
        { provide: getModelToken(AcademicPeriod.name), useValue: periodModel },
        { provide: getModelToken(ClassPeriodSetting.name), useValue: classPeriodSettingModel },
        { provide: getModelToken(ScheduleBreak.name), useValue: scheduleBreakModel },
        { provide: getModelToken(Timetable.name), useValue: timetableModel },
        { provide: getModelToken(Student.name), useValue: studentModel },
        { provide: getModelToken(ParentStudent.name), useValue: parentStudentModel },
      ],
    }).compile();
    service = module.get<AcademicManagementService>(AcademicManagementService);
  });

  it('does not allocate a subject that is not attached to the selected section', async () => {
    const classId = new Types.ObjectId();
    const subjectId = new Types.ObjectId();
    const teacherId = new Types.ObjectId();
    const otherClassId = new Types.ObjectId();
    classModel.findById.mockReturnValue({
      lean: vi.fn().mockResolvedValue({ _id: classId, isActive: true, academicYear: '2083' }),
    });
    subjectModel.findById.mockReturnValue({
      lean: vi.fn().mockResolvedValue({ _id: subjectId, isActive: true, classIds: [otherClassId] }),
    });
    teacherModel.findById.mockReturnValue({
      lean: vi.fn().mockResolvedValue({ _id: teacherId, isActive: true }),
    });

    await expect(service.saveAssignment({
      classId: classId.toString(),
      subjectId: subjectId.toString(),
      teacherId: teacherId.toString(),
    })).rejects.toBeInstanceOf(BadRequestException);
    expect(assignmentModel.findOneAndUpdate).not.toHaveBeenCalled();
  });

  it('rejects duplicate class slots before saving a timetable', async () => {
    const classId = new Types.ObjectId();
    const academicYearId = new Types.ObjectId();
    const periodId = new Types.ObjectId();
    const subjectId = new Types.ObjectId();
    const teacherId = new Types.ObjectId();
    classModel.findById.mockReturnValue({
      lean: vi.fn().mockResolvedValue({ _id: classId, isActive: true, academicYear: '2083' }),
    });
    academicYearModel.findById.mockReturnValue({
      lean: vi.fn().mockResolvedValue({ _id: academicYearId, name: '2083' }),
    });
    timetableModel.findOne.mockResolvedValue(null);
    periodModel.find.mockReturnValue({ select: vi.fn().mockReturnThis(), lean: vi.fn().mockResolvedValue([
      { _id: periodId, periodNumber: 1, startTime: '09:00', endTime: '09:45' },
    ]) });
    subjectModel.findOne.mockReturnValue({ lean: vi.fn().mockResolvedValue({ _id: subjectId }) });
    teacherModel.findOne.mockReturnValue({ populate: vi.fn().mockReturnValue({ lean: vi.fn().mockResolvedValue({ userId: teacherId }) }) });

    const entry = {
      dayOfWeek: 'monday' as const,
      periodId: periodId.toString(),
      subjectId: subjectId.toString(),
      teacherId: teacherId.toString(),
    };
    await expect(service.saveTimetable(classId.toString(), {
      academicYearId: academicYearId.toString(),
      entries: [entry, entry],
    })).rejects.toBeInstanceOf(ConflictException);
    expect(timetableModel.findOneAndUpdate).not.toHaveBeenCalled();
  });

  it('rejects overlapping period times', async () => {
    const academicYearId = new Types.ObjectId();
    academicYearModel.exists.mockResolvedValue(true);
    academicYearModel.findById.mockReturnValue({ lean: vi.fn().mockResolvedValue({ _id: academicYearId, name: '2083' }) });
    periodModel.findOne.mockReturnValue({
      lean: vi.fn().mockResolvedValue({ periodNumber: 1, name: 'Period 1' }),
    });

    await expect(service.createPeriod({
      academicYearId: academicYearId.toString(),
      periodNumber: 2,
      name: 'Period 2',
      startTime: '09:30',
      endTime: '10:15',
    })).rejects.toBeInstanceOf(ConflictException);
    expect(periodModel.create).not.toHaveBeenCalled();
  });
});
