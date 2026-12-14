import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ACADEMIC_STAFF_ROLES, UserRole } from '../users/schemas/user.schema.js';
import { Student, StudentStatus } from '../students/schemas/student.schema.js';
import { Teacher } from '../teachers/schemas/teacher.schema.js';
import { TeacherAssignment } from '../teacher-assignments/schemas/teacher-assignment.schema.js';
import { CreateWeaknessDto } from './dto/create-weakness.dto.js';
import { UpdateWeaknessStatusDto } from './dto/update-weakness-status.dto.js';
import { Weakness, WeaknessSourceType, WeaknessStatus } from './schemas/weakness.schema.js';
@Injectable()
export class WeaknessesService {
  constructor(@InjectModel(Weakness.name) private readonly weaknessModel: Model<Weakness>, @InjectModel(Student.name) private readonly studentModel: Model<Student>, @InjectModel(Teacher.name) private readonly teacherModel: Model<Teacher>, @InjectModel(TeacherAssignment.name) private readonly teacherAssignmentModel: Model<TeacherAssignment>) {}
  async create(studentId: string, dto: CreateWeaknessDto, userId: string, role: UserRole) {
    const student = await this.authorizeStudent(studentId, dto.subjectId, userId, role);
    if (dto.topicId && !dto.subjectId) throw new BadRequestException('A topic weakness must include a subject');
    if (dto.sourceType !== WeaknessSourceType.MANUAL && !dto.sourceId) throw new BadRequestException('Source ID is required for assignment-based weaknesses');
    const sourceKey = dto.sourceId ? [studentId, dto.sourceType, dto.sourceId, dto.submissionAttempt ?? 1, dto.questionId ?? 'all', dto.weaknessCode.trim().toLowerCase()].join(':') : undefined;
    const filter = sourceKey ? { sourceKey } : undefined;
    const values = {
      studentId: student._id, subjectId: new Types.ObjectId(dto.subjectId),
      topicId: dto.topicId ? new Types.ObjectId(dto.topicId) : undefined,
      questionId: dto.questionId ? new Types.ObjectId(dto.questionId) : undefined,
      sourceType: dto.sourceType, sourceId: dto.sourceId ? new Types.ObjectId(dto.sourceId) : undefined,
      submissionAttempt: dto.submissionAttempt, weaknessCode: dto.weaknessCode.trim(),
      description: dto.description.trim(), severity: dto.severity, observedAt: new Date(dto.observedAt),
      observedBy: new Types.ObjectId(userId), actionPlan: dto.actionPlan?.trim(), notes: dto.notes?.trim(),
      status: WeaknessStatus.OPEN, statusHistory: [{ status: WeaknessStatus.OPEN, changedAt: new Date(), changedBy: new Types.ObjectId(userId), note: 'Initial observation' }],
      ...(sourceKey ? { sourceKey } : {}),
    };
    if (!filter) return this.weaknessModel.create(values);
    return this.weaknessModel.findOneAndUpdate(filter, { $setOnInsert: values }, { new: true, upsert: true, runValidators: true }).select('+sourceKey');
  }
  async findForStudent(studentId: string, userId: string, role: UserRole, status?: WeaknessStatus) {
    const student = await this.authorizeStudent(studentId, undefined, userId, role);
    const filter: Record<string, unknown> = { studentId: new Types.ObjectId(studentId), ...(status ? { status } : {}) };
    if (role === UserRole.TEACHER && student.currentClassId) {
      const teacher = await this.teacherModel.findOne({ userId: new Types.ObjectId(userId), isActive: true }).select('_id').lean();
      const allocations = teacher ? await this.teacherAssignmentModel.find({ teacherId: teacher._id, classId: student.currentClassId, isActive: true }).select('subjectId').lean() : [];
      filter.subjectId = { $in: allocations.map((item) => item.subjectId) };
    }
    return this.weaknessModel.find(filter).populate('subjectId', 'code name').populate('topicId', 'title').populate('questionId', 'questionText')
      .populate('observedBy', 'displayName username').sort({ observedAt: -1, _id: -1 }).limit(300).lean();
  }
  async updateStatus(id: string, dto: UpdateWeaknessStatusDto, userId: string, role: UserRole) {
    if (!Types.ObjectId.isValid(id)) throw new BadRequestException('Invalid weakness ID');
    const record = await this.weaknessModel.findById(id);
    if (!record) throw new NotFoundException('Weakness record not found');
    await this.authorizeStudent(String(record.studentId), String(record.subjectId), userId, role);
    if (record.status !== dto.status) record.statusHistory.push({ status: dto.status, changedAt: new Date(), changedBy: new Types.ObjectId(userId), note: dto.note?.trim() });
    record.status = dto.status;
    if (dto.actionPlan !== undefined) record.actionPlan = dto.actionPlan.trim();
    if (dto.note !== undefined) record.notes = dto.note.trim();
    return record.save();
  }
  private async authorizeStudent(studentId: string, subjectId: string | undefined, userId: string, role: UserRole) {
    if (!Types.ObjectId.isValid(studentId)) throw new BadRequestException('Invalid student ID');
    const student = await this.studentModel.findById(studentId).select('_id currentClassId status').lean();
    if (!student || student.status !== StudentStatus.ACTIVE) throw new NotFoundException('Active student not found');
    if ((ACADEMIC_STAFF_ROLES as readonly UserRole[]).includes(role)) return student;
    if (role !== UserRole.TEACHER || !student.currentClassId) throw new ForbiddenException('You cannot access this student record');
    const teacher = await this.teacherModel.findOne({ userId: new Types.ObjectId(userId), isActive: true }).select('_id').lean();
    const assigned = teacher && await this.teacherAssignmentModel.exists({ teacherId: teacher._id, classId: student.currentClassId, isActive: true, ...(subjectId ? { subjectId: new Types.ObjectId(subjectId) } : {}) });
    if (!assigned) throw new ForbiddenException('You are not assigned to this student’s class and subject');
    return student;
  }
}
