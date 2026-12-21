import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Assignment, AssignmentKind, AssignmentStatus } from '../assignments/schemas/assignment.schema.js';
import { ResponseStatus, StudentResponse } from '../responses/schemas/response.schema.js';
import { Evaluation } from '../evaluations/schemas/evaluation.schema.js';
import { BasicSkillRecord } from '../basic-skills/schemas/basic-skill-record.schema.js';
import { HandwritingAssessment } from '../handwriting/schemas/handwriting-assessment.schema.js';
import { StudentWeakness, WeaknessStatus } from '../weaknesses/schemas/student-weakness.schema.js';
import { DailyStudentNote } from './schemas/daily-student-note.schema.js';
import { DisciplineObservation } from '../discipline/schemas/discipline-observation.schema.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { NotificationCategory } from '../notifications/schemas/notification.schema.js';
import { SaveDailyStudentNoteDto } from './dto/daily-learning-record.dto.js';
import { SchoolClass } from '../classes/schemas/class.schema.js';
import { Student, StudentStatus } from '../students/schemas/student.schema.js';
import { AttendanceLevel, ACADEMIC_STAFF_ROLES, TEACHING_STAFF_ROLES, User, UserRole } from '../users/schemas/user.schema.js';
import {
  MonthlyAttendanceQueryDto,
  SaveDailyAttendanceDto,
} from './dto/daily-attendance.dto.js';
import {
  AttendanceStatus,
  DailyAttendance,
} from './schemas/daily-attendance.schema.js';

const attendanceRoles = new Set<UserRole>([
  ...ACADEMIC_STAFF_ROLES,
  UserRole.MANAGER,
  UserRole.LEVEL_COORDINATOR,
  ...TEACHING_STAFF_ROLES,
]);

@Injectable()
export class DailyRecordsService {
  constructor(
    @InjectModel(DailyAttendance.name)
    private readonly attendanceModel: Model<DailyAttendance>,
    @InjectModel(DailyStudentNote.name)
    private readonly dailyNoteModel: Model<DailyStudentNote>,
    @InjectModel(DisciplineObservation.name)
    private readonly disciplineModel: Model<DisciplineObservation>,
    @InjectModel(Assignment.name)
    private readonly assignmentModel: Model<Assignment>,
    @InjectModel(StudentResponse.name)
    private readonly responseModel: Model<StudentResponse>,
    @InjectModel(Evaluation.name)
    private readonly evaluationModel: Model<Evaluation>,
    @InjectModel(BasicSkillRecord.name)
    private readonly basicSkillModel: Model<BasicSkillRecord>,
    @InjectModel(HandwritingAssessment.name)
    private readonly handwritingModel: Model<HandwritingAssessment>,
    @InjectModel(StudentWeakness.name)
    private readonly weaknessModel: Model<StudentWeakness>,
    @InjectModel(SchoolClass.name)
    private readonly classModel: Model<SchoolClass>,
    @InjectModel(Student.name)
    private readonly studentModel: Model<Student>,
    @InjectModel(User.name)
    private readonly userModel: Model<User>,
    private readonly notificationsService: NotificationsService,
  ) {}

