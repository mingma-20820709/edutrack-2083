import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Student, StudentStatus } from '../students/schemas/student.schema.js';
import { SchoolClass } from '../classes/schemas/class.schema.js';
import { User, AttendanceLevel } from '../users/schemas/user.schema.js';
import { Teacher } from '../teachers/schemas/teacher.schema.js';
import { TeacherAssignment } from '../teacher-assignments/schemas/teacher-assignment.schema.js';
import { ParentStudent } from '../parent-students/schemas/parent-student.schema.js';
import { Assignment, AssignmentKind, AssignmentStatus } from '../assignments/schemas/assignment.schema.js';
import { StudentResponse } from '../responses/schemas/response.schema.js';
import { Evaluation } from '../evaluations/schemas/evaluation.schema.js';
import { DailyAttendance, AttendanceStatus } from '../daily-records/schemas/daily-attendance.schema.js';
import { BasicSkillRecord } from '../basic-skills/schemas/basic-skill-record.schema.js';
import { HandwritingAssessment } from '../handwriting/schemas/handwriting-assessment.schema.js';
import { StudentWeakness, WeaknessStatus } from '../weaknesses/schemas/student-weakness.schema.js';
import { DisciplineObservation } from '../discipline/schemas/discipline-observation.schema.js';
import { ClassAnalyticsPeriod, ClassAnalyticsQueryDto, ClassProgressReportQueryDto, StudentProgressReportQueryDto } from './dto/student-progress-report.dto.js';
import { ACADEMIC_STAFF_ROLES, TEACHING_STAFF_ROLES, UserRole } from '../users/schemas/user.schema.js';

const academicRoles = new Set<UserRole>([...ACADEMIC_STAFF_ROLES, UserRole.MANAGER]);

@Injectable()
export class ReportsService {
  constructor(
    @InjectModel(Student.name) private readonly studentModel: Model<Student>,
    @InjectModel(SchoolClass.name) private readonly classModel: Model<SchoolClass>,
    @InjectModel(User.name) private readonly userModel: Model<User>,
    @InjectModel(Teacher.name) private readonly teacherModel: Model<Teacher>,
    @InjectModel(TeacherAssignment.name) private readonly teacherAssignmentModel: Model<TeacherAssignment>,
    @InjectModel(ParentStudent.name) private readonly parentStudentModel: Model<ParentStudent>,
    @InjectModel(Assignment.name) private readonly assignmentModel: Model<Assignment>,
    @InjectModel(StudentResponse.name) private readonly responseModel: Model<StudentResponse>,
    @InjectModel(Evaluation.name) private readonly evaluationModel: Model<Evaluation>,
    @InjectModel(DailyAttendance.name) private readonly attendanceModel: Model<DailyAttendance>,
    @InjectModel(BasicSkillRecord.name) private readonly basicSkillModel: Model<BasicSkillRecord>,
    @InjectModel(HandwritingAssessment.name) private readonly handwritingModel: Model<HandwritingAssessment>,
    @InjectModel(StudentWeakness.name) private readonly weaknessModel: Model<StudentWeakness>,
    @InjectModel(DisciplineObservation.name) private readonly disciplineModel: Model<DisciplineObservation>,
  ) {}

