import { Injectable, ForbiddenException, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Student, StudentStatus } from '../students/schemas/student.schema.js';
import { Teacher } from '../teachers/schemas/teacher.schema.js';
import { SchoolClass } from '../classes/schemas/class.schema.js';
import { TeacherAssignment } from '../teacher-assignments/schemas/teacher-assignment.schema.js';
import { Assignment, AssignmentStatus, AssignmentKind } from '../assignments/schemas/assignment.schema.js';
import { StudentResponse, ResponseStatus } from '../responses/schemas/response.schema.js';
import { Evaluation } from '../evaluations/schemas/evaluation.schema.js';
import { DailyAttendance, AttendanceStatus } from '../daily-records/schemas/daily-attendance.schema.js';
import { StudentWeakness, WeaknessStatus } from '../weaknesses/schemas/student-weakness.schema.js';
import { ACADEMIC_STAFF_ROLES, TEACHING_STAFF_ROLES, UserRole } from '../users/schemas/user.schema.js';

type AttendanceCount = { _id: AttendanceStatus; count: number };

@Injectable()
export class DashboardService {
  constructor(
    @InjectModel(Student.name) private readonly studentModel: Model<Student>,
    @InjectModel(Teacher.name) private readonly teacherModel: Model<Teacher>,
    @InjectModel(SchoolClass.name) private readonly classModel: Model<SchoolClass>,
    @InjectModel(TeacherAssignment.name) private readonly teacherAssignmentModel: Model<TeacherAssignment>,
    @InjectModel(Assignment.name) private readonly assignmentModel: Model<Assignment>,
    @InjectModel(StudentResponse.name) private readonly responseModel: Model<StudentResponse>,
    @InjectModel(Evaluation.name) private readonly evaluationModel: Model<Evaluation>,
    @InjectModel(DailyAttendance.name) private readonly attendanceModel: Model<DailyAttendance>,
    @InjectModel(StudentWeakness.name) private readonly weaknessModel: Model<StudentWeakness>,
  ) {}

  async getAdminDashboard(role: UserRole) {
    if (![...ACADEMIC_STAFF_ROLES, UserRole.MANAGER].includes(role)) {
      throw new ForbiddenException('You cannot view the academic administration dashboard');
    }
    const { from, to, fromDate, toDate } = this.lastThirtyDays();
    const studentFilter = {
      status: { $nin: [StudentStatus.INACTIVE, StudentStatus.TRANSFERRED, StudentStatus.GRADUATED] },
    };
    const assignmentFilter = {
      status: AssignmentStatus.PUBLISHED,
      assignedAt: { $gte: fromDate, $lte: toDate },
    };
    const [
      totalStudents, totalTeachers, totalClasses, assignments,
      attendance, activeWeaknesses, recentEvaluations,
    ] = await Promise.all([
      this.studentModel.countDocuments(studentFilter as never),
      this.teacherModel.countDocuments({ isActive: true }),
      this.classModel.countDocuments({ isActive: true }),
      this.assignmentModel.find(assignmentFilter as never).select('_id kind studentIds totalMarks').lean(),
      this.attendanceModel.aggregate([
        { $match: { dateKey: { $gte: from, $lte: to } } },
        { $unwind: '$entries' },
        { $group: { _id: '$entries.status', count: { $sum: 1 } } },
      ]).exec() as Promise<AttendanceCount[]>,
      this.weaknessModel.countDocuments({ status: WeaknessStatus.ACTIVE }),
      this.evaluationModel.countDocuments({ evaluatedAt: { $gte: fromDate, $lte: toDate } }),
    ]);
    const assignmentIds = assignments.map((item) => item._id);
    const [submittedResponses, awaitingEvaluation, evaluatedResponses] = assignmentIds.length
      ? await Promise.all([
          this.responseModel.countDocuments({ assignmentId: { $in: assignmentIds }, status: { $in: [ResponseStatus.SUBMITTED, ResponseStatus.RETURNED] } }),
          this.responseModel.countDocuments({ assignmentId: { $in: assignmentIds }, status: ResponseStatus.SUBMITTED, latestEvaluationId: { $exists: false } }),
          this.responseModel.countDocuments({ assignmentId: { $in: assignmentIds }, latestEvaluationId: { $exists: true } }),
        ])
      : [0, 0, 0];
    const attendanceMap = new Map(attendance.map((item) => [item._id, item.count]));
    const present = attendanceMap.get(AttendanceStatus.PRESENT) ?? 0;
    const late = attendanceMap.get(AttendanceStatus.LATE) ?? 0;
    const absent = attendanceMap.get(AttendanceStatus.ABSENT) ?? 0;
    const leave = attendanceMap.get(AttendanceStatus.LEAVE) ?? 0;
    const attendanceTotal = present + late + absent + leave;
    const assignedStudentSlots = assignments.reduce((sum, item) => sum + item.studentIds.length, 0);
    return {
      generatedAt: new Date().toISOString(),
      period: { from, to, days: 30 },
      people: { students: totalStudents, teachers: totalTeachers, activeClasses: totalClasses },
      learning: {
        publishedAssignments: assignments.length,
        classwork: assignments.filter((item) => item.kind === AssignmentKind.CLASSWORK).length,
        homework: assignments.filter((item) => item.kind === AssignmentKind.HOMEWORK).length,
        assignedStudentSlots,
        submittedResponses,
        evaluatedResponses,
        awaitingEvaluation,
        submissionRate: assignedStudentSlots ? Number((submittedResponses / assignedStudentSlots * 100).toFixed(2)) : null,
      },
      attendance: {
        present, late, absent, leave, recordedEntries: attendanceTotal,
        attendanceRate: attendanceTotal ? Number(((present + late) / attendanceTotal * 100).toFixed(2)) : null,
      },
      learningSupport: { activeWeaknessRecords: activeWeaknesses },
      assessment: { evaluationsCompleted: recentEvaluations },
    };
  }

