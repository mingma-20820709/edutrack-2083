import {
  BadRequestException, ForbiddenException, Injectable, NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ACADEMIC_STAFF_ROLES, UserRole } from '../users/schemas/user.schema.js';
import { Student } from '../students/schemas/student.schema.js';
import { SchoolClass } from '../classes/schemas/class.schema.js';
import { Teacher } from '../teachers/schemas/teacher.schema.js';
import { TeacherAssignment } from '../teacher-assignments/schemas/teacher-assignment.schema.js';
import { CreateHandwritingAssessmentDto } from './dto/create-handwriting-assessment.dto.js';
import { HandwritingAssessment } from './schemas/handwriting-assessment.schema.js';

export interface HandwritingActor {
  userId: string;
  role: UserRole;
}

@Injectable()
export class HandwritingService {
  constructor(
    @InjectModel(HandwritingAssessment.name)
    private readonly assessmentModel: Model<HandwritingAssessment>,
    @InjectModel(Student.name)
    private readonly studentModel: Model<Student>,
    @InjectModel(SchoolClass.name)
    private readonly classModel: Model<SchoolClass>,
    @InjectModel(Teacher.name)
    private readonly teacherModel: Model<Teacher>,
    @InjectModel(TeacherAssignment.name)
    private readonly teacherAssignmentModel: Model<TeacherAssignment>,
  ) {}

  async create(dto: CreateHandwritingAssessmentDto, actor: HandwritingActor) {
    this.assertId(dto.studentId, 'student');
    this.assertId(dto.classId, 'class');
    const [student, schoolClass] = await Promise.all([
      this.studentModel.findById(dto.studentId).select('_id').lean(),
      this.classModel.findOne({ _id: dto.classId, isActive: true }).select('_id').lean(),
    ]);
    if (!student) throw new NotFoundException('Student not found');
    if (!schoolClass) throw new NotFoundException('Active class not found');
    await this.assertClassAccess(dto.classId, actor);

    return this.assessmentModel.create({
      studentId: new Types.ObjectId(dto.studentId),
      classId: new Types.ObjectId(dto.classId),
      criteria: dto.criteria,
      overallLevel: dto.overallLevel,
      assessedAt: dto.assessedAt ? new Date(dto.assessedAt) : new Date(),
      remarks: dto.remarks?.trim(),
      improvementGoal: dto.improvementGoal?.trim(),
      assessedBy: new Types.ObjectId(actor.userId),
    });
  }

  async findForStudent(studentId: string, actor: HandwritingActor, classId?: string) {
    this.assertId(studentId, 'student');
    if (classId) this.assertId(classId, 'class');

    const filter: Record<string, unknown> = {
      studentId: new Types.ObjectId(studentId),
    };
    if (classId) filter.classId = new Types.ObjectId(classId);

    if (actor.role === UserRole.TEACHER) {
      const teacher = await this.teacherModel.findOne({
        userId: new Types.ObjectId(actor.userId),
        isActive: true,
      }).select('_id').lean();
      if (!teacher) throw new ForbiddenException('Active teacher profile not found');

      const assignments = await this.teacherAssignmentModel.find({
        teacherId: teacher._id,
        isActive: true,
        ...(classId ? { classId: new Types.ObjectId(classId) } : {}),
      }).select('classId').lean();
      if (!assignments.length) return [];
      filter.classId = { $in: assignments.map((assignment) => assignment.classId) };
    } else if (!ACADEMIC_STAFF_ROLES.includes(actor.role as (typeof ACADEMIC_STAFF_ROLES)[number])) {
      throw new ForbiddenException('You cannot view handwriting assessments');
    }

    return this.assessmentModel.find(filter as never)
      .populate('classId', 'className section academicYear')
      .populate('assessedBy', 'displayName username')
      .sort({ assessedAt: -1, createdAt: -1 })
      .lean();
  }

  private async assertClassAccess(classId: string, actor: HandwritingActor) {
    if (ACADEMIC_STAFF_ROLES.includes(actor.role as (typeof ACADEMIC_STAFF_ROLES)[number])) return;
    if (actor.role !== UserRole.TEACHER) {
      throw new ForbiddenException('You cannot assess handwriting');
    }

    const teacher = await this.teacherModel.findOne({
      userId: new Types.ObjectId(actor.userId),
      isActive: true,
    }).select('_id').lean();
    if (!teacher) throw new ForbiddenException('Active teacher profile not found');

    const assigned = await this.teacherAssignmentModel.exists({
      teacherId: teacher._id,
      classId: new Types.ObjectId(classId),
      isActive: true,
    });
    if (!assigned) throw new ForbiddenException('You are not assigned to this class');
  }

  private assertId(value: string, label: string) {
    if (!Types.ObjectId.isValid(value)) {
      throw new BadRequestException(`Invalid ${label} ID format`);
    }
  }
}