  async getClassProgress(classId: string, query: ClassProgressReportQueryDto, userId: string, role: UserRole) {
    const classObjectId = this.objectId(classId, 'class');
    this.validateDate(query.from);
    this.validateDate(query.to);
    if (query.from > query.to) throw new BadRequestException('The report start date must be on or before the end date');
    const dayCount = (Date.parse(query.to + 'T00:00:00Z') - Date.parse(query.from + 'T00:00:00Z')) / 86_400_000 + 1;
    if (dayCount > 400) throw new BadRequestException('A progress report can cover at most 400 days');

    const schoolClass = await this.classModel.findById(classObjectId)
      .select('className section academicYear')
      .lean();
    if (!schoolClass) throw new NotFoundException('Class not found');

    let allowedSubjectIds: Types.ObjectId[] | undefined;
    if (academicRoles.has(role) || role === UserRole.MANAGER) {
      // Academic staff can review the full class.
    } else if (role === UserRole.LEVEL_COORDINATOR) {
      const user = await this.userModel.findById(this.objectId(userId, 'user')).select('attendanceLevel').lean();
      if (!user?.attendanceLevel || !this.classMatchesLevel(schoolClass.className, user.attendanceLevel)) {
        throw new ForbiddenException('You can only view reports within your assigned grade level');
      }
    } else if (TEACHING_STAFF_ROLES.includes(role as (typeof TEACHING_STAFF_ROLES)[number])) {
      const teacher = await this.teacherModel.findOne({ userId: this.objectId(userId, 'user'), isActive: true }).select('_id').lean();
      if (!teacher) throw new ForbiddenException('Active teacher profile is required');
      const assignments = await this.teacherAssignmentModel.find({ teacherId: teacher._id, classId: classObjectId, isActive: true }).select('subjectId').lean();
      if (!assignments.length) throw new ForbiddenException('You are not assigned to this class');
      allowedSubjectIds = assignments.map((item) => item.subjectId);
    } else {
      throw new ForbiddenException('You cannot view class progress reports');
    }

    const subjectId = query.subjectId ? this.objectId(query.subjectId, 'subject') : undefined;
    if (subjectId && allowedSubjectIds && !allowedSubjectIds.some((id) => id.equals(subjectId))) {
      throw new ForbiddenException('You are not assigned to the selected subject for this class');
    }
    const effectiveSubjectIds = subjectId ? [subjectId] : allowedSubjectIds;
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const studentFilter: Record<string, unknown> = {
      currentClassId: classObjectId,
      status: { $nin: [StudentStatus.INACTIVE, StudentStatus.TRANSFERRED, StudentStatus.GRADUATED] },
    };
    const [students, totalStudents] = await Promise.all([
      this.studentModel.find(studentFilter as never)
        .select('_id admissionNumber firstName middleName lastName rollNumber status')
        .sort({ rollNumber: 1, lastName: 1, firstName: 1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      this.studentModel.countDocuments(studentFilter as never),
    ]);

    const reports = await Promise.all(students.map((student) =>
      this.getStudentProgress(student._id.toString(), {
        from: query.from,
        to: query.to,
        ...(subjectId ? { subjectId: subjectId.toString() } : {}),
      }, userId, role),
    ));
    const sumMetric = (key: 'assigned' | 'submitted' | 'evaluated' | 'awaitingEvaluation' | 'missing' | 'pending' | 'late' | 'marksAwarded' | 'availableMarks') =>
      reports.reduce((sum, report) => sum + report.summary.overall[key], 0);
    const assigned = sumMetric('assigned');
    const submitted = sumMetric('submitted');
    const evaluated = sumMetric('evaluated');
    const marksAwarded = sumMetric('marksAwarded');
    const availableMarks = sumMetric('availableMarks');
    const aggregateKind = (kind: 'classwork' | 'homework') => {
      const sum = (key: 'assigned' | 'submitted' | 'evaluated' | 'awaitingEvaluation' | 'missing' | 'pending' | 'late' | 'marksAwarded' | 'availableMarks') =>
        reports.reduce((total, report) => total + report.summary[kind][key], 0);
      const kindMarks = sum('marksAwarded');
      const kindAvailable = sum('availableMarks');
      return {
        assigned: sum('assigned'),
        submitted: sum('submitted'),
        evaluated: sum('evaluated'),
        awaitingEvaluation: sum('awaitingEvaluation'),
        missing: sum('missing'),
        pending: sum('pending'),
        late: sum('late'),
        marksAwarded: kindMarks,
        availableMarks: kindAvailable,
        averagePercentage: kindAvailable > 0 ? Number((kindMarks / kindAvailable * 100).toFixed(2)) : null,
      };
    };
    const aggregate = {
      classwork: aggregateKind('classwork'),
      homework: aggregateKind('homework'),
      assigned,
      submitted,
      evaluated,
      awaitingEvaluation: sumMetric('awaitingEvaluation'),
      missing: sumMetric('missing'),
      pending: sumMetric('pending'),
      late: sumMetric('late'),
      marksAwarded,
      availableMarks,
      averagePercentage: availableMarks > 0 ? Number((marksAwarded / availableMarks * 100).toFixed(2)) : null,
      studentCount: totalStudents,
      studentsWithEvaluatedWork: reports.filter((report) => report.summary.overall.evaluated > 0).length,
      classworkObservations: {
        recorded: reports.reduce((sum, report) => sum + report.summary.classworkObservations.recorded, 0),
        completed: reports.reduce((sum, report) => sum + report.summary.classworkObservations.completed, 0),
        partial: reports.reduce((sum, report) => sum + report.summary.classworkObservations.partial, 0),
        notCompleted: reports.reduce((sum, report) => sum + report.summary.classworkObservations.notCompleted, 0),
        late: reports.reduce((sum, report) => sum + report.summary.classworkObservations.late, 0),
        missingBook: reports.reduce((sum, report) => sum + report.summary.classworkObservations.missingBook, 0),
        handwritingNeedsImprovement: reports.reduce((sum, report) => sum + report.summary.classworkObservations.handwritingNeedsImprovement, 0),
        completionRate: reports.reduce((sum, report) => sum + report.summary.classworkObservations.recorded, 0)
          ? Number((reports.reduce((sum, report) => sum + report.summary.classworkObservations.completed, 0)
            / reports.reduce((sum, report) => sum + report.summary.classworkObservations.recorded, 0) * 100).toFixed(2))
          : null,
      },
    };

    return {
      class: { id: schoolClass._id, className: schoolClass.className, section: schoolClass.section, academicYear: schoolClass.academicYear },
      period: { from: query.from, to: query.to, days: dayCount },
      pagination: { page, limit, total: totalStudents, pages: Math.ceil(totalStudents / limit) },
      scope: { subjectIds: effectiveSubjectIds ?? null },
      summary: aggregate,
      students: reports.map((report) => ({
        student: report.student,
        summary: report.summary,
      })),
    };
  }


  async getClassAnalytics(classId: string, query: ClassAnalyticsQueryDto, userId: string, role: UserRole) {
    const classObjectId = this.objectId(classId, 'class');
    this.validateDate(query.date);
    const anchorDate = new Date(query.date + 'T00:00:00.000Z');
    let fromDate: Date;
    let toDate: Date;
    if (query.period === ClassAnalyticsPeriod.MONTH) {
      fromDate = new Date(Date.UTC(anchorDate.getUTCFullYear(), anchorDate.getUTCMonth(), 1));
      toDate = new Date(Date.UTC(anchorDate.getUTCFullYear(), anchorDate.getUTCMonth() + 1, 0, 23, 59, 59, 999));
    } else {
      const day = anchorDate.getUTCDay();
      const mondayOffset = day === 0 ? -6 : 1 - day;
      fromDate = new Date(anchorDate);
      fromDate.setUTCDate(anchorDate.getUTCDate() + mondayOffset);
      toDate = new Date(fromDate);
      toDate.setUTCDate(fromDate.getUTCDate() + 6);
      toDate.setUTCHours(23, 59, 59, 999);
    }
    const duration = toDate.getTime() - fromDate.getTime() + 1;
    const previousFrom = new Date(fromDate.getTime() - duration);
    const previousTo = new Date(fromDate.getTime() - 1);
    const dateKey = (date: Date) => date.toISOString().slice(0, 10);

    const schoolClass = await this.classModel.findById(classObjectId).select('className section academicYear').lean();
    if (!schoolClass) throw new NotFoundException('Class not found');

    let allowedSubjectIds: Types.ObjectId[] | undefined;
    let canViewAttendance = false;
    if (academicRoles.has(role) || role === UserRole.MANAGER) {
      canViewAttendance = true;
    } else if (role === UserRole.LEVEL_COORDINATOR) {
      const user = await this.userModel.findById(this.objectId(userId, 'user')).select('attendanceLevel').lean();
      if (!user?.attendanceLevel || !this.classMatchesLevel(schoolClass.className, user.attendanceLevel)) {
        throw new ForbiddenException('You can only view analytics within your assigned grade level');
      }
      canViewAttendance = true;
    } else if (TEACHING_STAFF_ROLES.includes(role as (typeof TEACHING_STAFF_ROLES)[number])) {
      const teacher = await this.teacherModel.findOne({ userId: this.objectId(userId, 'user'), isActive: true }).select('_id').lean();
      if (!teacher) throw new ForbiddenException('Active teacher profile is required');
      const assignments = await this.teacherAssignmentModel.find({ teacherId: teacher._id, classId: classObjectId, isActive: true }).select('subjectId').lean();
      if (!assignments.length) throw new ForbiddenException('You are not assigned to this class');
      allowedSubjectIds = assignments.map((item) => item.subjectId);
    } else {
      throw new ForbiddenException('You cannot view class analytics');
    }

    const requestedSubjectId = query.subjectId ? this.objectId(query.subjectId, 'subject') : undefined;
    if (requestedSubjectId && allowedSubjectIds && !allowedSubjectIds.some((id) => id.equals(requestedSubjectId))) {
      throw new ForbiddenException('You are not assigned to the selected subject for this class');
    }
    const subjectFilter = requestedSubjectId ?? (allowedSubjectIds?.length ? { $in: allowedSubjectIds } : undefined);
    const students = await this.studentModel.find({
      currentClassId: classObjectId,
      status: { $nin: [StudentStatus.INACTIVE, StudentStatus.TRANSFERRED, StudentStatus.GRADUATED] },
    } as never).select('_id firstName middleName lastName rollNumber').sort({ rollNumber: 1 }).lean();
    const studentIds = students.map((student) => student._id);
    const overallFrom = previousFrom;
    const overallTo = toDate;
    const range = { $gte: overallFrom, $lte: overallTo };
    const assignmentFilter: Record<string, unknown> = {
      classId: classObjectId,
      studentIds: { $in: studentIds },
      status: { $in: [AssignmentStatus.PUBLISHED, AssignmentStatus.CLOSED] },
      $or: [{ assignedAt: range }, { sessionDate: range }, { dueAt: range }],
    };
    if (subjectFilter) assignmentFilter.subjectId = subjectFilter;

    const [assignments, attendanceRecords, weaknesses] = await Promise.all([
      this.assignmentModel.find(assignmentFilter as never)
        .select('kind title subjectId topicId supportWeaknessId studentIds assignedAt sessionDate dueAt totalMarks studentRecords')
        .populate('subjectId', 'name code')
        .populate('topicId', 'name title')
        .lean(),
      canViewAttendance
        ? this.attendanceModel.find({ classId: classObjectId, dateKey: { $gte: dateKey(previousFrom), $lte: dateKey(toDate) } }).select('dateKey entries').sort({ dateKey: 1 }).lean()
        : Promise.resolve([]),
      this.weaknessModel.find({
        classId: classObjectId,
        ...(subjectFilter ? { subjectId: subjectFilter } : {}),
        lastObservedAt: range,
      } as never).populate('subjectId', 'name code').populate('topicId', 'name title').lean(),
    ]);
    const assignmentIds = assignments.map((assignment) => assignment._id);
    const responses = assignmentIds.length
      ? await this.responseModel.find({ assignmentId: { $in: assignmentIds }, studentId: { $in: studentIds } })
        .select('assignmentId studentId attemptCount attempts').lean()
      : [];
    const responseByKey = new Map(responses.map((response) => [response.assignmentId.toString() + ':' + response.studentId.toString(), response]));
    const responseIds = responses.map((response) => response._id);
    const evaluations = responseIds.length
      ? await this.evaluationModel.find({ responseId: { $in: responseIds } })
        .select('responseId submissionAttempt revision percentage marksAwarded totalMarks evaluatedAt')
        .sort({ evaluatedAt: -1, revision: -1 }).lean()
      : [];
    const evaluationByResponse = new Map<string, (typeof evaluations)[number]>();
    for (const evaluation of evaluations) {
      const response = responses.find((item) => item._id.toString() === evaluation.responseId.toString());
      if (response && evaluation.submissionAttempt === response.attemptCount && !evaluationByResponse.has(evaluation.responseId.toString())) {
        evaluationByResponse.set(evaluation.responseId.toString(), evaluation);
      }
    }

    type PeriodMetrics = {
      assigned: number; submitted: number; evaluated: number; awaitingEvaluation: number;
      missing: number; late: number; marksAwarded: number; availableMarks: number;
      attendancePresent: number; attendanceAbsent: number; attendanceLate: number; attendanceLeave: number;
      evaluatedPercentages: number[];
      interventions: { assigned: number; evaluated: number; awaitingEvaluation: number; students: Set<string>; weaknesses: Set<string>; percentages: number[] };
      classworkObservations: { recorded: number; completed: number; partial: number; notCompleted: number; late: number; participated: number; didNotWork: number; missingBook: number; handwritingNeedsImprovement: number };
      byStudent: Map<string, number[]>;
      bySubject: Map<string, { subject: unknown; assigned: number; evaluated: number; marks: number; available: number; percentages: number[] }>;
      byTopic: Map<string, { topic: unknown; assigned: number; evaluated: number; marks: number; available: number; percentages: number[] }>;
      daily: Map<string, { assigned: number; submitted: number; evaluated: number; marks: number; available: number; attendancePresent: number; attendanceAbsent: number; classworkObservations: number; completedClasswork: number; missingBooks: number }>;
    };
    const createMetrics = (): PeriodMetrics => ({
      assigned: 0, submitted: 0, evaluated: 0, awaitingEvaluation: 0, missing: 0, late: 0,
      marksAwarded: 0, availableMarks: 0, attendancePresent: 0, attendanceAbsent: 0,
      attendanceLate: 0, attendanceLeave: 0, evaluatedPercentages: [],
      interventions: { assigned: 0, evaluated: 0, awaitingEvaluation: 0, students: new Set<string>(), weaknesses: new Set<string>(), percentages: [] },
      classworkObservations: { recorded: 0, completed: 0, partial: 0, notCompleted: 0, late: 0, participated: 0, didNotWork: 0, missingBook: 0, handwritingNeedsImprovement: 0 },
      byStudent: new Map(), bySubject: new Map(), byTopic: new Map(), daily: new Map(),
    });
    const current = createMetrics();
    const previous = createMetrics();
    const isInRange = (value?: Date) => Boolean(value && value >= fromDate && value <= toDate);
    const inPreviousRange = (value?: Date) => Boolean(value && value >= previousFrom && value <= previousTo);
    const addWork = (metrics: PeriodMetrics, assignment: (typeof assignments)[number], studentId: string, periodEnd: Date) => {
      metrics.assigned += 1;
      const response = responseByKey.get(assignment._id.toString() + ':' + studentId);
      const attempt = response?.attempts?.find((item: { attemptNumber: number; submittedAt?: Date; isLate?: boolean }) => item.attemptNumber === response.attemptCount);
      const submitted = Boolean(attempt?.submittedAt);
      const evaluation = response ? evaluationByResponse.get(response._id.toString()) : undefined;
      const due = assignment.kind === AssignmentKind.HOMEWORK ? assignment.dueAt : assignment.sessionDate ?? assignment.assignedAt;
      const missing = !submitted && Boolean(due && due <= periodEnd);
      if (submitted) metrics.submitted += 1;
      if (missing) metrics.missing += 1;
      if (attempt?.isLate) metrics.late += 1;
      if (submitted && !evaluation) metrics.awaitingEvaluation += 1;
      if (evaluation) {
        metrics.evaluated += 1;
        metrics.marksAwarded += evaluation.marksAwarded;
        metrics.availableMarks += evaluation.totalMarks;
        metrics.evaluatedPercentages.push(evaluation.percentage);
        const studentScores = metrics.byStudent.get(studentId) ?? [];
        studentScores.push(evaluation.percentage);
        metrics.byStudent.set(studentId, studentScores);
      }
      const subject = assignment.subjectId as unknown as { _id?: Types.ObjectId; name?: string; code?: string };
      const topic = assignment.topicId as unknown as { _id?: Types.ObjectId; name?: string; title?: string } | undefined;
      const subjectKey = subject?._id?.toString() ?? String(assignment.subjectId);
      const subjectMetric = metrics.bySubject.get(subjectKey) ?? { subject, assigned: 0, evaluated: 0, marks: 0, available: 0, percentages: [] };
      subjectMetric.assigned += 1;
      if (evaluation) { subjectMetric.evaluated += 1; subjectMetric.marks += evaluation.marksAwarded; subjectMetric.available += evaluation.totalMarks; subjectMetric.percentages.push(evaluation.percentage); }
      metrics.bySubject.set(subjectKey, subjectMetric);
      if (topic) {
        const topicKey = topic._id?.toString() ?? String(assignment.topicId);
        const topicMetric = metrics.byTopic.get(topicKey) ?? { topic, assigned: 0, evaluated: 0, marks: 0, available: 0, percentages: [] };
        topicMetric.assigned += 1;
        if (evaluation) { topicMetric.evaluated += 1; topicMetric.marks += evaluation.marksAwarded; topicMetric.available += evaluation.totalMarks; topicMetric.percentages.push(evaluation.percentage); }
        metrics.byTopic.set(topicKey, topicMetric);
      }
      const eventDate = assignment.kind === AssignmentKind.HOMEWORK ? assignment.dueAt ?? assignment.assignedAt : assignment.sessionDate ?? assignment.assignedAt;
      const key = dateKey(eventDate);
      const daily = metrics.daily.get(key) ?? { assigned: 0, submitted: 0, evaluated: 0, marks: 0, available: 0, attendancePresent: 0, attendanceAbsent: 0, classworkObservations: 0, completedClasswork: 0, missingBooks: 0 };
      daily.assigned += 1;
      if (assignment.kind === AssignmentKind.CLASSWORK) {
        const observation = assignment.studentRecords?.find((record: { studentId: Types.ObjectId }) => record.studentId.toString() === studentId);
        if (observation) {
          metrics.classworkObservations.recorded += 1;
          daily.classworkObservations += 1;
          if (observation.completion === 'completed') { metrics.classworkObservations.completed += 1; daily.completedClasswork += 1; }
          if (observation.completion === 'partial') metrics.classworkObservations.partial += 1;
          if (observation.completion === 'not_completed') metrics.classworkObservations.notCompleted += 1;
          if (observation.timeliness === 'late') metrics.classworkObservations.late += 1;
          if (observation.participation === 'did_work' || observation.participation === 'assisted') metrics.classworkObservations.participated += 1;
          if (observation.participation === 'did_not_work') metrics.classworkObservations.didNotWork += 1;
          if (observation.bookStatus === 'no_book') { metrics.classworkObservations.missingBook += 1; daily.missingBooks += 1; }
          if (observation.handwriting === 'needs_improvement') metrics.classworkObservations.handwritingNeedsImprovement += 1;
        }
      }
      if (submitted) daily.submitted += 1;
      if (evaluation) { daily.evaluated += 1; daily.marks += evaluation.marksAwarded; daily.available += evaluation.totalMarks; }
      metrics.daily.set(key, daily);
    };

    for (const assignment of assignments) {
      for (const assignedStudentId of assignment.studentIds) {
        const studentKey = assignedStudentId.toString();
        if (isInRange(assignment.assignedAt) || isInRange(assignment.sessionDate) || isInRange(assignment.dueAt)) addWork(current, assignment, studentKey, fromDate);
        else if (inPreviousRange(assignment.assignedAt) || inPreviousRange(assignment.sessionDate) || inPreviousRange(assignment.dueAt)) addWork(previous, assignment, studentKey, previousFrom);
      }
    }
    for (const assignment of assignments) {
      if (!assignment.supportWeaknessId) continue;
      const inCurrent = isInRange(assignment.assignedAt) || isInRange(assignment.sessionDate) || isInRange(assignment.dueAt);
      const inPrevious = inPreviousRange(assignment.assignedAt) || inPreviousRange(assignment.sessionDate) || inPreviousRange(assignment.dueAt);
      if (!inCurrent && !inPrevious) continue;
      const metrics = inCurrent ? current : previous;
      for (const assignedStudentId of assignment.studentIds) {
        const studentKey = assignedStudentId.toString();
        const response = responseByKey.get(assignment._id.toString() + ':' + studentKey);
        const attempt = response?.attempts?.find((item: { attemptNumber: number; submittedAt?: Date }) => item.attemptNumber === response.attemptCount);
        const evaluation = response ? evaluationByResponse.get(response._id.toString()) : undefined;
        metrics.interventions.assigned += 1;
        metrics.interventions.students.add(studentKey);
        metrics.interventions.weaknesses.add(assignment.supportWeaknessId.toString());
        if (evaluation) {
          metrics.interventions.evaluated += 1;
          metrics.interventions.percentages.push(evaluation.percentage);
        } else if (attempt?.submittedAt) {
          metrics.interventions.awaitingEvaluation += 1;
        }
      }
    }
    const studentName = new Map(students.map((student) => [student._id.toString(), [student.firstName, student.middleName, student.lastName].filter(Boolean).join(' ')]));
    const studentImprovement = students.map((student) => {
      const key = student._id.toString();
      const currentScores = current.byStudent.get(key) ?? [];
      const previousScores = previous.byStudent.get(key) ?? [];
      const currentAverage = currentScores.length ? currentScores.reduce((sum, value) => sum + value, 0) / currentScores.length : null;
      const previousAverage = previousScores.length ? previousScores.reduce((sum, value) => sum + value, 0) / previousScores.length : null;
      return {
        studentId: student._id,
        name: studentName.get(key),
        rollNumber: student.rollNumber,
        currentEvaluated: currentScores.length,
        previousEvaluated: previousScores.length,
        currentAverage: currentAverage === null ? null : Number(currentAverage.toFixed(2)),
        previousAverage: previousAverage === null ? null : Number(previousAverage.toFixed(2)),
        change: currentAverage === null || previousAverage === null ? null : Number((currentAverage - previousAverage).toFixed(2)),
      };
    });
    const attendanceByDay = new Map<string, { present: number; absent: number; late: number; leave: number }>();
    for (const record of attendanceRecords) {
      const counts = { present: 0, absent: 0, late: 0, leave: 0 };
      for (const entry of record.entries) {
        if (entry.status === AttendanceStatus.PRESENT) counts.present += 1;
        else if (entry.status === AttendanceStatus.ABSENT) counts.absent += 1;
        else if (entry.status === AttendanceStatus.LATE) counts.late += 1;
        else if (entry.status === AttendanceStatus.LEAVE) counts.leave += 1;
      }
      attendanceByDay.set(record.dateKey, counts);
      if (record.dateKey >= dateKey(fromDate) && record.dateKey <= dateKey(toDate)) {
        current.attendancePresent += counts.present;
        current.attendanceAbsent += counts.absent;
        current.attendanceLate += counts.late;
        current.attendanceLeave += counts.leave;
      } else {
        previous.attendancePresent += counts.present;
        previous.attendanceAbsent += counts.absent;
        previous.attendanceLate += counts.late;
        previous.attendanceLeave += counts.leave;
      }
      const daily = current.daily.get(record.dateKey) ?? { assigned: 0, submitted: 0, evaluated: 0, marks: 0, available: 0, attendancePresent: 0, attendanceAbsent: 0, classworkObservations: 0, completedClasswork: 0, missingBooks: 0 };
      daily.attendancePresent = counts.present + counts.late;
      daily.attendanceAbsent = counts.absent;
      current.daily.set(record.dateKey, daily);
    }
    const weaknessCounts = new Map<string, { tag: string; displayTag: string; occurrences: number; students: Set<string>; subjects: Set<string>; topics: Set<string> }>();
    for (const weakness of weaknesses) {
      if (weakness.lastObservedAt < fromDate || weakness.lastObservedAt > toDate) continue;
      const key = weakness.tag.toLowerCase();
      const item = weaknessCounts.get(key) ?? { tag: weakness.tag, displayTag: weakness.displayTag, occurrences: 0, students: new Set<string>(), subjects: new Set<string>(), topics: new Set<string>() };
      item.occurrences += weakness.occurrenceCount;
      item.students.add(weakness.studentId.toString());
      item.subjects.add(weakness.subjectId.toString());
      if (weakness.topicId) item.topics.add(weakness.topicId.toString());
      weaknessCounts.set(key, item);
    }
    const summarize = (metrics: PeriodMetrics) => ({
      assigned: metrics.assigned, submitted: metrics.submitted, evaluated: metrics.evaluated,
      awaitingEvaluation: metrics.awaitingEvaluation, missing: metrics.missing, late: metrics.late,
      marksAwarded: metrics.marksAwarded, availableMarks: metrics.availableMarks,
      averagePercentage: metrics.availableMarks ? Number((metrics.marksAwarded / metrics.availableMarks * 100).toFixed(2)) : null,
      meanAssignmentPercentage: metrics.evaluatedPercentages.length
        ? Number((metrics.evaluatedPercentages.reduce((sum, value) => sum + value, 0) / metrics.evaluatedPercentages.length).toFixed(2))
        : null,
      interventions: {
        assigned: metrics.interventions.assigned,
        evaluated: metrics.interventions.evaluated,
        awaitingEvaluation: metrics.interventions.awaitingEvaluation,
        studentsReached: metrics.interventions.students.size,
        learningAreasAddressed: metrics.interventions.weaknesses.size,
        averagePercentage: metrics.interventions.percentages.length
          ? Number((metrics.interventions.percentages.reduce((sum, value) => sum + value, 0) / metrics.interventions.percentages.length).toFixed(2))
          : null,
      },
      classworkObservations: {
        ...metrics.classworkObservations,
        completionRate: metrics.classworkObservations.recorded
          ? Number((metrics.classworkObservations.completed / metrics.classworkObservations.recorded * 100).toFixed(2))
          : null,
      },
      attendance: canViewAttendance ? {
        present: metrics.attendancePresent, absent: metrics.attendanceAbsent,
        late: metrics.attendanceLate, leave: metrics.attendanceLeave,
        markedEntries: metrics.attendancePresent + metrics.attendanceAbsent + metrics.attendanceLate + metrics.attendanceLeave,
      } : null,
    });
    const mapPerformance = (map: PeriodMetrics['bySubject']) => [...map.values()].map((item) => ({
      subject: item.subject, assigned: item.assigned, evaluated: item.evaluated,
      averagePercentage: item.available ? Number((item.marks / item.available * 100).toFixed(2)) : null,
      meanAssignmentPercentage: item.percentages.length ? Number((item.percentages.reduce((sum, value) => sum + value, 0) / item.percentages.length).toFixed(2)) : null,
    })).sort((a, b) => (a.subject as { name?: string })?.name?.localeCompare((b.subject as { name?: string })?.name ?? '') ?? 0);
    const dailyTrend = [...current.daily.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([date, item]) => ({
      date, assigned: item.assigned, submitted: item.submitted, evaluated: item.evaluated,
      evaluatedAccuracy: item.available ? Number((item.marks / item.available * 100).toFixed(2)) : null,
      classworkObservations: item.classworkObservations,
      completedClasswork: item.completedClasswork,
      missingBooks: item.missingBooks,
      attendance: canViewAttendance ? { presentOrLate: item.attendancePresent, absent: item.attendanceAbsent } : null,
    }));
    return {
      class: { id: schoolClass._id, className: schoolClass.className, section: schoolClass.section, academicYear: schoolClass.academicYear },
      period: { type: query.period, from: dateKey(fromDate), to: dateKey(toDate), comparisonFrom: dateKey(previousFrom), comparisonTo: dateKey(previousTo), anchorDate: query.date },
      scope: { subjectId: requestedSubjectId ?? null, subjectIds: allowedSubjectIds ?? null, attendanceIncluded: canViewAttendance },
      summary: summarize(current),
      comparison: summarize(previous),
      improvement: {
        studentsWithComparableResults: studentImprovement.filter((item) => item.change !== null).length,
        improved: studentImprovement.filter((item) => item.change !== null && item.change > 0).length,
        declined: studentImprovement.filter((item) => item.change !== null && item.change < 0).length,
        unchanged: studentImprovement.filter((item) => item.change === 0).length,
        students: studentImprovement.filter((item) => item.currentEvaluated > 0 || item.previousEvaluated > 0),
      },
      subjectPerformance: mapPerformance(current.bySubject),
      topicPerformance: [...current.byTopic.values()].map((item) => ({
        topic: item.topic, assigned: item.assigned, evaluated: item.evaluated,
        averagePercentage: item.available ? Number((item.marks / item.available * 100).toFixed(2)) : null,
      })),
      recurringWeaknesses: [...weaknessCounts.values()].map((item) => ({
        tag: item.tag, displayTag: item.displayTag, occurrences: item.occurrences,
        affectedStudents: item.students.size, subjectCount: item.subjects.size, topicCount: item.topics.size,
      })).sort((a, b) => b.affectedStudents - a.affectedStudents || b.occurrences - a.occurrences),
      dailyTrend,
      studentsNeedingSupport: new Set(weaknesses.filter((item) => item.status === 'active' && item.lastObservedAt >= fromDate && item.lastObservedAt <= toDate).map((item) => item.studentId.toString())).size,
    };
  }

  async getMyProgress(userId: string, query: StudentProgressReportQueryDto, role: UserRole) {
    if (role !== UserRole.STUDENT) throw new ForbiddenException('Only student accounts can use this endpoint');
    const student = await this.studentModel.findOne({ userId: this.objectId(userId, 'user') }).select('_id').lean();
    if (!student) throw new NotFoundException('Student profile is not linked to this account');
    return this.getStudentProgress(student._id.toString(), query, userId, role);
  }

  async getStudentProgress(studentId: string, query: StudentProgressReportQueryDto, userId: string, role: UserRole) {
    const studentObjectId = this.objectId(studentId, 'student');
    this.validateDate(query.from);
    this.validateDate(query.to);
    if (query.from > query.to) throw new BadRequestException('The report start date must be on or before the end date');
    const dayCount = (Date.parse(query.to + 'T00:00:00Z') - Date.parse(query.from + 'T00:00:00Z')) / 86_400_000 + 1;
    if (dayCount > 400) throw new BadRequestException('A progress report can cover at most 400 days');
    const student = await this.studentModel.findById(studentObjectId)
      .select('admissionNumber firstName middleName lastName nameNepali rollNumber currentClassId userId status')
      .lean();
    if (!student) throw new NotFoundException('Student not found');
    if (!student.currentClassId) throw new BadRequestException('Student is not currently enrolled in a class');
    const classReference = student.currentClassId as unknown as Types.ObjectId | { _id?: Types.ObjectId };
    const classId = classReference instanceof Types.ObjectId
      ? classReference
      : classReference._id;
    if (!classId) throw new BadRequestException('Student class reference is invalid');
    const schoolClass = await this.classModel.findById(classId).select('className section academicYear').lean();
    if (!schoolClass) throw new NotFoundException('Student class not found');
    const access = await this.authorizeStudent(student, classId, schoolClass.className, studentObjectId, userId, role);
    const fromDate = new Date(query.from + 'T00:00:00.000Z');
    const toDate = new Date(query.to + 'T23:59:59.999Z');
    const dateRange = { $gte: fromDate, $lte: toDate };
    const requestedSubjectId = query.subjectId ? this.objectId(query.subjectId, 'subject') : undefined;
    if (requestedSubjectId && access.subjectIds && !access.subjectIds.some((id) => id.equals(requestedSubjectId))) {
      throw new ForbiddenException('You are not assigned to the selected subject for this class');
    }
    const filterSubject = requestedSubjectId ?? (access.subjectIds?.length ? { $in: access.subjectIds } : undefined);
    const assignmentFilter: Record<string, unknown> = {
      classId,
      studentIds: studentObjectId,
      status: { $in: [AssignmentStatus.PUBLISHED, AssignmentStatus.CLOSED] },
      $or: [{ assignedAt: dateRange }, { sessionDate: dateRange }, { dueAt: dateRange }],
    };
    if (filterSubject) assignmentFilter.subjectId = filterSubject;

    const [assignments, basicSkills, handwriting, weaknesses, attendanceRecords, discipline] = await Promise.all([
      this.assignmentModel.find(assignmentFilter as never).select('kind title subjectId topicId supportWeaknessId assignedAt sessionDate dueAt totalMarks studentRecords').populate('subjectId', 'name code').populate('topicId', 'name title').sort({ assignedAt: 1 }).lean(),
      this.basicSkillModel.find({ studentId: studentObjectId, classId, observedAt: dateRange, ...(filterSubject ? { subjectId: filterSubject } : {}) } as never).populate('subjectId', 'name code').sort({ observedAt: 1 }).lean(),
      this.handwritingModel.find({ studentId: studentObjectId, classId, assessedAt: dateRange }).sort({ assessedAt: 1 }).lean(),
      this.weaknessModel.find({ studentId: studentObjectId, classId, $or: [{ lastObservedAt: dateRange }, { followUpAt: { $exists: true } }, { supportPlan: { $exists: true } }], ...(filterSubject ? { subjectId: filterSubject } : {}) } as never).populate('subjectId', 'name code').sort({ lastObservedAt: 1 }).lean(),
      this.attendanceModel.find({ classId, dateKey: { $gte: query.from, $lte: query.to } }).select('dateKey entries').sort({ dateKey: 1 }).lean(),
      this.disciplineModel.find({ studentId: studentObjectId, classId, observedAt: dateRange }).sort({ observedAt: 1 }).lean(),
    ]);

    const interventionFilter: Record<string, unknown> = {
      classId,
      studentIds: studentObjectId,
      supportWeaknessId: { $exists: true, $ne: null },
      status: { $in: [AssignmentStatus.PUBLISHED, AssignmentStatus.CLOSED] },
    };
    if (filterSubject) interventionFilter.subjectId = filterSubject;
    const interventionAssignments = await this.assignmentModel.find(interventionFilter as never)
      .select('kind title subjectId topicId supportWeaknessId supportInterventionId assignedAt sessionDate dueAt totalMarks')
      .populate('subjectId', 'name code')
      .populate('topicId', 'name title')
      .populate('supportWeaknessId', 'tag displayTag topicId')
      .sort({ assignedAt: 1, _id: 1 })
      .lean();

    const assignmentIds = assignments.map((item) => item._id);
    const responses = assignmentIds.length
      ? await this.responseModel.find({ studentId: studentObjectId, assignmentId: { $in: assignmentIds } }).select('assignmentId attemptCount attempts lastSubmittedAt status').lean()
      : [];
    const responseByAssignment = new Map(responses.map((item) => [item.assignmentId.toString(), item]));

    // Classwork observations describe work habits and learning behaviours, not answer correctness.
    // Keep them separate from marks, accuracy, and evaluated-work calculations.
    const classworkObservations = assignments
      .filter((assignment) => assignment.kind === AssignmentKind.CLASSWORK)
      .flatMap((assignment) => {
        const observation = (assignment.studentRecords ?? []).find(
          (record: { studentId: Types.ObjectId }) => record.studentId.toString() === studentObjectId.toString(),
        );
        if (!observation) return [];
        return [{
          assignmentId: assignment._id,
          title: assignment.title,
          subject: assignment.subjectId,
          date: assignment.sessionDate ?? assignment.assignedAt,
          completion: observation.completion,
          timeliness: observation.timeliness,
          participation: observation.participation,
          handwriting: observation.handwriting,
          bookStatus: observation.bookStatus,
          remarks: observation.remarks,
          updatedAt: observation.updatedAt,
        }];
      })
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    const observationCount = classworkObservations.length;
    const countObservation = (key: 'completion' | 'timeliness' | 'participation' | 'handwriting' | 'bookStatus', value: string) =>
      classworkObservations.filter((item) => item[key] === value).length;
    const classworkObservationSummary = {
      recorded: observationCount,
      completed: countObservation('completion', 'completed'),
      partial: countObservation('completion', 'partial'),
      notCompleted: countObservation('completion', 'not_completed'),
      late: countObservation('timeliness', 'late'),
      participated: countObservation('participation', 'did_work') + countObservation('participation', 'assisted'),
      didNotWork: countObservation('participation', 'did_not_work'),
      goodHandwriting: countObservation('handwriting', 'good'),
      handwritingNeedsImprovement: countObservation('handwriting', 'needs_improvement'),
      missingBook: countObservation('bookStatus', 'no_book'),
      completionRate: observationCount ? Number((countObservation('completion', 'completed') / observationCount * 100).toFixed(2)) : null,
      history: classworkObservations,
    };
    const responseIds = responses.map((item) => item._id);
    const evaluations = responseIds.length
      ? await this.evaluationModel.find({ responseId: { $in: responseIds } }).select('responseId submissionAttempt revision totalMarks marksAwarded percentage evaluatedAt overallFeedback nextSteps').sort({ evaluatedAt: -1, revision: -1 }).lean()
      : [];
    const latestEvaluation = new Map<string, (typeof evaluations)[number]>();
    for (const evaluation of evaluations) {
      const key = evaluation.responseId.toString();
      const response = responses.find((item) => item._id.toString() === key);
      if (response && evaluation.submissionAttempt === response.attemptCount && !latestEvaluation.has(key)) {
        latestEvaluation.set(key, evaluation);
      }
    }

    const interventionAssignmentIds = interventionAssignments.map((item) => item._id);
    const interventionResponses = interventionAssignmentIds.length
      ? await this.responseModel.find({ studentId: studentObjectId, assignmentId: { $in: interventionAssignmentIds } })
        .select('assignmentId attemptCount attempts').lean()
      : [];
    const interventionResponseIds = interventionResponses.map((item) => item._id);
    const interventionEvaluations = interventionResponseIds.length
      ? await this.evaluationModel.find({ responseId: { $in: interventionResponseIds } })
        .select('responseId submissionAttempt totalMarks marksAwarded percentage evaluatedAt overallFeedback nextSteps')
        .sort({ evaluatedAt: -1 }).lean()
      : [];
    const interventionResponseByAssignment = new Map(interventionResponses.map((item) => [item.assignmentId.toString(), item]));
    const interventionHistory = interventionAssignments.map((assignment) => {
      const response = interventionResponseByAssignment.get(assignment._id.toString());
      const attempt = response?.attempts?.find((item: { attemptNumber: number; submittedAt?: Date; isLate?: boolean }) => item.attemptNumber === response.attemptCount);
      const evaluation = response ? interventionEvaluations.find((item) =>
        item.responseId.toString() === response._id.toString() && item.submissionAttempt === response.attemptCount,
      ) : undefined;
      const overdue = assignment.kind === AssignmentKind.HOMEWORK
        ? Boolean(assignment.dueAt && assignment.dueAt <= toDate)
        : Boolean(assignment.sessionDate && assignment.sessionDate <= toDate);
      return {
        assignmentId: assignment._id,
        supportWeaknessId: assignment.supportWeaknessId && typeof assignment.supportWeaknessId === 'object' && 'tag' in assignment.supportWeaknessId
          ? { id: String((assignment.supportWeaknessId as unknown as { _id: unknown })._id), tag: (assignment.supportWeaknessId as unknown as { tag?: string }).tag, displayTag: (assignment.supportWeaknessId as unknown as { displayTag?: string }).displayTag, topicId: (assignment.supportWeaknessId as unknown as { topicId?: unknown }).topicId }
          : assignment.supportWeaknessId,
        topic: assignment.topicId,
        supportInterventionId: assignment.supportInterventionId,
        title: assignment.title,
        kind: assignment.kind,
        subject: assignment.subjectId,
        assignedAt: assignment.assignedAt,
        sessionDate: assignment.sessionDate,
        dueAt: assignment.dueAt,
        status: evaluation ? 'evaluated' : attempt?.submittedAt ? 'awaiting_evaluation' : overdue ? 'missing' : 'pending',
        submittedAt: attempt?.submittedAt,
        isLate: attempt?.isLate ?? false,
        evaluation: evaluation ? {
          marksAwarded: evaluation.marksAwarded,
          totalMarks: evaluation.totalMarks,
          percentage: evaluation.percentage,
          evaluatedAt: evaluation.evaluatedAt,
          feedback: evaluation.overallFeedback,
          nextSteps: evaluation.nextSteps,
        } : null,
      };
    });

    const work = assignments.map((assignment) => {
      const response = responseByAssignment.get(assignment._id.toString());
      const currentAttempt = response?.attempts?.find((attempt: { attemptNumber: number; submittedAt?: Date; isLate?: boolean }) => attempt.attemptNumber === response.attemptCount);
      // A previous attempt's lastSubmittedAt must not make a new in-progress attempt look submitted.
      const submitted = Boolean(currentAttempt?.submittedAt);
      const evaluation = response ? latestEvaluation.get(response._id.toString()) : undefined;
      const overdue = assignment.kind === AssignmentKind.HOMEWORK
        ? Boolean(assignment.dueAt && assignment.dueAt <= toDate)
        : Boolean(assignment.sessionDate && assignment.sessionDate <= toDate);
      const status = evaluation ? 'evaluated' : submitted ? 'awaiting_evaluation' : overdue ? 'missing' : 'pending';
      return {
        assignmentId: assignment._id,
        supportWeaknessId: assignment.supportWeaknessId,
        title: assignment.title,
        kind: assignment.kind,
        subject: assignment.subjectId,
        topic: assignment.topicId,
        assignedAt: assignment.assignedAt,
        sessionDate: assignment.sessionDate,
        dueAt: assignment.dueAt,
        totalMarks: assignment.totalMarks,
        status,
        submittedAt: currentAttempt?.submittedAt,
        isLate: currentAttempt?.isLate ?? false,
        evaluation: evaluation ? {
          marksAwarded: evaluation.marksAwarded,
          totalMarks: evaluation.totalMarks,
          percentage: evaluation.percentage,
          evaluatedAt: evaluation.evaluatedAt,
          feedback: evaluation.overallFeedback,
          nextSteps: evaluation.nextSteps,
        } : null,
      };
    });

    const interventionReferenceKey = (value: unknown) => {
      if (!value) return 'unassigned';
      if (typeof value === 'object' && '_id' in value) return String((value as { _id: unknown })._id);
      return String(value);
    };
    const supportEffectiveness = interventionHistory.map((intervention) => {
      const assignedDate = new Date(intervention.assignedAt);
      const evaluationDate = intervention.evaluation?.evaluatedAt ? new Date(intervention.evaluation.evaluatedAt) : null;
      const weakness = intervention.supportWeaknessId && typeof intervention.supportWeaknessId === 'object'
        ? intervention.supportWeaknessId as { tag?: string; displayTag?: string; topicId?: unknown }
        : undefined;
      const weaknessTopicKey = weakness?.topicId ? interventionReferenceKey(weakness.topicId) : undefined;
      const interventionSubjectKey = interventionReferenceKey(intervention.subject);
      const comparable = work.filter((item) => {
        if (item.status !== 'evaluated' || item.assignmentId.toString() === intervention.assignmentId.toString()) return false;
        if (item.supportWeaknessId) return false;
        if (interventionReferenceKey(item.subject) !== interventionSubjectKey) return false;
        return !weaknessTopicKey || (item.topic && interventionReferenceKey(item.topic) === weaknessTopicKey);
      });
      const baseline = comparable.filter((item) => {
        const date = new Date(item.sessionDate ?? item.assignedAt);
        return date < assignedDate && date >= new Date(assignedDate.getTime() - 30 * 86_400_000);
      });
      const followUp = evaluationDate ? comparable.filter((item) => {
        const date = new Date(item.sessionDate ?? item.assignedAt);
        return date > evaluationDate && date <= new Date(evaluationDate.getTime() + 30 * 86_400_000);
      }) : [];
      const average = (items: typeof comparable) => items.length
        ? Number((items.reduce((sum, item) => sum + (item.evaluation?.percentage ?? 0), 0) / items.length).toFixed(2))
        : null;
      const baselineAverage = average(baseline);
      const followUpAverage = average(followUp);
      return {
        assignmentId: intervention.assignmentId,
        weakness: weakness?.displayTag || weakness?.tag || 'Learning support',
        subject: intervention.subject,
        topic: intervention.topic,
        assignedAt: intervention.assignedAt,
        evaluatedAt: intervention.evaluation?.evaluatedAt ?? null,
        interventionPercentage: intervention.evaluation?.percentage ?? null,
        baseline: { evaluatedActivities: baseline.length, averagePercentage: baselineAverage },
        followUp: { evaluatedActivities: followUp.length, averagePercentage: followUpAverage },
        changePercentagePoints: baselineAverage !== null && followUpAverage !== null
          ? Number((followUpAverage - baselineAverage).toFixed(2))
          : null,
        comparisonStatus: !intervention.evaluation ? 'awaiting_intervention_evaluation'
          : baselineAverage === null ? 'insufficient_baseline'
          : followUpAverage === null ? 'awaiting_follow_up'
          : 'comparable',
      };
    });

    const summarizeWork = (items: typeof work) => {
      const evaluated = items.filter((item) => item.status === 'evaluated');
      const marksAwarded = evaluated.reduce((sum, item) => sum + (item.evaluation?.marksAwarded ?? 0), 0);
      const availableMarks = evaluated.reduce((sum, item) => sum + (item.evaluation?.totalMarks ?? 0), 0);
      return {
        assigned: items.length,
        submitted: items.filter((item) => item.status === 'evaluated' || item.status === 'awaiting_evaluation').length,
        evaluated: evaluated.length,
        awaitingEvaluation: items.filter((item) => item.status === 'awaiting_evaluation').length,
        missing: items.filter((item) => item.status === 'missing').length,
        pending: items.filter((item) => item.status === 'pending').length,
        late: items.filter((item) => item.isLate).length,
        averagePercentage: availableMarks > 0 ? Number((marksAwarded / availableMarks * 100).toFixed(2)) : null,
        meanAssignmentPercentage: evaluated.length ? Number((evaluated.reduce((sum, item) => sum + (item.evaluation?.percentage ?? 0), 0) / evaluated.length).toFixed(2)) : null,
        marksAwarded,
        availableMarks,
      };
    };
    const attendance = attendanceRecords.flatMap((record) => record.entries
      .filter((entry) => entry.studentId.toString() === studentObjectId.toString())
      .map((entry) => ({ date: record.dateKey, status: entry.status })));
    const attendanceCounts = {
      markedDays: attendance.length,
      present: attendance.filter((item) => item.status === AttendanceStatus.PRESENT).length,
      late: attendance.filter((item) => item.status === AttendanceStatus.LATE).length,
      absent: attendance.filter((item) => item.status === AttendanceStatus.ABSENT).length,
      leave: attendance.filter((item) => item.status === AttendanceStatus.LEAVE).length,
    };
    const skillsByKey = new Map<string, typeof basicSkills>();
    for (const record of basicSkills) {
      const key = record.subjectId && typeof record.subjectId === 'object' && '_id' in record.subjectId
        ? (record.subjectId as { _id: Types.ObjectId })._id.toString()
        : String(record.subjectId);
      const skillKey = key + ':' + record.skillKey;
      const list = skillsByKey.get(skillKey) ?? [];
      list.push(record);
      skillsByKey.set(skillKey, list);
    }
    const skillTrends = [...skillsByKey.values()].map((records) => ({
      skillKey: records[0].skillKey,
      skillName: records[0].skillName,
      subject: records[0].subjectId,
      observations: records.map((record) => ({ level: record.level, observedAt: record.observedAt, evidence: record.evidence, nextStep: record.nextStep })),
      change: records.length > 1 ? records[records.length - 1].level - records[0].level : 0,
    }));
    const disciplineSummary = {
      total: discipline.length,
      positive: discipline.filter((item) => item.positive).length,
      concerns: discipline.filter((item) => !item.positive).length,
      followUpRequired: discipline.filter((item) => item.followUpStatus === 'follow_up_required').length,
      resolved: discipline.filter((item) => item.followUpStatus === 'resolved').length,
    };
    const referenceKey = (value: unknown) => {
      if (!value) return 'unassigned';
      if (typeof value === 'object' && '_id' in value) {
        return String((value as { _id: unknown })._id);
      }
      return String(value);
    };
    const subjectGroups = new Map<string, typeof work>();
    const topicGroups = new Map<string, typeof work>();
    for (const item of work) {
      const subjectKey = referenceKey(item.subject);
      const subjectItems = subjectGroups.get(subjectKey) ?? [];
      subjectItems.push(item);
      subjectGroups.set(subjectKey, subjectItems);
      if (item.topic) {
        const topicKey = referenceKey(item.topic);
        const topicItems = topicGroups.get(topicKey) ?? [];
        topicItems.push(item);
        topicGroups.set(topicKey, topicItems);
      }
    }
    const subjectPerformance = [...subjectGroups.values()].map((items) => ({
      subject: items[0].subject,
      ...summarizeWork(items),
    }));
    const topicPerformance = [...topicGroups.values()].map((items) => ({
      topic: items[0].topic,
      ...summarizeWork(items),
    }));

    return {
      student: {
        id: student._id,
        admissionNumber: student.admissionNumber,
        name: [student.firstName, student.middleName, student.lastName].filter(Boolean).join(' '),
        nameNepali: student.nameNepali,
        rollNumber: student.rollNumber,
        status: student.status,
        class: { _id: schoolClass._id, className: schoolClass.className, section: schoolClass.section, academicYear: schoolClass.academicYear },
      },
      period: { from: query.from, to: query.to, days: dayCount },
      scope: { subjectId: requestedSubjectId ?? null, subjectIds: access.subjectIds ?? null, attendanceIncluded: access.canViewAttendance },
      summary: {
        classwork: summarizeWork(work.filter((item) => item.kind === AssignmentKind.CLASSWORK)),
        homework: summarizeWork(work.filter((item) => item.kind === AssignmentKind.HOMEWORK)),
        overall: summarizeWork(work),
        bySubject: subjectPerformance,
        byTopic: topicPerformance,
        attendance: access.canViewAttendance ? attendanceCounts : null,
        classworkObservations: classworkObservationSummary,
        handwriting: {
          assessments: handwriting.length,
          latest: handwriting.at(-1) ?? null,
          averageLevel: handwriting.length ? Number((handwriting.reduce((sum, item) => sum + item.overallLevel, 0) / handwriting.length).toFixed(2)) : null,
        },
        basicSkills: { observations: basicSkills.length, trends: skillTrends },
        weaknesses: {
          observed: weaknesses.filter((item) => item.lastObservedAt >= fromDate && item.lastObservedAt <= toDate).length,
          active: weaknesses.filter((item) => item.lastObservedAt >= fromDate && item.lastObservedAt <= toDate && item.status === 'active').length,
          improving: weaknesses.filter((item) => item.lastObservedAt >= fromDate && item.lastObservedAt <= toDate && item.status === 'improving').length,
          resolved: weaknesses.filter((item) => item.lastObservedAt >= fromDate && item.lastObservedAt <= toDate && item.status === 'resolved').length,
        },
        discipline: disciplineSummary,
      },
      work,
      interventionHistory,
      supportEffectiveness,
      classworkObservations,
      attendance: access.canViewAttendance ? attendance : undefined,
      handwriting,
      basicSkills,
      skillTrends,
      weaknesses,
      discipline,
    };
  }

  private async authorizeStudent(
    student: { userId?: Types.ObjectId; currentClassId?: unknown },
    classId: Types.ObjectId,
    className: string,
    studentId: Types.ObjectId,
    userId: string,
    role: UserRole,
  ): Promise<{ canViewAttendance: boolean; subjectIds?: Types.ObjectId[] }> {
    if (academicRoles.has(role)) return { canViewAttendance: true };
    if (role === UserRole.STUDENT) {
      if (student.userId?.toString() !== userId) throw new ForbiddenException('Students can only view their own progress report');
      return { canViewAttendance: true };
    }
    if (role === UserRole.PARENT) {
      const link = await this.parentStudentModel.findOne({ parentUserId: this.objectId(userId, 'user'), studentId, isActive: true }).select('canViewResults canViewAttendance').lean();
      if (!link || !link.canViewResults) throw new ForbiddenException('You do not have permission to view this student’s results');
      return { canViewAttendance: Boolean(link.canViewAttendance) };
    }
    if (role === UserRole.LEVEL_COORDINATOR) {
      const user = await this.userModel.findById(this.objectId(userId, 'user')).select('attendanceLevel').lean();
      if (!user?.attendanceLevel || !this.classMatchesLevel(className, user.attendanceLevel)) {
        throw new ForbiddenException('You can only view progress reports within your assigned grade level');
      }
      return { canViewAttendance: true };
    }
    if (TEACHING_STAFF_ROLES.includes(role as (typeof TEACHING_STAFF_ROLES)[number])) {
      const teacher = await this.teacherModel.findOne({ userId: this.objectId(userId, 'user'), isActive: true }).select('_id').lean();
      if (!teacher) throw new ForbiddenException('Active teacher profile is required');
      const assignments = await this.teacherAssignmentModel.find({ teacherId: teacher._id, classId, isActive: true }).select('subjectId').lean();
      if (!assignments.length) throw new ForbiddenException('You are not assigned to this student’s class');
      return { canViewAttendance: false, subjectIds: assignments.map((item) => item.subjectId) };
    }
    if (role === UserRole.MANAGER) return { canViewAttendance: true };
    throw new ForbiddenException('You cannot view this student progress report');
  }

  private classMatchesLevel(className: string, level: AttendanceLevel) {
    const normalized = className.trim().toLowerCase();
    const grade = normalized === 'nursery' ? 0 : normalized === 'lkg' ? 1 : normalized === 'ukg' ? 2 : Number(normalized.match(/\d+/)?.[0]);
    if (!Number.isFinite(grade)) return false;
    if (level === AttendanceLevel.NURSERY_TO_3) return grade <= 3;
    if (level === AttendanceLevel.GRADES_4_TO_7) return grade >= 4 && grade <= 7;
    return grade >= 8 && grade <= 10;
  }

  private objectId(id: string, label: string) {
    if (!Types.ObjectId.isValid(id)) throw new BadRequestException(`Invalid ${label} ID`);
    return new Types.ObjectId(id);
  }

  private validateDate(value: string) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new BadRequestException('Report dates must use YYYY-MM-DD format');
    const parsed = new Date(value + 'T00:00:00.000Z');
    if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
      throw new BadRequestException('Report date is invalid');
    }
  }
  async getLearningSignals(query: { classId?: string; subjectId?: string; days?: string }, userId: string, role: UserRole) {
    if (!query.classId) throw new BadRequestException('Select a class to review learning-support signals');
    const classId = this.objectId(query.classId, 'class');
    const days = query.days === undefined ? 60 : Number(query.days);
    if (!Number.isInteger(days) || days < 14 || days > 120) throw new BadRequestException('The review period must be between 14 and 120 days');
    const schoolClass = await this.classModel.findOne({ _id: classId, isActive: true })
      .select('_id className section academicYear').lean();
    if (!schoolClass) throw new NotFoundException('Active class not found');

    let permittedSubjectIds: Types.ObjectId[] | undefined;
    if (role === UserRole.LEVEL_COORDINATOR) {
      const user = await this.userModel.findById(this.objectId(userId, 'user')).select('attendanceLevel').lean();
      if (!user?.attendanceLevel || !this.classMatchesLevel(schoolClass.className, user.attendanceLevel)) {
        throw new ForbiddenException('You can only review learning signals within your assigned grade level');
      }
    } else if (TEACHING_STAFF_ROLES.includes(role as (typeof TEACHING_STAFF_ROLES)[number])) {
      const teacher = await this.teacherModel.findOne({ userId: this.objectId(userId, 'user'), isActive: true }).select('_id').lean();
      if (!teacher) throw new ForbiddenException('Active teacher profile is required');
      const assignments = await this.teacherAssignmentModel.find({ teacherId: teacher._id, classId, isActive: true }).select('subjectId').lean();
      if (!assignments.length) throw new ForbiddenException('You are not assigned to this class');
      permittedSubjectIds = [...new Map(assignments.map((item) => [item.subjectId.toString(), item.subjectId])).values()];
    } else if (!academicRoles.has(role) && role !== UserRole.MANAGER) {
      throw new ForbiddenException('You cannot review learning-support signals');
    }

    const requestedSubject = query.subjectId ? this.objectId(query.subjectId, 'subject') : undefined;
    if (requestedSubject && permittedSubjectIds && !permittedSubjectIds.some((id) => id.equals(requestedSubject))) {
      throw new ForbiddenException('You are not assigned to the selected subject for this class');
    }
    const subjectIds = requestedSubject ? [requestedSubject] : permittedSubjectIds;
    const since = new Date(Date.now() - days * 86_400_000);
    const [students, weaknesses, skills, assignments] = await Promise.all([
      this.studentModel.find({
        currentClassId: classId,
        status: { $nin: [StudentStatus.INACTIVE, StudentStatus.TRANSFERRED, StudentStatus.GRADUATED] },
      }).select('_id firstName middleName lastName rollNumber admissionNumber').sort({ rollNumber: 1, lastName: 1, firstName: 1 }).lean(),
      this.weaknessModel.find({
        classId,
        status: WeaknessStatus.ACTIVE,
        lastObservedAt: { $gte: since },
        occurrenceCount: { $gte: 2 },
        ...(subjectIds ? { subjectId: { $in: subjectIds } } : {}),
      } as never).select('studentId subjectId displayTag occurrenceCount firstObservedAt lastObservedAt').lean() as unknown as Array<{
        _id: Types.ObjectId; studentId: Types.ObjectId; subjectId: Types.ObjectId;
        displayTag: string; occurrenceCount: number;
      }>,
      this.basicSkillModel.find({
        classId,
        observedAt: { $gte: since },
        ...(subjectIds ? { subjectId: { $in: subjectIds } } : {}),
      }).select('studentId subjectId skillKey skillName level observedAt evidence nextStep').sort({ observedAt: -1 }).lean(),
      this.assignmentModel.find({
        classId,
        kind: AssignmentKind.CLASSWORK,
        status: { $in: [AssignmentStatus.PUBLISHED, AssignmentStatus.CLOSED] },
        assignedAt: { $gte: since },
        ...(subjectIds ? { subjectId: { $in: subjectIds } } : {}),
      }).select('studentRecords subjectId title assignedAt').lean(),
    ]);

    type Signal = { key: string; category: string; title: string; evidence: string[]; recommendation: string; subjectId?: string; severity: 'review' | 'priority_review' };
    const studentMap = new Map(students.map((student) => [student._id.toString(), {
      student: { id: student._id, name: [student.firstName, student.middleName, student.lastName].filter(Boolean).join(' '), rollNumber: student.rollNumber, admissionNumber: student.admissionNumber },
      signals: [] as Signal[],
    }]));
    for (const item of weaknesses) {
      const row = studentMap.get(item.studentId.toString());
      if (!row) continue;
      row.signals.push({
        key: 'recurring:' + item._id.toString(),
        category: 'recurring_concept_error',
        title: 'Repeated learning-area difficulty',
        evidence: [item.displayTag + ' has ' + item.occurrenceCount + ' recorded occurrence(s); the latest observation was within the selected review period.'],
        recommendation: 'Review the student’s understanding with a short diagnostic conversation, reteach the specific concept using worked examples, then check understanding with a fresh question.',
        subjectId: item.subjectId.toString(),
        severity: item.occurrenceCount >= 4 ? 'priority_review' : 'review',
      });
    }
    const latestSkills = new Map<string, typeof skills[number]>();
    for (const item of skills) {
      const key = item.studentId.toString() + ':' + item.subjectId.toString() + ':' + item.skillKey;
      if (!latestSkills.has(key)) latestSkills.set(key, item);
    }
    for (const item of latestSkills.values()) {
      if (item.level > 2) continue;
      const row = studentMap.get(item.studentId.toString());
      if (!row) continue;
      row.signals.push({
        key: 'skill:' + item._id.toString(),
        category: 'foundational_skill',
        title: 'Foundational skill needs support',
        evidence: [item.skillName + ' was most recently assessed at level ' + item.level + ' of 5.' + (item.evidence ? ' Evidence: ' + item.evidence : '')],
        recommendation: item.nextStep || 'Teach the skill in small steps, use concrete examples and guided practice, then reassess independently.',
        subjectId: item.subjectId.toString(),
        severity: item.level === 1 ? 'priority_review' : 'review',
      });
    }
    const observations = new Map<string, { count: number; incomplete: number; noParticipation: number; titles: string[]; subjectId: string }>();
    for (const assignment of assignments) {
      for (const record of assignment.studentRecords ?? []) {
        const key = record.studentId.toString() + ':' + assignment.subjectId.toString();
        const row = observations.get(key) ?? { count: 0, incomplete: 0, noParticipation: 0, titles: [], subjectId: assignment.subjectId.toString() };
        row.count++;
        if (record.completion === 'not_completed' || record.completion === 'partial') row.incomplete++;
        if (record.participation === 'did_not_work') row.noParticipation++;
        if (row.titles.length < 3) row.titles.push(assignment.title);
        observations.set(key, row);
      }
    }
    for (const [key, item] of observations) {
      const [studentId] = key.split(':');
      const row = studentMap.get(studentId);
      if (!row || item.count < 3) continue;
      if (item.incomplete >= 2 && item.incomplete / item.count >= 0.4) {
        row.signals.push({
          key: 'classwork-completion:' + key,
          category: 'classwork_completion_pattern',
          title: 'Repeated incomplete classwork',
          evidence: [item.incomplete + ' of ' + item.count + ' recorded classwork observations were partial or not completed.', 'Examples: ' + item.titles.join(', ')],
          recommendation: 'Check whether the task instructions, prerequisite knowledge, time available or classroom support are creating a barrier. Break the next task into smaller checkpoints and review again.',
          subjectId: item.subjectId,
          severity: item.incomplete / item.count >= 0.7 ? 'priority_review' : 'review',
        });
      }
      if (item.noParticipation >= 2 && item.noParticipation / item.count >= 0.4) {
        row.signals.push({
          key: 'classwork-participation:' + key,
          category: 'classwork_participation_pattern',
          title: 'Repeated low participation in recorded classwork',
          evidence: ['Participation was recorded as “did not work” in ' + item.noParticipation + ' of ' + item.count + ' observations.'],
          recommendation: 'Speak privately with the student, clarify the task and check access to materials and understanding before deciding on further support.',
          subjectId: item.subjectId,
          severity: item.noParticipation / item.count >= 0.7 ? 'priority_review' : 'review',
        });
      }
    }
    const results = [...studentMap.values()].filter((row) => row.signals.length > 0).map((row) => ({
      ...row,
      priority: row.signals.some((signal) => signal.severity === 'priority_review') ? 'priority_review' : 'review',
      signalCount: row.signals.length,
    })).sort((a, b) => b.signalCount - a.signalCount || a.student.name.localeCompare(b.student.name));
    return {
      class: { id: schoolClass._id, className: schoolClass.className, section: schoolClass.section, academicYear: schoolClass.academicYear },
      periodDays: days,
      generatedAt: new Date(),
      summary: {
        studentsReviewed: students.length,
        studentsFlagged: results.length,
        priorityReviews: results.filter((item) => item.priority === 'priority_review').length,
        recurringConceptSignals: results.reduce((sum, item) => sum + item.signals.filter((signal) => signal.category === 'recurring_concept_error').length, 0),
        foundationalSkillSignals: results.reduce((sum, item) => sum + item.signals.filter((signal) => signal.category === 'foundational_skill').length, 0),
        classworkPatternSignals: results.reduce((sum, item) => sum + item.signals.filter((signal) => signal.category.startsWith('classwork_')).length, 0),
      },
      students: results,
      guidance: 'These are screening signals from recorded school evidence, not diagnoses. Review context with the student and family before confirming a learning need or starting an intervention. Missing or unrecorded observations are not treated as poor performance.',
    };
  }

