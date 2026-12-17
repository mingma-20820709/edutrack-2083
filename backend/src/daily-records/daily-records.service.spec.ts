import { ForbiddenException } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import { Types } from 'mongoose';
import { Timetable } from '../academic-management/schemas/timetable.schema.js';
import { AcademicPeriod } from '../academic-management/schemas/period.schema.js';
import { Assignment } from '../assignments/schemas/assignment.schema.js';
import { StudentResponse } from '../responses/schemas/response.schema.js';
import { Evaluation } from '../evaluations/schemas/evaluation.schema.js';
import { BasicSkillRecord } from '../basic-skills/schemas/basic-skill-record.schema.js';
import { HandwritingAssessment } from '../handwriting/schemas/handwriting-assessment.schema.js';
import { StudentWeakness } from '../weaknesses/schemas/student-weakness.schema.js';
import { Teacher } from '../teachers/schemas/teacher.schema.js';
import { User } from '../users/schemas/user.schema.js';
import { SchoolClass } from '../classes/schemas/class.schema.js';
import { Student } from '../students/schemas/student.schema.js';
import { UserRole } from '../users/schemas/user.schema.js';
import { DailyRecordsService } from './daily-records.service.js';
import { DailyAttendance } from './schemas/daily-attendance.schema.js';
import { DailyStudentNote } from './schemas/daily-student-note.schema.js';
import { DisciplineObservation } from '../discipline/schemas/discipline-observation.schema.js';

const query = () => {
  const result: any = {};
  result.lean = vi.fn().mockResolvedValue(null);
  result.select = vi.fn(() => result);
  result.sort = vi.fn(() => result);
  result.populate = vi.fn(() => result);
  return result;
};
const modelMock = () => ({
  find: vi.fn(() => query()),
  findOne: vi.fn(() => query()),
  findById: vi.fn(() => query()),
  findOneAndUpdate: vi.fn(),
  updateOne: vi.fn(),
});

describe('DailyRecordsService', () => {
  let service: DailyRecordsService;
  const classId = new Types.ObjectId().toString();
  const teacherId = new Types.ObjectId().toString();
  const studentId = new Types.ObjectId().toString();
  const attendanceModel = modelMock();
  const classModel = modelMock();
  const studentModel = modelMock();
  const timetableModel = modelMock();

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DailyRecordsService,
        { provide: getModelToken(DailyAttendance.name), useValue: attendanceModel },
        { provide: getModelToken(DailyStudentNote.name), useValue: modelMock() },
        { provide: getModelToken(DisciplineObservation.name), useValue: modelMock() },
        { provide: getModelToken(Assignment.name), useValue: modelMock() },
        { provide: getModelToken(StudentResponse.name), useValue: modelMock() },
        { provide: getModelToken(Evaluation.name), useValue: modelMock() },
        { provide: getModelToken(BasicSkillRecord.name), useValue: modelMock() },
        { provide: getModelToken(HandwritingAssessment.name), useValue: modelMock() },
        { provide: getModelToken(StudentWeakness.name), useValue: modelMock() },
        { provide: getModelToken(SchoolClass.name), useValue: classModel },
        { provide: getModelToken(Student.name), useValue: studentModel },
        { provide: getModelToken(User.name), useValue: modelMock() },
        { provide: getModelToken(Timetable.name), useValue: timetableModel },
        { provide: getModelToken(Teacher.name), useValue: modelMock() },
        { provide: getModelToken(AcademicPeriod.name), useValue: modelMock() },
      ],
    }).compile();
    service = module.get<DailyRecordsService>(DailyRecordsService);
  });

  it('returns the selected student attendance for an academic staff member', async () => {
    classModel.findById.mockReturnValue({
      lean: vi.fn().mockResolvedValue({
        _id: new Types.ObjectId(classId),
        className: 'Grade 5',
        section: 'A',
      }),
    });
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
      UserRole.ADMIN,
    );

    expect(result.students).toMatchObject([
      { studentId: expect.any(Types.ObjectId), firstName: 'Asha', status: undefined },
    ]);
    expect(result.isMarked).toBe(false);
  });

  it('rejects a teacher who is not the regular first-period class teacher', async () => {
    classModel.findById.mockReturnValue({
      lean: vi.fn().mockResolvedValue({
        _id: new Types.ObjectId(classId),
        classTeacherId: new Types.ObjectId(teacherId),
        className: 'Grade 5',
      }),
    });
    timetableModel.findOne.mockReturnValue({
      lean: vi.fn().mockResolvedValue(null),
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
