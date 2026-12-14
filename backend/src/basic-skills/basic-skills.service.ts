import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ACADEMIC_STAFF_ROLES, UserRole } from '../users/schemas/user.schema.js';
import { Student, StudentStatus } from '../students/schemas/student.schema.js';
import { Teacher } from '../teachers/schemas/teacher.schema.js';
import { TeacherAssignment } from '../teacher-assignments/schemas/teacher-assignment.schema.js';
import { BasicSkillObservation } from './schemas/basic-skill-observation.schema.js';
import { CreateBasicSkillObservationDto } from './dto/create-basic-skill-observation.dto.js';
@Injectable()
export class BasicSkillsService {
  constructor(@InjectModel(BasicSkillObservation.name) private readonly observationModel: Model<BasicSkillObservation>, @InjectModel(Student.name) private readonly studentModel: Model<Student>, @InjectModel(Teacher.name) private readonly teacherModel: Model<Teacher>, @InjectModel(TeacherAssignment.name) private readonly teacherAssignmentModel: Model<TeacherAssignment>) {}
  async create(studentId: string, dto: CreateBasicSkillObservationDto, userId: string, role: UserRole) {
    const student = await this.authorizeStudent(studentId, userId, role, dto.subjectId);
    if (dto.topicId && !dto.subjectId) throw new BadRequestException('A topic observation must include its subject');
    return this.observationModel.create({ studentId: student._id, skillCode: dto.skillCode, level: dto.level, subjectId: dto.subjectId ? new Types.ObjectId(dto.subjectId) : undefined, topicId: dto.topicId ? new Types.ObjectId(dto.topicId) : undefined, observedAt: new Date(dto.observedAt), observedBy: new Types.ObjectId(userId), evidence: dto.evidence?.trim(), nextStep: dto.nextStep?.trim() });
  }
  async history(studentId: string, userId: string, role: UserRole, skillCode?: string) {
    const student = await this.authorizeStudent(studentId, userId, role);
    const filter: Record<string, unknown> = { studentId: new Types.ObjectId(studentId), ...(skillCode ? { skillCode } : {}) };
    if (role === UserRole.TEACHER && student.currentClassId) {
      const teacher = await this.teacherModel.findOne({ userId: new Types.ObjectId(userId), isActive: true }).select('_id').lean();
      const allocations = teacher ? await this.teacherAssignmentModel.find({ teacherId: teacher._id, classId: student.currentClassId, isActive: true }).select('subjectId').lean() : [];
      filter.$or = [{ subjectId: { $in: allocations.map((item) => item.subjectId) } }, { subjectId: { $exists: false } }];
    }
    return this.observationModel.find(filter).populate('subjectId', 'code name').populate('topicId', 'title').populate('observedBy', 'displayName username').sort({ observedAt: -1, _id: -1 }).limit(200).lean();
  }
  private async authorizeStudent(studentId: string, userId: string, role: UserRole, subjectId?: string) {
    if (!Types.ObjectId.isValid(studentId)) throw new BadRequestException('Invalid student ID');
    const student = await this.studentModel.findById(studentId).select('_id currentClassId status').lean();
    if (!student || student.status !== StudentStatus.ACTIVE) throw new NotFoundException('Active student not found');
    if ((ACADEMIC_STAFF_ROLES as readonly UserRole[]).includes(role)) return student;
    if (role !== UserRole.TEACHER || !student.currentClassId) throw new ForbiddenException('You cannot access this student record');
    const teacher = await this.teacherModel.findOne({ userId: new Types.ObjectId(userId), isActive: true }).select('_id').lean();
    if (!teacher || !(await this.teacherAssignmentModel.exists({ teacherId: teacher._id, classId: student.currentClassId, isActive: true, ...(subjectId ? { subjectId: new Types.ObjectId(subjectId) } : {}) }))) throw new ForbiddenException('You are not assigned to this student’s class and subject');
    return student;
  }
}