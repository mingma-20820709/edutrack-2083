import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { SchoolClass } from '../classes/schemas/class.schema.js';
import { Student, StudentStatus } from '../students/schemas/student.schema.js';
import { UserRole } from '../users/schemas/user.schema.js';
import {
  MonthlyAttendanceQueryDto,
  SaveDailyAttendanceDto,
} from './dto/daily-attendance.dto.js';
import {
  AttendanceStatus,
  DailyAttendance,
} from './schemas/daily-attendance.schema.js';

const attendanceRoles = new Set<UserRole>([
  UserRole.ADMIN,
  UserRole.ACADEMIC_COORDINATOR,
  UserRole.TEACHER,
]);

@Injectable()
export class DailyRecordsService {
  constructor(
    @InjectModel(DailyAttendance.name)
    private readonly attendanceModel: Model<DailyAttendance>,
    @InjectModel(SchoolClass.name)
    private readonly classModel: Model<SchoolClass>,
    @InjectModel(Student.name)
    private readonly studentModel: Model<Student>,
  ) {}

  async findClasses(userId: string, role: UserRole) {
    if (!attendanceRoles.has(role)) {
      throw new ForbiddenException('You cannot view attendance');
    }

    const filter =
      role === UserRole.TEACHER
        ? { classTeacherId: this.objectId(userId, 'user') }
        : {};

    return this.classModel
      .find(filter)
      .populate('classTeacherId', 'displayName username')
      .sort({ academicYear: -1, className: 1, section: 1 })
      .lean();
  }

  async findMonthlyAttendance(
    classId: string,
    query: MonthlyAttendanceQueryDto,
    userId: string,
    role: UserRole,
  ) {
    const schoolClass = await this.findClassForAccess(classId, userId, role);
    this.validateDateKey(query.from);
    this.validateDateKey(query.to);
    if (query.from > query.to) {
      throw new BadRequestException('The attendance date range is invalid');
    }
    const days =
      (Date.parse(`${query.to}T00:00:00Z`) -
        Date.parse(`${query.from}T00:00:00Z`)) /
        86_400_000 +
      1;
    if (days > 40) {
      throw new BadRequestException('Attendance can only be loaded one month at a time');
    }

    const records = await this.attendanceModel
      .find({
        classId: schoolClass._id,
        dateKey: { $gte: query.from, $lte: query.to },
      })
      .select('dateKey entries updatedAt')
      .sort({ dateKey: 1 })
      .lean();

    return records.map((record) => ({
      dateKey: record.dateKey,
      updatedAt: record.updatedAt,
      total: record.entries.length,
      ...this.countStatuses(record.entries),
    }));
  }

  async findDailyAttendance(
    classId: string,
    dateKey: string,
    userId: string,
    role: UserRole,
  ) {
    const schoolClass = await this.findClassForAccess(classId, userId, role);
    this.validateDateKey(dateKey);

    const [students, record] = await Promise.all([
      this.studentModel
        .find({
          currentClassId: schoolClass._id,
          status: StudentStatus.ACTIVE,
        })
        .select('admissionNumber firstName middleName lastName rollNumber')
        .sort({ rollNumber: 1, firstName: 1, lastName: 1 })
        .lean(),
      this.attendanceModel
        .findOne({ classId: schoolClass._id, dateKey })
        .lean(),
    ]);

    const savedEntries = new Map(
      (record?.entries ?? []).map((entry) => [
        entry.studentId.toString(),
        entry,
      ]),
    );

    return {
      class: schoolClass,
      dateKey,
      isMarked: Boolean(record),
      markedAt: record?.updatedAt,
      students: students.map((student) => {
        const saved = savedEntries.get(student._id.toString());
        return {
          studentId: student._id,
          admissionNumber: student.admissionNumber,
          firstName: student.firstName,
          middleName: student.middleName,
          lastName: student.lastName,
          rollNumber: student.rollNumber,
          status: saved?.status,
          remarks: saved?.remarks,
        };
      }),
    };
  }

  async saveDailyAttendance(
    classId: string,
    dto: SaveDailyAttendanceDto,
    userId: string,
    role: UserRole,
  ) {
    if (role !== UserRole.TEACHER) {
      throw new ForbiddenException(
        'Only the assigned class teacher can modify attendance',
      );
    }

    const schoolClass = await this.findClassForAccess(classId, userId, role);
    this.validateDateKey(dto.date);

    const suppliedIds = dto.entries.map((entry) => entry.studentId);
    if (new Set(suppliedIds).size !== suppliedIds.length) {
      throw new BadRequestException('A student can only be marked once');
    }

    const students = await this.studentModel
      .find({
        currentClassId: schoolClass._id,
        status: StudentStatus.ACTIVE,
      })
      .select('_id')
      .lean();
    const currentStudentIds = new Set(
      students.map((student) => student._id.toString()),
    );
    if (
      suppliedIds.length !== currentStudentIds.size ||
      suppliedIds.some((id) => !currentStudentIds.has(id))
    ) {
      throw new BadRequestException(
        'Attendance must include each active student in this class exactly once',
      );
    }

    await this.attendanceModel.findOneAndUpdate(
      {
        classId: schoolClass._id,
        dateKey: dto.date,
      },
      {
        $set: {
          entries: dto.entries.map((entry) => ({
            studentId: new Types.ObjectId(entry.studentId),
            status: entry.status,
            remarks: entry.remarks?.trim() || undefined,
          })),
          markedBy: this.objectId(userId, 'user'),
        },
      },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
    );

    return this.findDailyAttendance(classId, dto.date, userId, role);
  }

  private async findClassForAccess(
    classId: string,
    userId: string,
    role: UserRole,
  ) {
    if (!attendanceRoles.has(role)) {
      throw new ForbiddenException('You cannot view attendance');
    }
    const id = this.objectId(classId, 'class');
    const schoolClass = await this.classModel.findById(id).lean();
    if (!schoolClass) {
      throw new NotFoundException('Class not found');
    }
    if (
      role === UserRole.TEACHER &&
      schoolClass.classTeacherId?.toString() !== userId
    ) {
      throw new ForbiddenException(
        'You can only view or modify attendance for your assigned class',
      );
    }
    return schoolClass;
  }

  private countStatuses(
    entries: Array<{ status: AttendanceStatus }>,
  ) {
    return {
      present: entries.filter((entry) => entry.status === AttendanceStatus.PRESENT).length,
      absent: entries.filter((entry) => entry.status === AttendanceStatus.ABSENT).length,
      late: entries.filter((entry) => entry.status === AttendanceStatus.LATE).length,
      leave: entries.filter((entry) => entry.status === AttendanceStatus.LEAVE).length,
    };
  }

  private objectId(id: string, label: string) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException(`Invalid ${label} ID`);
    }
    return new Types.ObjectId(id);
  }

  private validateDateKey(dateKey: string) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) {
      throw new BadRequestException('Attendance date must use YYYY-MM-DD format');
    }
    const parsedDate = new Date(`${dateKey}T00:00:00.000Z`);
    if (
      Number.isNaN(parsedDate.getTime()) ||
      parsedDate.toISOString().slice(0, 10) !== dateKey
    ) {
      throw new BadRequestException('Attendance date is invalid');
    }
  }
}
