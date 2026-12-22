import { Injectable, BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Student, StudentStatus } from '../students/schemas/student.schema.js';
import { Teacher } from '../teachers/schemas/teacher.schema.js';
import { SchoolClass } from '../classes/schemas/class.schema.js';
import { TeacherAssignment } from '../teacher-assignments/schemas/teacher-assignment.schema.js';
import { Assignment, AssignmentStatus, AssignmentKind } from '../assignments/schemas/assignment.schema.js';
import { ProjectActivity, ProjectActivityStatus } from '../project-activities/schemas/project-activity.schema.js';
import { ProjectSubmission, ProjectSubmissionStatus } from '../project-activities/schemas/project-submission.schema.js';
import { StudentResponse, ResponseStatus } from '../responses/schemas/response.schema.js';
import { Evaluation } from '../evaluations/schemas/evaluation.schema.js';
import { DailyAttendance, AttendanceStatus } from '../daily-records/schemas/daily-attendance.schema.js';
import { StudentWeakness, WeaknessStatus } from '../weaknesses/schemas/student-weakness.schema.js';
import { ParentStudent } from '../parent-students/schemas/parent-student.schema.js';
import { Enrollment, EnrollmentStatus } from '../enrollments/schemas/enrollment.schema.js';
import { Timetable, TimetableStatus, TimetableDay } from '../academic-management/schemas/timetable.schema.js';
import { ReportsService } from '../reports/reports.service.js';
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
    @InjectModel(ProjectActivity.name) private readonly projectActivityModel: Model<ProjectActivity>,
    @InjectModel(ProjectSubmission.name) private readonly projectSubmissionModel: Model<ProjectSubmission>,
    @InjectModel(StudentResponse.name) private readonly responseModel: Model<StudentResponse>,
    @InjectModel(Evaluation.name) private readonly evaluationModel: Model<Evaluation>,
    @InjectModel(DailyAttendance.name) private readonly attendanceModel: Model<DailyAttendance>,
    @InjectModel(StudentWeakness.name) private readonly weaknessModel: Model<StudentWeakness>,
    @InjectModel(ParentStudent.name) private readonly parentStudentModel: Model<ParentStudent>,
    @InjectModel(Enrollment.name) private readonly enrollmentModel: Model<Enrollment>,
    @InjectModel(Timetable.name) private readonly timetableModel: Model<Timetable>,
    private readonly reportsService: ReportsService,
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
      publishedAt: { $gte: fromDate, $lte: toDate },
    };
    const [
      totalStudents, totalTeachers, totalClasses, assignments,
      attendance, activeWeaknesses, activeWeaknessStudents, recentEvaluations,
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
      this.weaknessModel.distinct('studentId', { status: WeaknessStatus.ACTIVE }),
      this.evaluationModel.distinct('responseId', { evaluatedAt: { $gte: fromDate, $lte: toDate } }),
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
      learningSupport: { activeWeaknessRecords: activeWeaknesses, studentsNeedingSupport: activeWeaknessStudents.length },
      assessment: { evaluatedResponsesInPeriod: recentEvaluations.length },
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
      createdBy: new Types.ObjectId(userId),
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



  async getDailyTeachingOverview(userId: string, role: UserRole, dateInput?: string) {
    const isAcademicStaff = [...ACADEMIC_STAFF_ROLES, UserRole.MANAGER].includes(role);
    const isTeachingStaff = TEACHING_STAFF_ROLES.includes(role as (typeof TEACHING_STAFF_ROLES)[number]);
    if (!isAcademicStaff && !isTeachingStaff) {
      throw new ForbiddenException('You cannot view the school daily teaching overview');
    }
    const schoolNow = this.schoolDateTime();
    const dateKey = dateInput ?? schoolNow.dateKey;
    if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(dateKey) || Number.isNaN(Date.parse(dateKey + 'T00:00:00.000Z'))) {
      throw new BadRequestException('Date must use YYYY-MM-DD format');
    }
    const dayDate = new Date(dateKey + 'T00:00:00.000Z');
    const dayOfWeek = (['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'] as const)[dayDate.getUTCDay()] as TimetableDay;
    const nextDate = new Date(dayDate);
    nextDate.setUTCDate(nextDate.getUTCDate() + 1);
    const userObjectId = new Types.ObjectId(userId);

    let teacherId: Types.ObjectId | undefined;
    let teacherClassIds: Types.ObjectId[] = [];
    let classTeacherIds: Types.ObjectId[] = [];
    if (isTeachingStaff) {
      if (!Types.ObjectId.isValid(userId)) throw new ForbiddenException('Invalid teacher session');
      const teacher = await this.teacherModel.findOne({ userId: userObjectId, isActive: true }).select('_id').lean();
      if (!teacher) throw new NotFoundException('Active teacher profile not found');
      teacherId = teacher._id;
      const [classTeacherClasses, todaysTimetables] = await Promise.all([
        this.classModel.find({ classTeacherId: userObjectId, isActive: true }).select('_id').lean(),
        this.timetableModel.find({
          status: TimetableStatus.PUBLISHED,
          entries: { $elemMatch: { dayOfWeek, teacherId: teacher._id } },
        }).select('classId').lean(),
      ]);
      classTeacherIds = classTeacherClasses.map((item) => item._id);
      teacherClassIds = todaysTimetables.map((item) => item.classId);
    }

    let classIds: Types.ObjectId[];
    if (isAcademicStaff) {
      const allClasses = await this.classModel.find({ isActive: true }).select('_id').sort({ className: 1, section: 1 }).limit(200).lean();
      classIds = allClasses.map((item) => item._id);
    } else {
      classIds = [...new Map([...classTeacherIds, ...teacherClassIds].map((id) => [id.toString(), id])).values()];
    }
    if (!classIds.length) {
      return { date: dateKey, dayOfWeek, generatedAt: new Date().toISOString(), classes: [], summary: { classes: 0, periods: 0, classwork: 0, homework: 0, attendance: { present: 0, late: 0, absent: 0, leave: 0, unmarked: 0, total: 0 } } };
    }

    const [classes, timetables, assignments, projects, enrollments, attendanceRecords] = await Promise.all([
      this.classModel.find({ _id: { $in: classIds }, isActive: true })
        .select('className section academicYear classTeacherId')
        .populate('classTeacherId', 'displayName username')
        .sort({ className: 1, section: 1 }).lean(),
      this.timetableModel.find({
        classId: { $in: classIds },
        status: TimetableStatus.PUBLISHED,
        'entries.dayOfWeek': dayOfWeek,
      })
        .populate('entries.periodId', 'periodNumber startTime endTime sessionType')
        .populate('entries.subjectId', 'name code')
        .populate({ path: 'entries.teacherId', select: 'employeeId firstName middleName lastName userId', populate: { path: 'userId', select: 'displayName username' } })
        .lean(),
      this.assignmentModel.find({
        classId: { $in: classIds },
        status: { $in: [AssignmentStatus.PUBLISHED, AssignmentStatus.CLOSED] },
        $or: [
          { kind: AssignmentKind.CLASSWORK, sessionDate: { $gte: dayDate, $lt: nextDate } },
          { kind: AssignmentKind.HOMEWORK, assignedAt: { $gte: dayDate, $lt: nextDate } },
        ],
      } as never)
        .select('-questions.answerKey -questions.explanation -questions.markingRubric')
        .populate('subjectId', 'name code')
        .populate('periodId', 'periodNumber startTime endTime sessionType')
        .populate('createdBy', 'displayName username')
        .sort({ assignedAt: 1, _id: 1 }).lean(),
      this.projectActivityModel.find({
        classId: { $in: classIds },
        status: { $in: [ProjectActivityStatus.PUBLISHED, ProjectActivityStatus.CLOSED] },
        assignedAt: { $gte: dayDate, $lt: nextDate },
      })
        .populate('subjectId', 'name code')
        .populate('periodId', 'periodNumber startTime endTime sessionType')
        .populate('createdBy', 'displayName username')
        .sort({ assignedAt: 1, _id: 1 }).lean(),
      this.enrollmentModel.find({ classId: { $in: classIds }, status: EnrollmentStatus.ACTIVE })
        .populate({ path: 'studentId', select: 'admissionNumber firstName middleName lastName rollNumber status', match: { status: StudentStatus.ACTIVE } })
        .sort({ rollNumber: 1, _id: 1 }).lean(),
      this.attendanceModel.find({ classId: { $in: classIds }, dateKey }).select('classId entries updatedAt').lean(),
    ]);
    const [responseRecords, projectSubmissions] = await Promise.all([
      this.responseModel.find({ assignmentId: { $in: assignments.map((item) => item._id) } })
        .select('assignmentId studentId status latestEvaluationId').lean(),
      this.projectSubmissionModel.find({ projectActivityId: { $in: projects.map((item) => item._id) } })
        .select('projectActivityId studentId status').lean(),
    ]);

    const getRefId = (value: unknown): string => {
      if (value && typeof value === 'object' && '_id' in value) return String((value as { _id: unknown })._id);
      return String(value);
    };
    const responseByAssignmentStudent = new Map(responseRecords.map((response) => [
      `${response.assignmentId.toString()}:${response.studentId.toString()}`,
      response,
    ]));
    const projectSubmissionByProjectStudent = new Map(projectSubmissions.map((submission) => [
      `${submission.projectActivityId.toString()}:${submission.studentId.toString()}`,
      submission,
    ]));
    const classTeacherSet = new Set(classTeacherIds.map((id) => id.toString()));
    const attendanceByClass = new Map<string, { entries: Map<string, { status: AttendanceStatus; remarks?: string }>; updatedAt?: Date }>();
    for (const record of attendanceRecords) {
      attendanceByClass.set(record.classId.toString(), {
        entries: new Map(record.entries.map((entry) => [entry.studentId.toString(), { status: entry.status, remarks: entry.remarks }])),
        updatedAt: record.updatedAt,
      });
    }
    const rosterByClass = new Map<string, Array<Record<string, unknown>>>();
    for (const enrollment of enrollments) {
      const student = enrollment.studentId as unknown as {
        _id: Types.ObjectId; admissionNumber: string; firstName: string; middleName?: string;
        lastName: string; rollNumber?: number; status?: StudentStatus;
      } | null;
      if (!student?._id) continue;
      const key = enrollment.classId.toString();
      const roster = rosterByClass.get(key) ?? [];
      const attendanceEntry = attendanceByClass.get(key)?.entries.get(student._id.toString());
      roster.push({
        _id: student._id,
        admissionNumber: student.admissionNumber,
        name: [student.firstName, student.middleName, student.lastName].filter(Boolean).join(' '),
        rollNumber: enrollment.rollNumber ?? student.rollNumber ?? null,
        attendanceStatus: attendanceEntry?.status ?? null,
        attendanceRemarks: attendanceEntry?.remarks ?? null,
      });
      rosterByClass.set(key, roster);
    }
    const schoolTime = schoolNow.time;
    const nowMinutes = schoolTime.hour * 60 + schoolTime.minute;
    const isSelectedDateToday = dateKey === schoolNow.dateKey;
    const classRows = classes.map((schoolClass) => {
      const isClassTeacher = classTeacherSet.has(schoolClass._id.toString());
      const isFullDay = isAcademicStaff || isClassTeacher;
      const timetable = timetables.find((item) => item.classId.toString() === schoolClass._id.toString());
      const dayEntries = (timetable?.entries ?? [])
        .filter((entry) => entry.dayOfWeek === dayOfWeek)
        .filter((entry) => isFullDay || getRefId(entry.teacherId) === teacherId?.toString())
        .map((entry) => {
          const period = entry.periodId as unknown as { startTime?: string; endTime?: string };
          const start = period?.startTime ? this.timeToMinutes(period.startTime) : -1;
          const end = period?.endTime ? this.timeToMinutes(period.endTime) : -1;
          const isCurrentPeriod = isSelectedDateToday && start >= 0 && end > start && nowMinutes >= start && nowMinutes < end;
          const isUpcomingPeriod = isSelectedDateToday && start > nowMinutes;
          return {
            ...entry,
            isCurrentPeriod,
            isUpcomingPeriod,
            periodState: isCurrentPeriod ? 'current' : isUpcomingPeriod ? 'upcoming' : 'completed',
            assignments: assignments.filter((assignment) =>
              assignment.classId.toString() === schoolClass._id.toString() &&
              getRefId(assignment.periodId) === getRefId(entry.periodId) &&
              (isFullDay || getRefId(assignment.createdBy) === userId),
            ),
            projects: projects.filter((project) =>
              project.classId.toString() === schoolClass._id.toString() &&
              getRefId(project.periodId) === getRefId(entry.periodId) &&
              (isFullDay || getRefId(project.createdBy) === userId),
            ),
          };
        })
        .sort((a, b) => {
          const left = (a.periodId as unknown as { startTime?: string }).startTime ?? '';
          const right = (b.periodId as unknown as { startTime?: string }).startTime ?? '';
          return left.localeCompare(right);
        });
      const classAssignments = assignments.filter((assignment) =>
        assignment.classId.toString() === schoolClass._id.toString() &&
        (isAcademicStaff || isClassTeacher || getRefId(assignment.createdBy) === userId),
      );
      const classProjects = projects.filter((project) =>
        project.classId.toString() === schoolClass._id.toString() &&
        (isAcademicStaff || isClassTeacher || getRefId(project.createdBy) === userId),
      );
      const currentPeriod = dayEntries.find((entry) => entry.isCurrentPeriod) ?? null;
      const classAttendance = attendanceByClass.get(schoolClass._id.toString());
      const attendanceCounts = {
        present: 0, late: 0, absent: 0, leave: 0,
        unmarked: rosterByClass.get(schoolClass._id.toString())?.length ?? 0,
      };
      for (const entry of classAttendance?.entries.values() ?? []) {
        attendanceCounts[entry.status] += 1;
        attendanceCounts.unmarked = Math.max(0, attendanceCounts.unmarked - 1);
      }
      return {
        class: schoolClass,
        isClassTeacher,
        isFullDay,
        currentPeriodId: currentPeriod ? getRefId(currentPeriod.periodId) : null,
        periods: dayEntries,
        students: isFullDay ? (rosterByClass.get(schoolClass._id.toString()) ?? []).map((student) => {
          const studentId = String(student._id);
          const activitySummary = {
            classwork: { assigned: 0, submitted: 0, evaluated: 0, awaitingEvaluation: 0, inProgress: 0, notStarted: 0 },
            homework: { assigned: 0, submitted: 0, evaluated: 0, awaitingEvaluation: 0, inProgress: 0, notStarted: 0 },
            projects: { assigned: 0, submitted: 0, reviewed: 0, returned: 0, notSubmitted: 0 },
          };
          for (const assignment of classAssignments) {
            if (!assignment.studentIds.some((id) => id.toString() === studentId)) continue;
            const bucket = assignment.kind === AssignmentKind.CLASSWORK ? activitySummary.classwork : activitySummary.homework;
            bucket.assigned += 1;
            const response = responseByAssignmentStudent.get(`${assignment._id.toString()}:${studentId}`);
            if (!response) bucket.notStarted += 1;
            else if (response.status === ResponseStatus.IN_PROGRESS) bucket.inProgress += 1;
            else {
              bucket.submitted += 1;
              if (response.latestEvaluationId) bucket.evaluated += 1;
              else bucket.awaitingEvaluation += 1;
            }
          }
          for (const project of classProjects) {
            if (!project.studentIds.some((id) => id.toString() === studentId)) continue;
            activitySummary.projects.assigned += 1;
            const submission = projectSubmissionByProjectStudent.get(`${project._id.toString()}:${studentId}`);
            if (!submission) activitySummary.projects.notSubmitted += 1;
            else {
              activitySummary.projects.submitted += 1;
              if (submission.status === ProjectSubmissionStatus.REVIEWED) activitySummary.projects.reviewed += 1;
              if (submission.status === ProjectSubmissionStatus.RETURNED) activitySummary.projects.returned += 1;
            }
          }
          return { ...student, activitySummary };
        }) : [],
        attendance: isFullDay ? { ...attendanceCounts, total: attendanceCounts.present + attendanceCounts.late + attendanceCounts.absent + attendanceCounts.leave + attendanceCounts.unmarked, isMarked: Boolean(classAttendance), updatedAt: classAttendance?.updatedAt ?? null } : null,
        classwork: classAssignments.filter((item) => item.kind === AssignmentKind.CLASSWORK),
        homework: classAssignments.filter((item) => item.kind === AssignmentKind.HOMEWORK),
      };
    });

    const periods = classRows.reduce((sum, item) => sum + item.periods.length, 0);
    const classwork = classRows.reduce((sum, item) => sum + item.classwork.length, 0);
    const homework = classRows.reduce((sum, item) => sum + item.homework.length, 0);
    const attendance = classRows.reduce((total, item) => {
      if (!item.attendance) return total;
      return {
        present: total.present + item.attendance.present,
        late: total.late + item.attendance.late,
        absent: total.absent + item.attendance.absent,
        leave: total.leave + item.attendance.leave,
        unmarked: total.unmarked + item.attendance.unmarked,
        total: total.total + item.attendance.total,
      };
    }, { present: 0, late: 0, absent: 0, leave: 0, unmarked: 0, total: 0 });
    return {
      date: dateKey,
      dayOfWeek,
      generatedAt: new Date().toISOString(),
      accessScope: isAcademicStaff ? 'school' : 'teacher_and_class_teacher',
      classes: classRows,
      summary: { classes: classRows.length, periods, classwork, homework, attendance },
    };
  }

  async getStudentDashboard(userId: string, role: UserRole) {
    if (role !== UserRole.STUDENT) throw new ForbiddenException('This dashboard is only available to student accounts');
    const { from, to } = this.lastThirtyDays();
    const report = await this.reportsService.getMyProgress(userId, { from, to }, role);
    return {
      generatedAt: new Date().toISOString(),
      student: report.student,
      period: report.period,
      summary: report.summary,
      upcomingWork: report.work
        .filter((item) => item.status === 'pending' && (!item.dueAt || new Date(item.dueAt) >= new Date()))
        .sort((a, b) => {
          const left = a.dueAt ? new Date(a.dueAt).getTime() : Number.MAX_SAFE_INTEGER;
          const right = b.dueAt ? new Date(b.dueAt).getTime() : Number.MAX_SAFE_INTEGER;
          return left - right;
        }),
      activeWeaknesses: report.weaknesses.filter((item) => item.status === WeaknessStatus.ACTIVE),
      skillTrends: report.skillTrends,
    };
  }

  async getParentDashboard(userId: string, role: UserRole) {
    if (role !== UserRole.PARENT) throw new ForbiddenException('This dashboard is only available to parent accounts');
    if (!Types.ObjectId.isValid(userId)) throw new ForbiddenException('Invalid parent session');
    const links = await this.parentStudentModel.find({
      parentUserId: new Types.ObjectId(userId),
      isActive: true,
    }).lean();
    const studentIds = links.map((link) => link.studentId);
    const students = studentIds.length
      ? await this.studentModel.find({ _id: { $in: studentIds } })
          .select('admissionNumber firstName middleName lastName nameNepali rollNumber status currentClassId')
          .populate('currentClassId', 'className section academicYear')
          .lean()
      : [];
    const studentById = new Map(students.map((student) => [student._id.toString(), student]));
    const { from, to } = this.lastThirtyDays();
    const children = await Promise.all(links.map(async (link) => {
      const student = studentById.get(link.studentId.toString());
      if (!student) return null;
      const canViewResults = Boolean(link.canViewResults);
      const progress = canViewResults && student.currentClassId
        ? await this.reportsService.getStudentProgress(student._id.toString(), { from, to }, userId, role)
        : null;
      const todayKey = this.schoolDateTime().dateKey;
      const todayStart = new Date(todayKey + 'T00:00:00.000Z');
      const tomorrowStart = new Date(todayStart);
      tomorrowStart.setUTCDate(tomorrowStart.getUTCDate() + 1);
      const dailyActivities = await this.assignmentModel.find({
        studentIds: student._id,
        status: { $in: [AssignmentStatus.PUBLISHED, AssignmentStatus.CLOSED] },
        $or: [
          { kind: AssignmentKind.CLASSWORK, sessionDate: { $gte: todayStart, $lt: tomorrowStart } },
          { kind: AssignmentKind.HOMEWORK, assignedAt: { $gte: todayStart, $lt: tomorrowStart } },
        ],
      })
        .select('title kind status assignedAt sessionDate dueAt periodId sessionType dayOfWeek subjectId classId createdBy')
        .populate('periodId', 'periodNumber startTime endTime sessionType')
        .populate('subjectId', 'name code')
        .populate('classId', 'className section')
        .populate('createdBy', 'displayName username')
        .sort({ assignedAt: 1, _id: 1 }).lean();
      const todayProjects = await this.projectActivityModel.find({
        studentIds: student._id,
        status: { $in: [ProjectActivityStatus.PUBLISHED, ProjectActivityStatus.CLOSED] },
        assignedAt: { $gte: todayStart, $lt: tomorrowStart },
      })
        .select('title instructions status assignedAt dueAt periodId sessionType dayOfWeek subjectId classId createdBy')
        .populate('periodId', 'periodNumber startTime endTime sessionType')
        .populate('subjectId', 'name code')
        .populate('classId', 'className section')
        .populate('createdBy', 'displayName username')
        .sort({ assignedAt: 1, _id: 1 }).lean();
      const allDailyActivities = [
        ...dailyActivities,
        ...todayProjects.map((project) => ({ ...project, kind: 'project' as const })),
      ].sort((a, b) => {
        const left = (a.periodId as unknown as { periodNumber?: number })?.periodNumber ?? 999;
        const right = (b.periodId as unknown as { periodNumber?: number })?.periodNumber ?? 999;
        return left - right || new Date(a.assignedAt).getTime() - new Date(b.assignedAt).getTime();
      });
      return {
        student: {
          id: student._id,
          admissionNumber: student.admissionNumber,
          name: [student.firstName, student.middleName, student.lastName].filter(Boolean).join(' '),
          nameNepali: student.nameNepali,
          rollNumber: student.rollNumber,
          status: student.status,
          class: student.currentClassId,
        },
        relationship: link.relationship,
        permissions: {
          canViewResults,
          canViewAttendance: Boolean(link.canViewAttendance),
          canReceiveNotifications: Boolean(link.canReceiveNotifications),
        },
        summary: progress?.summary ?? null,
        upcomingWork: progress?.work.filter((item) => item.status === 'pending') ?? [],
        dailyActivities: allDailyActivities,
        activeWeaknesses: progress?.weaknesses.filter((item) => item.status === WeaknessStatus.ACTIVE) ?? [],
      };
    }));
    return {
      generatedAt: new Date().toISOString(),
      period: { from, to, days: 30 },
      children: children.filter((child): child is NonNullable<typeof child> => child !== null),
    };
  }

  private schoolDateTime(now = new Date()) {
    const timezone = process.env.SCHOOL_TIMEZONE || 'Asia/Kathmandu';
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(now);
    const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
    return {
      dateKey: `${values.year}-${values.month}-${values.day}`,
      time: { hour: Number(values.hour), minute: Number(values.minute) },
    };
  }

  private timeToMinutes(value: string) {
    const [hours, minutes] = value.split(':').map(Number);
    return hours * 60 + minutes;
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
