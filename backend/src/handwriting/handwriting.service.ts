import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ACADEMIC_STAFF_ROLES, UserRole } from '../users/schemas/user.schema.js';
import { Student, StudentStatus } from '../students/schemas/student.schema.js';
import { Teacher } from '../teachers/schemas/teacher.schema.js';
import { TeacherAssignment } from '../teacher-assignments/schemas/teacher-assignment.schema.js';
import { HandwritingObservation } from './schemas/handwriting-observation.schema.js';
import { CreateHandwritingObservationDto } from './dto/create-handwriting-observation.dto.js';
@Injectable()
export class HandwritingService {
  constructor(@InjectModel(HandwritingObservation.name) private readonly observationModel: Model<HandwritingObservation>, @InjectModel(Student.name) private readonly studentModel: Model<Student>, @InjectModel(Teacher.name) private readonly teacherModel: Model<Teacher>, @InjectModel(TeacherAssignment.name) private readonly teacherAssignmentModel: Model<TeacherAssignment>) {}
  async create(studentId: string, dto: CreateHandwritingObservationDto, userId: string, role: UserRole) {
    const student = await this.authorizeStudent(studentId, userId, role);
    return this.observationModel.create({ studentId: student._id, score: dto.score, criteria: dto.criteria, observedAt: new Date(dto.observedAt), observedBy: new Types.ObjectId(userId), strengths: dto.strengths ?? [], focusAreas: dto.focusAreas ?? [], remarks: dto.remarks?.trim(), practiceSuggestion: dto.practiceSuggestion?.trim() });
  }
  async history(studentId: string, userId: string, role: UserRole) {
    await this.authorizeStudent(studentId, userId, role);
    const records = await this.observationModel.find({ studentId: new Types.ObjectId(studentId) }).populate('observedBy', 'displayName username').sort({ observedAt: -1, _id: -1 }).limit(200).lean();
    const scores = records.map((record) => record.score);
    return { records, trend: scores.length < 2 ? 'insufficient_data' : scores[0] > scores[scores.length - 1] ? 'improving' : scores[0] < scores[scores.length - 1] ? 'declining' : 'stable', latestScore: scores[0] ?? null, observationCount: records.length };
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