  async findClasses(userId: string, role: UserRole) {
    if (!attendanceRoles.has(role)) {
      throw new ForbiddenException('You cannot view attendance');
    }

    const classes = await this.classModel
      .find({ isActive: true })
      .populate('classTeacherId', 'displayName username')
      .sort({ academicYear: -1, className: 1, section: 1 })
      .lean();
    if (role === UserRole.LEVEL_COORDINATOR) {
      const user = await this.userModel.findById(this.objectId(userId, 'user')).select('attendanceLevel').lean();
      if (!user?.attendanceLevel) return [];
      return classes.filter((schoolClass) => this.classMatchesLevel(schoolClass.className, user.attendanceLevel!));
    }
    if (TEACHING_STAFF_ROLES.includes(role as (typeof TEACHING_STAFF_ROLES)[number])) {
      return classes.filter((schoolClass) => {
        const reference = schoolClass.classTeacherId as unknown as Types.ObjectId | { _id?: Types.ObjectId } | undefined;
        const classTeacherId = reference && typeof reference === 'object' && '_id' in reference
          ? reference._id?.toString()
          : reference?.toString();
        return classTeacherId === userId;
      });
    }
    return classes;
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

  async getAttendanceAnalytics(
    classId: string,
    query: MonthlyAttendanceQueryDto,
    userId: string,
    role: UserRole,
  ) {
    const schoolClass = await this.findClassForAccess(classId, userId, role);
    this.validateDateKey(query.from);
    this.validateDateKey(query.to);
    const yearFrom = query.yearFrom ?? query.from;
    this.validateDateKey(yearFrom);
    if (query.from > query.to || yearFrom > query.from) {
      throw new BadRequestException('The attendance date range is invalid');
    }
    const yearDays = (Date.parse(`${query.to}T00:00:00Z`) - Date.parse(`${yearFrom}T00:00:00Z`)) / 86_400_000 + 1;
    if (yearDays > 400) throw new BadRequestException('Attendance analytics can only load one academic calendar year');

    const [students, records] = await Promise.all([
      this.studentModel.find({ currentClassId: schoolClass._id, status: StudentStatus.ACTIVE })
        .select('admissionNumber firstName middleName lastName nameNepali rollNumber')
        .sort({ rollNumber: 1, firstName: 1, lastName: 1 }).lean(),
      this.attendanceModel.find({ classId: schoolClass._id, dateKey: { $gte: yearFrom, $lte: query.to } })
        .select('dateKey entries').sort({ dateKey: 1 }).lean(),
    ]);

    const monthDates = records.filter((record) => record.dateKey >= query.from && record.dateKey <= query.to);
    const attendanceByStudent = new Map<string, Map<string, AttendanceStatus>>();
    for (const record of records) {
      for (const entry of record.entries) {
        const studentId = entry.studentId.toString();
        const byDate = attendanceByStudent.get(studentId) ?? new Map<string, AttendanceStatus>();
        byDate.set(record.dateKey, entry.status);
        attendanceByStudent.set(studentId, byDate);
      }
    }

    const summarize = (entries: Array<{ status: AttendanceStatus }>) => ({
      total: entries.length,
      present: entries.filter((entry) => entry.status === AttendanceStatus.PRESENT || entry.status === AttendanceStatus.LATE).length,
      absent: entries.filter((entry) => entry.status === AttendanceStatus.ABSENT).length,
    });
    return {
      days: monthDates.map((record) => ({ dateKey: record.dateKey, ...summarize(record.entries) })),
      students: students.map((student) => {
        const byDate = attendanceByStudent.get(student._id.toString()) ?? new Map<string, AttendanceStatus>();
        const monthEntries = [...byDate].filter(([date]) => date >= query.from && date <= query.to).map(([, status]) => ({ status }));
        const yearEntries = [...byDate].filter(([date]) => date >= yearFrom && date <= query.to).map(([, status]) => ({ status }));
        const monthStats = summarize(monthEntries);
        const yearStats = summarize(yearEntries);
        return {
          studentId: student._id,
          admissionNumber: student.admissionNumber,
          firstName: student.firstName,
          middleName: student.middleName,
          lastName: student.lastName,
          nameNepali: student.nameNepali,
          rollNumber: student.rollNumber,
          statuses: Object.fromEntries([...byDate].filter(([date]) => date >= query.from && date <= query.to)),
          monthPresent: monthStats.present,
          monthAbsent: monthStats.absent,
          monthAverage: monthStats.present + monthStats.absent ? Number((monthStats.present / (monthStats.present + monthStats.absent) * 100).toFixed(2)) : 0,
          yearPresent: yearStats.present,
          yearAbsent: yearStats.absent,
          yearAverage: yearStats.present + yearStats.absent ? Number((yearStats.present / (yearStats.present + yearStats.absent) * 100).toFixed(2)) : 0,
        };
      }),
    };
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
        .select('admissionNumber firstName middleName lastName nameNepali rollNumber')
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
          nameNepali: student.nameNepali,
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
    if (!TEACHING_STAFF_ROLES.includes(role as (typeof TEACHING_STAFF_ROLES)[number])) {
      throw new ForbiddenException(
        'Only the designated class teacher can modify attendance',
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

    const attendanceRecord = await this.attendanceModel.findOneAndUpdate(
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

    const actorUserId = this.objectId(userId, 'user');
    for (const status of [AttendanceStatus.ABSENT, AttendanceStatus.LATE]) {
      const affectedStudentIds = dto.entries
        .filter((entry) => entry.status === status)
        .map((entry) => new Types.ObjectId(entry.studentId));
      if (affectedStudentIds.length) {
        await this.notificationsService.notifyStudents(affectedStudentIds, {
          category: NotificationCategory.ATTENDANCE,
          title: status === AttendanceStatus.ABSENT ? 'Absence recorded' : 'Late arrival recorded',
          message: `Attendance was marked ${status} for ${dto.date}.`,
          entityType: 'daily_attendance',
          entityId: attendanceRecord?._id ?? schoolClass._id,
          actorUserId,
          parentPermission: 'canViewAttendance',
          metadata: { date: dto.date, status, classId: schoolClass._id.toString() },
        });
      }
    }

    return this.findDailyAttendance(classId, dto.date, userId, role);
  }

  async getMonthlyAbsenceRanking(classId: string, query: MonthlyAttendanceQueryDto, userId: string, role: UserRole) {
    const schoolClass = await this.findClassForAccess(classId, userId, role);
    this.validateDateKey(query.from);
    this.validateDateKey(query.to);
    if (query.from > query.to) throw new BadRequestException('The attendance date range is invalid');
    const records = await this.attendanceModel.find({ classId: schoolClass._id, dateKey: { $gte: query.from, $lte: query.to } }).select('entries').lean();
    const absenceCounts = new Map<string, number>();
    for (const record of records) {
      for (const entry of record.entries) {
        if (entry.status === AttendanceStatus.ABSENT) {
          const key = entry.studentId.toString();
          absenceCounts.set(key, (absenceCounts.get(key) ?? 0) + 1);
        }
      }
    }
    const sorted = [...absenceCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
    if (!sorted.length) return [];
    const students = await this.studentModel.find({ _id: { $in: sorted.map(([id]) => new Types.ObjectId(id)) } })
      .select('admissionNumber firstName middleName lastName nameNepali rollNumber').lean();
    const studentById = new Map(students.map((student) => [student._id.toString(), student]));
    return sorted.flatMap(([id, absentDays], index) => {
      const student = studentById.get(id);
      return student ? [{ rank: index + 1, studentId: student._id, admissionNumber: student.admissionNumber,
        firstName: student.firstName, middleName: student.middleName, lastName: student.lastName,
        nameNepali: student.nameNepali, rollNumber: student.rollNumber, absentDays }] : [];
    });
  }

  async getClassDailyLearningOverview(classId: string, dateKey: string, page: number, limit: number, userId: string, role: UserRole) {
    const schoolClass = await this.findClassForAccess(classId, userId, role);
    this.validateDateKey(dateKey);
    const studentFilter = { currentClassId: schoolClass._id, status: StudentStatus.ACTIVE };
    const [students, totalStudents] = await Promise.all([
      this.studentModel.find(studentFilter).select('_id admissionNumber firstName middleName lastName nameNepali rollNumber')
        .sort({ rollNumber: 1, lastName: 1, firstName: 1 }).skip((page - 1) * limit).limit(limit).lean(),
      this.studentModel.countDocuments(studentFilter),
    ]);
    const records = await Promise.all(students.map((student) =>
      this.getDailyLearningRecord(student._id.toString(), classId, dateKey, userId, role),
    ));
    const count = (predicate: (record: (typeof records)[number]) => boolean) => records.filter(predicate).length;
    const work = records.flatMap((record) => [...record.classwork, ...record.homework]);
    const evaluated = work.filter((item) => item.status === 'evaluated' && item.evaluation);
    const totalMarks = evaluated.reduce((sum, item) => sum + (item.evaluation?.totalMarks ?? 0), 0);
    const marksAwarded = evaluated.reduce((sum, item) => sum + (item.evaluation?.marksAwarded ?? 0), 0);
    return {
      date: dateKey,
      class: { _id: schoolClass._id, className: schoolClass.className, section: schoolClass.section },
      pagination: { page, limit, total: totalStudents, pages: Math.ceil(totalStudents / limit) },
      summary: {
        students: totalStudents,
        present: count((record) => record.attendance?.status === AttendanceStatus.PRESENT || record.attendance?.status === AttendanceStatus.LATE),
        absent: count((record) => record.attendance?.status === AttendanceStatus.ABSENT),
        withoutAttendanceRecord: count((record) => !record.attendance),
        classwork: records.reduce((sum, record) => sum + record.classwork.length, 0),
        homework: records.reduce((sum, record) => sum + record.homework.length, 0),
        submitted: work.filter((item) => ['evaluated', 'awaiting_evaluation'].includes(item.status)).length,
        awaitingEvaluation: work.filter((item) => item.status === 'awaiting_evaluation').length,
        missingHomework: work.filter((item) => item.status === 'missing').length,
        evaluated: evaluated.length,
        evaluatedMarks: totalMarks,
        marksAwarded,
        evaluatedAccuracy: totalMarks > 0 ? Number((marksAwarded / totalMarks * 100).toFixed(2)) : null,
        studentsNeedingSupport: records.filter((record) => record.weaknesses.some((weakness) => weakness.status === WeaknessStatus.ACTIVE)).length,
      },
      students: records.map((record) => ({
        student: record.student,
        attendance: record.attendance,
        classwork: record.classwork,
        homework: record.homework,
        weaknesses: record.weaknesses,
        learningSkills: record.learningSkills,
        handwriting: record.handwriting,
        summary: record.summary,
      })),
    };
  }

  async getDailyLearningRecord(studentId: string, classId: string, dateKey: string, userId: string, role: UserRole) {
    const schoolClass = await this.findClassForAccess(classId, userId, role);
    this.validateDateKey(dateKey);
    const studentObjectId = this.objectId(studentId, 'student');
    const student = await this.studentModel.findOne({ _id: studentObjectId, currentClassId: schoolClass._id, status: StudentStatus.ACTIVE })
      .select('admissionNumber firstName middleName lastName nameNepali rollNumber currentClassId').lean();
    if (!student) throw new NotFoundException('Active student was not found in this class');
    const start = new Date(dateKey + 'T00:00:00.000Z');
    const end = new Date(start.getTime() + 86400000);
    const dateRange = { $gte: start, $lt: end };
    const [assignments, basicSkills, handwriting, weaknesses, attendance, note, disciplineObservations] = await Promise.all([
      this.assignmentModel.find({ classId: schoolClass._id, studentIds: studentObjectId, status: { $in: [AssignmentStatus.PUBLISHED, AssignmentStatus.CLOSED] },
        $or: [ { kind: AssignmentKind.CLASSWORK, sessionDate: dateRange }, { kind: AssignmentKind.HOMEWORK, assignedAt: dateRange }, { kind: AssignmentKind.HOMEWORK, dueAt: dateRange } ] })
        .select('kind title subjectId topicId periodId sessionType dayOfWeek assignedAt sessionDate dueAt status totalMarks')
        .populate('periodId', 'periodNumber startTime endTime sessionType')
        .sort({ assignedAt: 1 }).lean(),
      this.basicSkillModel.find({ studentId: studentObjectId, classId: schoolClass._id, observedAt: dateRange })
        .select('subjectId skillKey skillName level observedAt evidence nextStep assessedBy').sort({ observedAt: 1 }).lean(),
      this.handwritingModel.find({ studentId: studentObjectId, classId: schoolClass._id, assessedAt: dateRange })
        .select('criteria overallLevel assessedAt remarks improvementGoal assessedBy').sort({ assessedAt: 1 }).lean(),
      this.weaknessModel.find({ studentId: studentObjectId, classId: schoolClass._id, $or: [{ lastObservedAt: dateRange }, { status: WeaknessStatus.ACTIVE }] })
        .select('subjectId topicId tag displayTag occurrenceCount status firstObservedAt lastObservedAt').sort({ lastObservedAt: 1 }).lean(),
      this.attendanceModel.findOne({ classId: schoolClass._id, dateKey }).select('entries updatedAt').lean(),
      this.dailyNoteModel.findOne({ studentId: studentObjectId, classId: schoolClass._id, dateKey }).lean(),
      this.disciplineModel.find({ studentId: studentObjectId, classId: schoolClass._id, observedAt: dateRange })
        .select('category observation positive observedAt recordedBy followUpStatus followUpNote reviewedBy reviewedAt').sort({ observedAt: 1 }).lean(),
    ]);
    const assignmentIds = assignments.map((item) => item._id);
    let responses: any[] = [];
    let evaluations: any[] = [];
    if (assignmentIds.length) {
      [responses, evaluations] = await Promise.all([
      this.responseModel.find({ studentId: studentObjectId, assignmentId: { $in: assignmentIds } }).select('assignmentId attemptCount status attempts lastSubmittedAt').lean(),
      this.evaluationModel.find({ studentId: studentObjectId, assignmentId: { $in: assignmentIds } })
        .select('assignmentId submissionAttempt revision totalMarks marksAwarded percentage evaluatedAt overallFeedback nextSteps').sort({ evaluatedAt: -1, revision: -1 }).lean(),
      ]) as [any[], any[]];
    }
    const responseByAssignment = new Map<string, any>();
    for (const response of responses) {
      responseByAssignment.set(response.assignmentId.toString(), response);
    }
    const evaluationByAssignment = new Map<string, any>();
    for (const evaluation of evaluations) {
      const key = evaluation.assignmentId.toString();
      if (!evaluationByAssignment.has(key)) evaluationByAssignment.set(key, evaluation);
    }
    const classwork: any[] = [];
    const homework: any[] = [];
    for (const assignment of assignments) {
      const response = responseByAssignment.get(assignment._id.toString());
      const evaluation = evaluationByAssignment.get(assignment._id.toString());
      const currentAttempt = response?.attempts?.find((attempt: { attemptNumber: number; submittedAt?: Date; isLate?: boolean }) => attempt.attemptNumber === response.attemptCount);
      const evaluationIsCurrent = Boolean(response && evaluation && evaluation.submissionAttempt === response.attemptCount);
      const duePassed = Boolean(assignment.dueAt && assignment.dueAt.getTime() < end.getTime());
      const workStatus = !response || response.attemptCount === 0
        ? (assignment.kind === AssignmentKind.HOMEWORK && duePassed ? 'missing' : 'not_started')
        : evaluationIsCurrent ? 'evaluated'
        : response.status === ResponseStatus.SUBMITTED || currentAttempt?.submittedAt ? 'awaiting_evaluation' : 'in_progress';
      const item = { assignmentId: assignment._id, title: assignment.title, subjectId: assignment.subjectId, topicId: assignment.topicId,
        assignedAt: assignment.assignedAt, sessionDate: assignment.sessionDate, dueAt: assignment.dueAt, periodId: assignment.periodId,
        sessionType: assignment.sessionType, dayOfWeek: assignment.dayOfWeek, totalMarks: assignment.totalMarks,
        status: workStatus, isLate: Boolean(currentAttempt?.isLate), attemptCount: response?.attemptCount ?? 0, submittedAt: currentAttempt?.submittedAt,
        evaluation: evaluationIsCurrent ? { totalMarks: evaluation.totalMarks, marksAwarded: evaluation.marksAwarded, percentage: evaluation.percentage,
          evaluatedAt: evaluation.evaluatedAt, overallFeedback: evaluation.overallFeedback, nextSteps: evaluation.nextSteps } : undefined };
      if (assignment.kind === AssignmentKind.CLASSWORK) classwork.push(item); else homework.push(item);
    }
    const attendanceEntry = attendance?.entries?.find((entry) => entry.studentId.toString() === studentObjectId.toString());
    const allWork = [...classwork, ...homework];
    const evaluatedItems = allWork.filter((item) => item.status === 'evaluated' && item.evaluation);
    const evaluatedMarks = evaluatedItems.reduce((sum, item) => sum + (item.evaluation?.totalMarks ?? 0), 0);
    const awardedMarks = evaluatedItems.reduce((sum, item) => sum + (item.evaluation?.marksAwarded ?? 0), 0);
    return { date: dateKey, student, class: { _id: schoolClass._id, className: schoolClass.className, section: schoolClass.section },
      attendance: attendanceEntry ? { status: attendanceEntry.status, remarks: attendanceEntry.remarks } : null, classwork, homework,
      learningSkills: basicSkills, handwriting, weaknesses, disciplineObservations, teacherRemarks: note?.teacherRemarks,
      summary: { assignments: assignments.length, submitted: allWork.filter((item) => ['evaluated', 'awaiting_evaluation'].includes(item.status)).length,
        evaluated: evaluatedItems.length, awaitingEvaluation: allWork.filter((item) => item.status === 'awaiting_evaluation').length,
        missingHomework: homework.filter((item) => item.status === 'missing').length, lateSubmissions: allWork.filter((item) => item.isLate).length,
        evaluatedMarks, marksAwarded: awardedMarks, evaluatedAccuracy: evaluatedMarks > 0 ? Number((awardedMarks / evaluatedMarks * 100).toFixed(2)) : null } };
  }

  async saveDailyStudentNote(classId: string, dto: SaveDailyStudentNoteDto, userId: string, role: UserRole) {
    const schoolClass = await this.findClassForAccess(classId, userId, role);
    this.validateDateKey(dto.date);
    const studentId = this.objectId(dto.studentId, 'student');
    const student = await this.studentModel.findOne({ _id: studentId, currentClassId: schoolClass._id, status: StudentStatus.ACTIVE }).select('_id').lean();
    if (!student) throw new NotFoundException('Active student was not found in this class');
    const actorId = this.objectId(userId, 'user');
    const setFields: Record<string, unknown> = { updatedBy: actorId };
    if (dto.teacherRemarks !== undefined) {
      setFields.teacherRemarks = dto.teacherRemarks.trim() || undefined;
    }
    await this.dailyNoteModel.findOneAndUpdate(
      { studentId, classId: schoolClass._id, dateKey: dto.date },
      { $set: setFields },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
    );
    return this.getDailyLearningRecord(dto.studentId, classId, dto.date, userId, role);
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
    if (role === UserRole.LEVEL_COORDINATOR) {
      const user = await this.userModel.findById(this.objectId(userId, 'user')).select('attendanceLevel').lean();
      if (!user?.attendanceLevel || !this.classMatchesLevel(schoolClass.className, user.attendanceLevel)) {
        throw new ForbiddenException('You can only view attendance within your assigned grade level');
      }
    } else if (TEACHING_STAFF_ROLES.includes(role as (typeof TEACHING_STAFF_ROLES)[number])) {
      const classTeacherId = schoolClass.classTeacherId?.toString();
      if (classTeacherId !== userId) {
        throw new ForbiddenException('Only the designated class teacher can view or modify this class attendance');
      }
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

  private classMatchesLevel(className: string, level: AttendanceLevel) {
    const normalized = className.trim().toLowerCase();
    const grade = normalized === 'nursery' ? 0
      : normalized === 'lkg' ? 1
      : normalized === 'ukg' ? 2
      : Number(normalized.match(/\d+/)?.[0]);
    if (!Number.isFinite(grade)) return false;
    if (level === AttendanceLevel.NURSERY_TO_3) return grade <= 3;
    if (level === AttendanceLevel.GRADES_4_TO_7) return grade >= 4 && grade <= 7;
    return grade >= 8 && grade <= 10;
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
