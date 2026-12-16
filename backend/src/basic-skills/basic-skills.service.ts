import {
  BadRequestException, ForbiddenException, Injectable, NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types, type FilterQuery } from 'mongoose';
import { ACADEMIC_STAFF_ROLES, UserRole } from '../users/schemas/user.schema.js';
import { Student } from '../students/schemas/student.schema.js';
import { SchoolClass } from '../classes/schemas/class.schema.js';
import { Subject } from '../subjects/schemas/subject.schema.js';
import { Teacher } from '../teachers/schemas/teacher.schema.js';
import { TeacherAssignment } from '../teacher-assignments/schemas/teacher-assignment.schema.js';
import { CreateBasicSkillRecordDto } from './dto/create-basic-skill-record.dto.js';
import { BasicSkillRecord } from './schemas/basic-skill-record.schema.js';

export interface BasicSkillActor {
  userId: string;
  role: UserRole;
}

@Injectable()
export class BasicSkillsService {
  constructor(
    @InjectModel(BasicSkillRecord.name) private readonly recordModel: Model<BasicSkillRecord>,
    @InjectModel(Student.name) private readonly studentModel: Model<Student>,
    @InjectModel(SchoolClass.name) private readonly classModel: Model<SchoolClass>,
    @InjectModel(Subject.name) private readonly subjectModel: Model<Subject>,
    @InjectModel(Teacher.name) private readonly teacherModel: Model<Teacher>,
    @InjectModel(TeacherAssignment.name) private readonly teacherAssignmentModel: Model<TeacherAssignment>,
  ) {}

  async create(dto: CreateBasicSkillRecordDto, actor: BasicSkillActor) {
    this.assertId(dto.studentId, 'student');
    this.assertId(dto.classId, 'class');
    this.assertId(dto.subjectId, 'subject');
    const [student, schoolClass, subject] = await Promise.all([
      this.studentModel.findById(dto.studentId).select('_id').lean(),
      this.classModel.findOne({ _id: dto.classId, isActive: true }).select('_id').lean(),
      this.subjectModel.findOne({
        _id: dto.subjectId, isActive: true, classIds: new Types.ObjectId(dto.classId),
      }).select('_id').lean(),
    ]);
    if (!student) throw new NotFoundException('Student not found');
    if (!schoolClass) throw new NotFoundException('Active class not found');
    if (!subject) throw new BadRequestException('The subject must be active and assigned to the selected class');
    await this.assertClassSubjectAccess(dto.classId, dto.subjectId, actor);

    return this.recordModel.create({
      studentId: new Types.ObjectId(dto.studentId),
      classId: new Types.ObjectId(dto.classId),
      subjectId: new Types.ObjectId(dto.subjectId),
      skillKey: dto.skillKey.trim().toLocaleLowerCase().replace(/\s+/g, '-'),
      skillName: dto.skillName.trim(),
      level: dto.level,
      observedAt: dto.observedAt ? new Date(dto.observedAt) : new Date(),
      evidence: dto.evidence?.trim(),
      nextStep: dto.nextStep?.trim(),
      assessedBy: new Types.ObjectId(actor.userId),
    });
  }

  async findForStudent(studentId: string, actor: BasicSkillActor, subjectId?: string) {
    this.assertId(studentId, 'student');
    if (subjectId) this.assertId(subjectId, 'subject');
    const filter: FilterQuery<BasicSkillRecord> = { studentId: new Types.ObjectId(studentId) };
    if (subjectId) filter.subjectId = new Types.ObjectId(subjectId);

    if (actor.role === UserRole.TEACHER) {
      const teacher = await this.teacherModel.findOne({
        userId: new Types.ObjectId(actor.userId), isActive: true,
      }).select('_id').lean();
      if (!teacher) throw new ForbiddenException('Active teacher profile not found');
      const assignments = await this.teacherAssignmentModel.find({
        teacherId: teacher._id, isActive: true,
        ...(subjectId ? { subjectId: new Types.ObjectId(subjectId) } : {}),
      }).select('classId subjectId').lean();
      if (!assignments.length) return [];
      filter.$or = assignments.map((item) => ({ classId: item.classId, subjectId: item.subjectId }));
    } else if (!ACADEMIC_STAFF_ROLES.includes(actor.role as (typeof ACADEMIC_STAFF_ROLES)[number])) {
      throw new ForbiddenException('You cannot view basic skill records');
    }

    return this.recordModel.find(filter)
      .populate('subjectId', 'code name')
      .populate('classId', 'className section academicYear')
      .populate('assessedBy', 'displayName username')
      .sort({ observedAt: -1, createdAt: -1 })
      .lean();
  }

  private async assertClassSubjectAccess(classId: string, subjectId: string, actor: BasicSkillActor) {
    if (ACADEMIC_STAFF_ROLES.includes(actor.role as (typeof ACADEMIC_STAFF_ROLES)[number])) return;
    if (actor.role !== UserRole.TEACHER) throw new ForbiddenException('You cannot assess basic learning skills');
    const teacher = await this.teacherModel.findOne({
      userId: new Types.ObjectId(actor.userId), isActive: true,
    }).select('_id').lean();
    if (!teacher) throw new ForbiddenException('Active teacher profile not found');
    const assigned = await this.teacherAssignmentModel.exists({
      teacherId: teacher._id, classId: new Types.ObjectId(classId),
      subjectId: new Types.ObjectId(subjectId), isActive: true,
    });
    if (!assigned) throw new ForbiddenException('You are not assigned to this class and subject');
  }

  private assertId(value: string, label: string) {
    if (!Types.ObjectId.isValid(value)) throw new BadRequestException(`Invalid ${label} ID format`);
  }
}
