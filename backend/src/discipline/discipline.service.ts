import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ACADEMIC_STAFF_ROLES, UserRole } from '../users/schemas/user.schema.js';
import { Student, StudentStatus } from '../students/schemas/student.schema.js';
import { Teacher } from '../teachers/schemas/teacher.schema.js';
import { TeacherAssignment } from '../teacher-assignments/schemas/teacher-assignment.schema.js';
import { DisciplineObservation } from './schemas/discipline-observation.schema.js';
import { CreateDisciplineObservationDto } from './dto/create-discipline-observation.dto.js';
@Injectable()
export class DisciplineService {
  constructor(@InjectModel(DisciplineObservation.name) private readonly observationModel: Model<DisciplineObservation>, @InjectModel(Student.name) private readonly studentModel: Model<Student>, @InjectModel(Teacher.name) private readonly teacherModel: Model<Teacher>, @InjectModel(TeacherAssignment.name) private readonly teacherAssignmentModel: Model<TeacherAssignment>) {}
  async create(studentId: string, dto: CreateDisciplineObservationDto, userId: string, role: UserRole) {
    const student = await this.authorizeStudent(studentId, userId, role);
    return this.observationModel.create({ studentId: student._id, category: dto.category, tone: dto.tone, observedAt: new Date(dto.observedAt), observedBy: new Types.ObjectId(userId), observation: dto.observation.trim(), followUp: dto.followUp?.trim(), context: dto.context?.trim() });
  }
  async history(studentId: string, userId: string, role: UserRole, from?: string, to?: string) {
    await this.authorizeStudent(studentId, userId, role);
    const filter: Record<string, unknown> = { studentId: new Types.ObjectId(studentId) };
    if (from || to) { const observedAt: Record<string, Date> = {}; if (from) { const d = new Date(from); if (Number.isNaN(d.getTime())) throw new BadRequestException('Invalid from date'); observedAt.$gte = d; } if (to) { const d = new Date(to); if (Number.isNaN(d.getTime())) throw new BadRequestException('Invalid to date'); observedAt.$lte = d; } filter.observedAt = observedAt; }
    return this.observationModel.find(filter).populate('observedBy', 'displayName username').sort({ observedAt: -1, _id: -1 }).limit(200).lean();
  }
  private async authorizeStudent(studentId: string, userId: string, role: UserRole) {
    if (!Types.ObjectId.isValid(studentId)) throw new BadRequestException('Invalid student ID');
    const student = await this.studentModel.findById(studentId).select('_id currentClassId status').lean();
    if (!student || student.status !== StudentStatus.ACTIVE) throw new NotFoundException('Active student not found');
    if ((ACADEMIC_STAFF_ROLES as readonly UserRole[]).includes(role)) return student;
    if (role !== UserRole.TEACHER || !student.currentClassId) throw new ForbiddenException('You cannot access this student record');
    const teacher = await this.teacherModel.findOne({ userId: new Types.ObjectId(userId), isActive: true }).select('_id').lean();
    if (!teacher || !(await this.teacherAssignmentModel.exists({ teacherId: teacher._id, classId: student.currentClassId, isActive: true }))) throw new ForbiddenException('You are not assigned to this student’s class');
    return student;
  }
}