  async getLearningSupportAnalytics(query: { classId?: string; subjectId?: string }, userId: string, role: UserRole) {
    const isAcademic = academicRoles.has(role) || role === UserRole.MANAGER;
    let classIds: Types.ObjectId[] = [];
    const allowedSubjects = new Map<string, Types.ObjectId[]>();
    if (isAcademic || role === UserRole.LEVEL_COORDINATOR) {
      const classFilter: Record<string, unknown> = { isActive: true };
      if (query.classId) classFilter._id = this.objectId(query.classId, 'class');
      const rows = await this.classModel.find(classFilter).select('_id className section academicYear').sort({ className: 1, section: 1 }).lean();
      if (role === UserRole.LEVEL_COORDINATOR) {
        const user = await this.userModel.findById(this.objectId(userId, 'user')).select('attendanceLevel').lean();
        if (!user?.attendanceLevel) throw new ForbiddenException('An assigned grade level is required');
        const permitted = rows.filter((row) => this.classMatchesLevel(row.className, user.attendanceLevel!));
        if (query.classId && !permitted.length) throw new ForbiddenException('You can only view support plans within your assigned grade level');
        classIds = permitted.map((row) => row._id);
      } else classIds = rows.map((row) => row._id);
    } else if (TEACHING_STAFF_ROLES.includes(role as (typeof TEACHING_STAFF_ROLES)[number])) {
      const teacher = await this.teacherModel.findOne({ userId: this.objectId(userId, 'user'), isActive: true }).select('_id').lean();
      if (!teacher) throw new ForbiddenException('Active teacher profile is required');
      const assignmentFilter: Record<string, unknown> = { teacherId: teacher._id, isActive: true };
      if (query.classId) assignmentFilter.classId = this.objectId(query.classId, 'class');
      const assignments = await this.teacherAssignmentModel.find(assignmentFilter as never).select('classId subjectId').lean();
      if (query.classId && !assignments.length) throw new ForbiddenException('You are not assigned to this class');
      for (const assignment of assignments) {
        const key = assignment.classId.toString();
        classIds.push(assignment.classId);
        const ids = allowedSubjects.get(key) ?? [];
        if (!ids.some((id) => id.equals(assignment.subjectId))) ids.push(assignment.subjectId);
        allowedSubjects.set(key, ids);
      }
      classIds = [...new Map(classIds.map((id) => [id.toString(), id])).values()];
    } else throw new ForbiddenException('You cannot view learning-support analytics');
    if (query.subjectId && !isAcademic && role !== UserRole.LEVEL_COORDINATOR) {
      const subjectId = this.objectId(query.subjectId, 'subject');
      for (const [key, ids] of allowedSubjects) {
        if (ids.some((id) => id.equals(subjectId))) allowedSubjects.set(key, [subjectId]);
        else allowedSubjects.delete(key);
      }
      classIds = classIds.filter((id) => allowedSubjects.has(id.toString()));
    }
    if (!classIds.length) return { summary: { plans: 0, identified: 0, active: 0, underReview: 0, closed: 0, overdueFollowUps: 0, overdueGoals: 0, goals: 0, achievedGoals: 0, reassessments: 0, averageBaseline: null, averageLatestReassessment: null, averageChange: null }, classes: [], subjects: [], plans: [] };
    const classRows = await this.classModel.find({ _id: { $in: classIds } }).select('_id className section academicYear').lean();
    const classById = new Map(classRows.map((row) => [row._id.toString(), row]));
    const filter: Record<string, unknown> = { classId: { $in: classIds }, supportPlan: { $exists: true } };
    if (query.subjectId && (isAcademic || role === UserRole.LEVEL_COORDINATOR)) filter.subjectId = this.objectId(query.subjectId, 'subject');
    const weaknesses = await this.weaknessModel.find(filter as never).populate('studentId', 'firstName middleName lastName rollNumber admissionNumber').populate('subjectId', 'name code').lean();
    const today = new Date(); today.setUTCHours(0, 0, 0, 0);
    // Teachers must be restricted to explicitly assigned subjects within each accessible class.
    const plans = weaknesses.filter((item) => { const permittedSubjects = allowedSubjects.get(item.classId.toString()); return !permittedSubjects || permittedSubjects.some((id) => id.equals(item.subjectId as Types.ObjectId)); }).map((item) => {
      const plan = item.supportPlan as NonNullable<StudentWeakness['supportPlan']>;
      const progress = [...(plan.progress ?? [])].sort((a, b) => new Date(a.assessedAt).getTime() - new Date(b.assessedAt).getTime());
      const reassessments = progress.filter((entry) => entry.evidenceType === 'reassessment');
      const latest = reassessments[reassessments.length - 1];
      const goals = (plan.goals ?? []).filter((goal) => goal.status !== 'revised');
      const overdueGoals = goals.filter((goal) => goal.status !== 'achieved' && goal.dueAt && new Date(goal.dueAt) < today);
      const overdueFollowUp = !!item.followUpAt && new Date(item.followUpAt) < today && !item.followUpCompletedAt && plan.status !== 'closed';
      const student = item.studentId as unknown as { _id: Types.ObjectId; firstName?: string; middleName?: string; lastName?: string; rollNumber?: string; admissionNumber?: string } | null;
      const subject = item.subjectId as unknown as { _id: Types.ObjectId; name?: string; code?: string } | null;
      const schoolClass = classById.get(item.classId.toString());
      return { id: item._id, student: student ? { id: student._id, name: [student.firstName, student.middleName, student.lastName].filter(Boolean).join(' '), rollNumber: student.rollNumber, admissionNumber: student.admissionNumber } : null, class: schoolClass ? { id: schoolClass._id, className: schoolClass.className, section: schoolClass.section, academicYear: schoolClass.academicYear } : null, subject: subject ? { id: subject._id, name: subject.name, code: subject.code } : null, learningArea: item.displayTag || item.tag, weaknessStatus: item.status, planStatus: plan.status, identifiedAt: plan.identifiedAt, baseline: plan.baseline ? { score: plan.baseline.score, maxScore: plan.baseline.maxScore, percentage: plan.baseline.percentage, assessedAt: plan.baseline.assessedAt } : null, latestReassessment: latest ? { score: latest.score, maxScore: latest.maxScore, percentage: latest.percentage, assessedAt: latest.assessedAt } : null, change: plan.baseline && latest ? Number((latest.percentage - plan.baseline.percentage).toFixed(2)) : null, goals: { total: goals.length, achieved: goals.filter((goal) => goal.status === 'achieved').length, overdue: overdueGoals.length }, practiceCount: progress.filter((entry) => entry.evidenceType === 'practice').length, reassessmentCount: reassessments.length, followUpAt: item.followUpAt, followUpCompletedAt: item.followUpCompletedAt, overdueFollowUp, overdueGoals: overdueGoals.map((goal) => ({ description: goal.description, dueAt: goal.dueAt })), lastDecision: plan.decisions?.length ? { action: plan.decisions[plan.decisions.length - 1].action, note: plan.decisions[plan.decisions.length - 1].note, decidedAt: plan.decisions[plan.decisions.length - 1].decidedAt } : null, interventions: (plan.interventions ?? []).map((entry) => ({ id: entry.id, focus: entry.focus, strategy: entry.strategy, status: entry.status, startedAt: entry.startedAt, reviewAt: entry.reviewAt, completedAt: entry.completedAt, outcomeNote: entry.outcomeNote })) };
    });
    const average = (values: number[]) => values.length ? Number((values.reduce((sum, value) => sum + value, 0) / values.length).toFixed(2)) : null;
    const count = (status: string) => plans.filter((item) => item.planStatus === status).length;
    const baselineValues = plans.flatMap((item) => item.baseline ? [item.baseline.percentage] : []);
    const latestValues = plans.flatMap((item) => item.latestReassessment ? [item.latestReassessment.percentage] : []);
    const changes = plans.flatMap((item) => item.change !== null ? [item.change] : []);
    const groupBy = (kind: 'class' | 'subject') => {
      const map = new Map<string, { label: string; plans: number; active: number; closed: number; overdue: number; changes: number[] }>();
      for (const item of plans) {
        const key = kind === 'class' ? item.class?.id.toString() : item.subject?.id.toString();
        const label = kind === 'class' ? (item.class ? item.class.className + ' ' + item.class.section : '') : (item.subject?.name ?? item.subject?.code ?? '');
        if (!key) continue;
        const row = map.get(key) ?? { label, plans: 0, active: 0, closed: 0, overdue: 0, changes: [] };
        row.plans++;
        if (['identified', 'active', 'under_review'].includes(item.planStatus)) row.active++;
        if (item.planStatus === 'closed') row.closed++;
        if (item.overdueFollowUp || item.goals.overdue) row.overdue++;
        if (item.change !== null) row.changes.push(item.change);
        map.set(key, row);
      }
      return [...map.entries()].map(([key, row]) => ({ key, label: row.label, plans: row.plans, active: row.active, closed: row.closed, overdue: row.overdue, averageChange: average(row.changes) }));
    };
    return { summary: { plans: plans.length, identified: count('identified'), active: count('active'), underReview: count('under_review'), closed: count('closed'), overdueFollowUps: plans.filter((item) => item.overdueFollowUp).length, overdueGoals: plans.reduce((sum, item) => sum + item.goals.overdue, 0), goals: plans.reduce((sum, item) => sum + item.goals.total, 0), achievedGoals: plans.reduce((sum, item) => sum + item.goals.achieved, 0), reassessments: plans.reduce((sum, item) => sum + item.reassessmentCount, 0), averageBaseline: average(baselineValues), averageLatestReassessment: average(latestValues), averageChange: average(changes) }, classes: groupBy('class'), subjects: groupBy('subject'), plans: plans.sort((a, b) => Number(b.overdueFollowUp || b.goals.overdue > 0) - Number(a.overdueFollowUp || a.goals.overdue > 0) || (a.student?.name ?? '').localeCompare(b.student?.name ?? '')) };
  }

