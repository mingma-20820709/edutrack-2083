import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types, type FilterQuery } from 'mongoose';
import { ACADEMIC_STAFF_ROLES, UserRole } from '../users/schemas/user.schema.js';
import { Teacher } from '../teachers/schemas/teacher.schema.js';
import { TeacherAssignment } from '../teacher-assignments/schemas/teacher-assignment.schema.js';
import { StudentWeakness, WeaknessStatus } from './schemas/student-weakness.schema.js';

export interface WeaknessActor {
  userId: string;
  role: UserRole;
}

export interface RecordWeaknessesInput {
  studentId: Types.ObjectId;
  classId: Types.ObjectId;
  subjectId: Types.ObjectId;
  topicId?: Types.ObjectId;
  evaluationId: Types.ObjectId;
  evaluatedBy: Types.ObjectId;
  tags: string[];
}

@Injectable()
export class WeaknessesService {
  constructor(
    @InjectModel(StudentWeakness.name)
    private readonly weaknessModel: Model<StudentWeakness>,
    @InjectModel(Teacher.name)
    private readonly teacherModel: Model<Teacher>,
    @InjectModel(TeacherAssignment.name)
    private readonly teacherAssignmentModel: Model<TeacherAssignment>,
  ) {}

  async recordEvaluation(input: RecordWeaknessesInput) {
    const now = new Date();
    const tags = [...new Set(input.tags.map((tag) => tag.trim()).filter(Boolean))];
    if (tags.length === 0) return [];

    const operations = tags.map((displayTag) => ({
      updateOne: {
        filter: {
          studentId: input.studentId,
          classId: input.classId,
          subjectId: input.subjectId,
          topicId: input.topicId ?? null,
          tag: displayTag.toLocaleLowerCase(),
        },
        update: {
          $set: {
            displayTag,
            lastObservedAt: now,
            status: WeaknessStatus.ACTIVE,
            resolvedAt: null,
            lastUpdatedBy: input.evaluatedBy,
          },
          $setOnInsert: {
            firstObservedAt: now,
          },
          $inc: { occurrenceCount: 1 },
          $addToSet: { evaluationIds: input.evaluationId },
        },
        upsert: true,
      },
    }));
    await this.weaknessModel.bulkWrite(operations);
    return this.weaknessModel.find({
      studentId: input.studentId,
      classId: input.classId,
      subjectId: input.subjectId,
      tag: { $in: tags.map((tag) => tag.toLocaleLowerCase()) },
    }).lean();
  }

  async findForStudent(studentId: string, actor: WeaknessActor) {
    if (!Types.ObjectId.isValid(studentId)) {
      throw new BadRequestException('Invalid student ID format');
    }

    const filter: FilterQuery<StudentWeakness> = {
      studentId: new Types.ObjectId(studentId),
    };

    if (actor.role === UserRole.TEACHER) {
      const teacher = await this.teacherModel.findOne({
        userId: new Types.ObjectId(actor.userId),
        isActive: true,
      }).select('_id').lean();
      if (!teacher) throw new ForbiddenException('Active teacher profile not found');

      const assignments = await this.teacherAssignmentModel.find({
        teacherId: teacher._id,
        isActive: true,
      }).select('classId subjectId').lean();
      if (assignments.length === 0) return [];
      filter.$or = assignments.map((item) => ({
        classId: item.classId,
        subjectId: item.subjectId,
      }));
    } else if (!ACADEMIC_STAFF_ROLES.includes(actor.role as (typeof ACADEMIC_STAFF_ROLES)[number])) {
      throw new ForbiddenException('You cannot view student learning weaknesses');
    }

    return this.weaknessModel.find(filter)
      .populate('subjectId', 'code name')
      .populate('topicId', 'title chapterNumber')
      .populate('classId', 'className section academicYear')
      .sort({ status: 1, occurrenceCount: -1, lastObservedAt: -1 })
      .lean();
  }

  async updateStatus(
    id: string,
    status: WeaknessStatus,
    actor: WeaknessActor,
  ) {
    if (!Types.ObjectId.isValid(id)) throw new BadRequestException('Invalid weakness ID format');
    const weakness = await this.weaknessModel.findById(id);
    if (!weakness) throw new NotFoundException('Student weakness not found');

    if (actor.role === UserRole.TEACHER) {
      const teacher = await this.teacherModel.findOne({
        userId: new Types.ObjectId(actor.userId),
        isActive: true,
      }).select('_id').lean();
      if (!teacher) throw new ForbiddenException('Active teacher profile not found');
      const allowed = await this.teacherAssignmentModel.exists({
        teacherId: teacher._id,
        classId: weakness.classId,
        subjectId: weakness.subjectId,
        isActive: true,
      });
      if (!allowed) throw new ForbiddenException('You are not assigned to this class and subject');
    } else if (!ACADEMIC_STAFF_ROLES.includes(actor.role as (typeof ACADEMIC_STAFF_ROLES)[number])) {
      throw new ForbiddenException('You cannot update student learning weaknesses');
    }

    weakness.status = status;
    weakness.resolvedAt = status === WeaknessStatus.RESOLVED ? new Date() : undefined;
    return weakness.save();
  }
}