  async getTeacherDashboard(userId: string, role: UserRole) {
    if (!TEACHING_STAFF_ROLES.includes(role as (typeof TEACHING_STAFF_ROLES)[number])) {
      throw new ForbiddenException('This dashboard is only available to teaching staff');
    }
    if (!Types.ObjectId.isValid(userId)) throw new ForbiddenException('Invalid user session');
    const teacher = await this.teacherModel.findOne({
      userId: new Types.ObjectId(userId),
      isActive: true,
    }).select('_id firstName middleName lastName employeeId').lean();
    if (!teacher) throw new NotFoundException('Active teacher profile not found');
    const assignments = await this.teacherAssignmentModel.find({
      teacherId: teacher._id,
      isActive: true,
    }).populate('classId', 'className section academicYear')
      .populate('subjectId', 'name code')
      .lean();
    if (!assignments.length) {
      return {
        generatedAt: new Date().toISOString(),
        teacher,
        period: this.lastThirtyDays().period,
        teachingAssignments: [],
        summary: { classes: 0, subjects: 0, publishedAssignments: 0, submittedResponses: 0, awaitingEvaluation: 0, activeWeaknessRecords: 0, studentsNeedingSupport: 0 },
      };
    }
    const pairs = assignments.map((item) => {
      const classRef = item.classId as unknown as Types.ObjectId | { _id: Types.ObjectId };
      const subjectRef = item.subjectId as unknown as Types.ObjectId | { _id: Types.ObjectId };
      return {
        classId: classRef instanceof Types.ObjectId ? classRef : classRef._id,
        subjectId: subjectRef instanceof Types.ObjectId ? subjectRef : subjectRef._id,
      };
    });
    const pairFilter = { $or: pairs };
    const { fromDate, toDate } = this.lastThirtyDays();
    const published = await this.assignmentModel.find({
      ...pairFilter,
      status: AssignmentStatus.PUBLISHED,
      assignedAt: { $gte: fromDate, $lte: toDate },
    } as never).select('_id studentIds').lean();
    const assignmentIds = published.map((item) => item._id);
    const [submittedResponses, awaitingEvaluation, activeWeaknessRecords, supportStudents] = await Promise.all([
      assignmentIds.length
        ? this.responseModel.countDocuments({ assignmentId: { $in: assignmentIds }, status: { $in: [ResponseStatus.SUBMITTED, ResponseStatus.RETURNED] } })
        : Promise.resolve(0),
      assignmentIds.length
        ? this.responseModel.countDocuments({ assignmentId: { $in: assignmentIds }, status: ResponseStatus.SUBMITTED, latestEvaluationId: { $exists: false } })
        : Promise.resolve(0),
      this.weaknessModel.countDocuments({ ...pairFilter, status: WeaknessStatus.ACTIVE } as never),
      this.weaknessModel.distinct('studentId', { ...pairFilter, status: WeaknessStatus.ACTIVE } as never),
    ]);
    const classIds = [...new Map(pairs.map((item) => [item.classId.toString(), item.classId])).values()];
    const subjectIds = [...new Map(pairs.map((item) => [item.subjectId.toString(), item.subjectId])).values()];
    return {
      generatedAt: new Date().toISOString(),
      teacher,
      period: { from: this.lastThirtyDays().from, to: this.lastThirtyDays().to, days: 30 },
      teachingAssignments: assignments.map((item) => ({
        class: item.classId,
        subject: item.subjectId,
        academicYearId: item.academicYearId,
      })),
      summary: {
        classes: classIds.length,
        subjects: subjectIds.length,
        publishedAssignments: published.length,
        submittedResponses,
        awaitingEvaluation,
        activeWeaknessRecords,
        studentsNeedingSupport: supportStudents.length,
      },
    };
  }

  private lastThirtyDays() {
    const now = new Date();
    const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 23, 59, 59, 999));
    const start = new Date(end);
    start.setUTCDate(start.getUTCDate() - 29);
    return {
      fromDate: start,
      toDate: end,
      from: start.toISOString().slice(0, 10),
      to: end.toISOString().slice(0, 10),
      period: { from: start.toISOString().slice(0, 10), to: end.toISOString().slice(0, 10), days: 30 },
    };
  }
}