  async getSchoolWideInterventionMonitoring(query: { classId?: string }, userId: string, role: UserRole) {
    if (!ACADEMIC_STAFF_ROLES.includes(role as (typeof ACADEMIC_STAFF_ROLES)[number]) && role !== UserRole.MANAGER) {
      throw new ForbiddenException('Only academic coordinators and administrators can view school-wide intervention monitoring');
    }
    const analytics = await this.getLearningSupportAnalytics({ classId: query.classId }, userId, role);
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    const interventionRows = analytics.plans.flatMap((plan) =>
      (plan.interventions ?? []).map((intervention: {
        id: string; focus: string; strategy: string; status: string;
        startedAt: Date; reviewAt: Date; completedAt?: Date; outcomeNote?: string;
      }) => ({
        id: intervention.id,
        supportPlanId: plan.id,
        student: plan.student,
        class: plan.class,
        subject: plan.subject,
        learningArea: plan.learningArea,
        planStatus: plan.planStatus,
        focus: intervention.focus,
        strategy: intervention.strategy,
        status: intervention.status,
        startedAt: intervention.startedAt,
        reviewAt: intervention.reviewAt,
        completedAt: intervention.completedAt ?? null,
        overdue: ['planned', 'active'].includes(intervention.status) && !!intervention.reviewAt && new Date(intervention.reviewAt) < today && plan.planStatus !== 'closed',
        outcomeNote: intervention.outcomeNote ?? null,
        baseline: plan.baseline,
        latestReassessment: plan.latestReassessment,
        change: plan.change,
        reassessmentCount: plan.reassessmentCount,
        lastDecision: plan.lastDecision,
      })),
    );
    const active = interventionRows.filter((item) => ['planned', 'active'].includes(item.status));
    const overdue = interventionRows.filter((item) => item.overdue);
    const awaitingDecision = analytics.plans.filter((plan) => plan.planStatus === 'under_review');
    const changes = analytics.plans.flatMap((plan) => plan.change === null ? [] : [plan.change]);
    const averageChange = changes.length
      ? Number((changes.reduce((sum, value) => sum + value, 0) / changes.length).toFixed(2))
      : null;
    const reassessedPlans = analytics.plans.filter((plan) => plan.change !== null);
    const effectiveness = {
      improving: reassessedPlans.filter((plan) => plan.change! > 0).length,
      unchanged: reassessedPlans.filter((plan) => plan.change === 0).length,
      declining: reassessedPlans.filter((plan) => plan.change! < 0).length,
      awaitingReassessment: analytics.plans.filter((plan) => !plan.baseline || !plan.latestReassessment).length,
    };
    const attentionQueue = analytics.plans.flatMap((plan) => {
      const reasons: string[] = [];
      if (plan.overdueFollowUp) reasons.push('Follow-up review is overdue');
      if (plan.goals.overdue > 0) reasons.push(`${plan.goals.overdue} measurable goal(s) are overdue`);
      if (plan.change !== null && plan.change < 0) reasons.push('Latest reassessment is below baseline');
      else if (plan.change === 0) reasons.push('Latest reassessment shows no change from baseline');
      if (!reasons.length) return [];
      return [{
        id: plan.id,
        student: plan.student,
        class: plan.class,
        subject: plan.subject,
        learningArea: plan.learningArea,
        planStatus: plan.planStatus,
        reasons,
        followUpAt: plan.followUpAt,
        overdueGoals: plan.overdueGoals,
        baseline: plan.baseline,
        latestReassessment: plan.latestReassessment,
        change: plan.change,
      }];
    }).sort((a, b) => b.reasons.length - a.reasons.length);
    const reassessmentTrend = analytics.plans
      .filter((plan) => plan.baseline && plan.latestReassessment)
      .map((plan) => ({
        supportPlanId: plan.id,
        studentName: plan.student?.name ?? 'Student',
        className: plan.class ? plan.class.className + ' ' + plan.class.section : '—',
        baseline: plan.baseline!.percentage,
        latest: plan.latestReassessment!.percentage,
        change: plan.change,
        reassessmentCount: plan.reassessmentCount,
        assessedAt: plan.latestReassessment!.assessedAt,
      }))
      .sort((a, b) => b.change! - a.change!);
    return {
      summary: {
        supportPlans: analytics.summary.plans,
        activeInterventions: active.length,
        overdueReviews: overdue.length,
        reassessments: analytics.summary.reassessments,
        plansAwaitingDecision: awaitingDecision.length,
        averageImprovement: averageChange,
      },
      interventions: interventionRows.sort((a, b) => Number(b.overdue) - Number(a.overdue) || new Date(a.reviewAt).getTime() - new Date(b.reviewAt).getTime()),
      overdueReviews: overdue,
      awaitingDecision,
      reassessmentTrend,
      effectiveness,
      attentionQueue,
      classGroups: analytics.classes,
    };
  }

}
