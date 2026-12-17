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
import { StudentWeakness } from '../weaknesses/schemas/student-weakness.schema.js';
import { DisciplineObservation } from '../discipline/schemas/discipline-observation.schema.js';
import { ClassProgressReportQueryDto, StudentProgressReportQueryDto } from './dto/student-progress-report.dto.js';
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
      this.assignmentModel.find(assignmentFilter as never).select('kind title subjectId topicId assignedAt sessionDate dueAt totalMarks').populate('subjectId', 'name code').populate('topicId', 'name title').sort({ assignedAt: 1 }).lean(),
      this.basicSkillModel.find({ studentId: studentObjectId, classId, observedAt: dateRange, ...(filterSubject ? { subjectId: filterSubject } : {}) } as never).populate('subjectId', 'name code').sort({ observedAt: 1 }).lean(),
      this.handwritingModel.find({ studentId: studentObjectId, classId, assessedAt: dateRange }).sort({ assessedAt: 1 }).lean(),
      this.weaknessModel.find({ studentId: studentObjectId, classId, lastObservedAt: dateRange, ...(filterSubject ? { subjectId: filterSubject } : {}) } as never).populate('subjectId', 'name code').sort({ lastObservedAt: 1 }).lean(),
      this.attendanceModel.find({ classId, dateKey: { $gte: query.from, $lte: query.to } }).select('dateKey entries').sort({ dateKey: 1 }).lean(),
      this.disciplineModel.find({ studentId: studentObjectId, classId, observedAt: dateRange }).sort({ observedAt: 1 }).lean(),
    ]);

    const assignmentIds = assignments.map((item) => item._id);
    const responses = assignmentIds.length
      ? await this.responseModel.find({ studentId: studentObjectId, assignmentId: { $in: assignmentIds } }).select('assignmentId attemptCount attempts lastSubmittedAt status').lean()
      : [];
    const responseByAssignment = new Map(responses.map((item) => [item.assignmentId.toString(), item]));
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
        handwriting: {
          assessments: handwriting.length,
          latest: handwriting.at(-1) ?? null,
          averageLevel: handwriting.length ? Number((handwriting.reduce((sum, item) => sum + item.overallLevel, 0) / handwriting.length).toFixed(2)) : null,
        },
        basicSkills: { observations: basicSkills.length, trends: skillTrends },
        weaknesses: {
          observed: weaknesses.length,
          active: weaknesses.filter((item) => item.status === 'active').length,
          improving: weaknesses.filter((item) => item.status === 'improving').length,
          resolved: weaknesses.filter((item) => item.status === 'resolved').length,
        },
        discipline: disciplineSummary,
      },
      work,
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
}
