import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ACADEMIC_STAFF_ROLES, UserRole } from '../users/schemas/user.schema.js';
import { Student, StudentStatus } from '../students/schemas/student.schema.js';
import { SchoolClass } from '../classes/schemas/class.schema.js';
import { Teacher } from '../teachers/schemas/teacher.schema.js';
import { TeacherAssignment } from '../teacher-assignments/schemas/teacher-assignment.schema.js';
import { CreateDisciplineObservationDto } from './dto/create-discipline-observation.dto.js';
import { UpdateDisciplineFollowUpDto } from './dto/update-discipline-follow-up.dto.js';
import { DisciplineObservation } from './schemas/discipline-observation.schema.js';

export interface DisciplineActor { userId: string; role: UserRole; }

@Injectable()
export class DisciplineService {
  constructor(
    @InjectModel(DisciplineObservation.name) private readonly observationModel: Model<DisciplineObservation>,
    @InjectModel(Student.name) private readonly studentModel: Model<Student>,
    @InjectModel(SchoolClass.name) private readonly classModel: Model<SchoolClass>,
    @InjectModel(Teacher.name) private readonly teacherModel: Model<Teacher>,
    @InjectModel(TeacherAssignment.name) private readonly teacherAssignmentModel: Model<TeacherAssignment>,
  ) {}

  async create(dto: CreateDisciplineObservationDto, actor: DisciplineActor) {
    this.assertId(dto.studentId, 'student');
    this.assertId(dto.classId, 'class');
    const [student, schoolClass] = await Promise.all([
      this.studentModel.findOne({ _id: new Types.ObjectId(dto.studentId), currentClassId: new Types.ObjectId(dto.classId), status: StudentStatus.ACTIVE }).select('_id').lean(),
      this.classModel.findOne({ _id: new Types.ObjectId(dto.classId), isActive: true }).select('_id').lean(),
    ]);
    if (!student) throw new NotFoundException('Active student was not found in the selected class');
    if (!schoolClass) throw new NotFoundException('Active class not found');
    await this.assertClassAccess(dto.classId, actor);
    const observedAt = dto.observedAt ? new Date(dto.observedAt) : new Date();
    if (Number.isNaN(observedAt.getTime())) throw new BadRequestException('Observation date is invalid');
    return this.observationModel.create({
      studentId: new Types.ObjectId(dto.studentId),
      classId: new Types.ObjectId(dto.classId),
      category: dto.category.trim(),
      observation: dto.observation.trim(),
      positive: dto.positive ?? false,
      observedAt,
      recordedBy: new Types.ObjectId(actor.userId),
    });
  }

  async findForStudent(studentId: string, actor: DisciplineActor, classId?: string) {
    this.assertId(studentId, 'student');
    const filter: Record<string, unknown> = { studentId: new Types.ObjectId(studentId) };
    if (classId) {
      this.assertId(classId, 'class');
      filter.classId = new Types.ObjectId(classId);
      await this.assertClassAccess(classId, actor);
    } else if (!this.isAcademicStaff(actor.role)) {
      const assignments = await this.getTeacherAssignments(actor.userId);
      if (!assignments.length) return [];
      filter.classId = { $in: assignments.map((item) => item.classId) };
    } else if (!this.isAcademicStaff(actor.role)) {
      throw new ForbiddenException('You cannot view discipline observations');
    }
    return this.observationModel.find(filter as never)
      .populate('classId', 'className section')
      .populate('recordedBy', 'displayName username')
      .populate('reviewedBy', 'displayName username')
      .sort({ observedAt: -1, createdAt: -1 }).lean();
  }

  async findForClassDate(classId: string, date: string, actor: DisciplineActor) {
    this.assertId(classId, 'class');
    const start = this.parseDate(date);
    const end = new Date(start.getTime() + 86400000);
    await this.assertClassAccess(classId, actor);
    return this.observationModel.find({
      classId: new Types.ObjectId(classId),
      observedAt: { $gte: start, $lt: end },
    }).populate('studentId', 'admissionNumber firstName middleName lastName rollNumber')
      .populate('recordedBy', 'displayName username')
      .sort({ observedAt: 1 }).lean();
  }

  async updateFollowUp(id: string, dto: UpdateDisciplineFollowUpDto, actor: DisciplineActor) {
    this.assertId(id, 'observation');
    const record = await this.observationModel.findById(id).lean();
    if (!record) throw new NotFoundException('Discipline observation not found');
    if (!this.isAcademicStaff(actor.role) && record.recordedBy.toString() !== actor.userId) {
      throw new ForbiddenException('Only the original recorder or academic staff can update this follow-up');
    }
    return this.observationModel.findByIdAndUpdate(id, {
      $set: {
        followUpStatus: dto.followUpStatus,
        followUpNote: dto.followUpNote?.trim() || undefined,
        reviewedBy: new Types.ObjectId(actor.userId),
        reviewedAt: new Date(),
      },
    }, { new: true, runValidators: true })
      .populate('studentId', 'admissionNumber firstName middleName lastName')
      .populate('reviewedBy', 'displayName username').lean();
  }

  private async assertClassAccess(classId: string, actor: DisciplineActor) {
    if (this.isAcademicStaff(actor.role)) return;
    if (actor.role !== UserRole.TEACHER) throw new ForbiddenException('You cannot record or view discipline observations');
    const assignments = await this.getTeacherAssignments(actor.userId);
    if (!assignments.some((item) => item.classId.toString() === classId)) {
      throw new ForbiddenException('You are not assigned to this class');
    }
  }

  private async getTeacherAssignments(userId: string) {
    const teacher = await this.teacherModel.findOne({ userId: new Types.ObjectId(userId), isActive: true }).select('_id').lean();
    if (!teacher) throw new ForbiddenException('Active teacher profile not found');
    return this.teacherAssignmentModel.find({ teacherId: teacher._id, isActive: true }).select('classId').lean();
  }

  private isAcademicStaff(role: UserRole) {
    return ACADEMIC_STAFF_ROLES.includes(role as (typeof ACADEMIC_STAFF_ROLES)[number]);
  }

  private parseDate(value: string) {
    if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(value)) throw new BadRequestException('Date must use YYYY-MM-DD format');
    const parsed = new Date(value + 'T00:00:00.000Z');
    if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
      throw new BadRequestException('Date is invalid');
    }
    return parsed;
  }

  private assertId(value: string, label: string) {
    if (!Types.ObjectId.isValid(value)) throw new BadRequestException(`Invalid ${label} ID`);
  }
}
