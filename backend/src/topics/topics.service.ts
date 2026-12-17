import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Subject } from '../subjects/schemas/subject.schema.js';
import { Teacher } from '../teachers/schemas/teacher.schema.js';
import { TeacherAssignment } from '../teacher-assignments/schemas/teacher-assignment.schema.js';
import { UserRole, TEACHING_STAFF_ROLES } from '../users/schemas/user.schema.js';
import { CreateTopicDto } from './dto/create-topic.dto.js';
import { QueryTopicsDto } from './dto/query-topics.dto.js';
import { UpdateTopicDto } from './dto/update-topic.dto.js';
import { Topic } from './schemas/topic.schema.js';

export interface TopicActor { userId: string; role: UserRole }

@Injectable()
export class TopicsService {
  constructor(
    @InjectModel(Topic.name) private readonly topicModel: Model<Topic>,
    @InjectModel(Subject.name) private readonly subjectModel: Model<Subject>,
    @InjectModel(Teacher.name) private readonly teacherModel: Model<Teacher>,
    @InjectModel(TeacherAssignment.name) private readonly teacherAssignmentModel: Model<TeacherAssignment>,
  ) {}

  async create(dto: CreateTopicDto) {
    await this.assertActiveSubject(dto.subjectId);
    const topic = new this.topicModel({
      ...dto,
      subjectId: new Types.ObjectId(dto.subjectId),
    });
    return topic.save();
  }

  async findAll(query: QueryTopicsDto, actor: TopicActor) {
    if (TEACHING_STAFF_ROLES.includes(actor.role as (typeof TEACHING_STAFF_ROLES)[number])) {
      if (!Types.ObjectId.isValid(actor.userId)) throw new BadRequestException('Invalid user ID');
      if (!query.subjectId) throw new BadRequestException('Select a subject to view its topics');
      const teacher = await this.teacherModel.findOne({
        userId: new Types.ObjectId(actor.userId),
        isActive: true,
      }).select('_id').lean();
      if (!teacher) throw new ForbiddenException('Active teacher profile not found');
      const assignmentFilter: Record<string, unknown> = {
        teacherId: teacher._id,
        subjectId: new Types.ObjectId(query.subjectId),
        isActive: true,
      };
      if (query.classId) assignmentFilter.classId = new Types.ObjectId(query.classId);
      const allowed = await this.teacherAssignmentModel.exists(assignmentFilter as never);
      if (!allowed) throw new ForbiddenException('You are not assigned to this subject and class');
    }
    const filter: Record<string, unknown> = {};
    if (query.subjectId) filter.subjectId = new Types.ObjectId(query.subjectId);
    if (query.isActive !== undefined) filter.isActive = query.isActive;
    else filter.isActive = true;
    const topics = await this.topicModel.find(filter as never)
      .sort({ order: 1, title: 1 })
      .populate('subjectId', 'code name')
      .lean();
    return topics;
  }

  async update(id: string, dto: UpdateTopicDto) {
    const topic = await this.topicModel.findById(this.objectId(id));
    if (!topic) throw new NotFoundException('Topic not found');
    if (dto.subjectId !== undefined) {
      await this.assertActiveSubject(dto.subjectId);
      topic.subjectId = new Types.ObjectId(dto.subjectId);
    }
    if (dto.title !== undefined) topic.title = dto.title.trim();
    if (dto.description !== undefined) topic.description = dto.description.trim();
    if (dto.order !== undefined) topic.order = dto.order;
    if (dto.chapterNumber !== undefined) topic.chapterNumber = dto.chapterNumber.trim();
    return topic.save();
  }

  async deactivate(id: string) {
    const topic = await this.topicModel.findById(this.objectId(id));
    if (!topic) throw new NotFoundException('Topic not found');
    topic.isActive = false;
    return topic.save();
  }

  private async assertActiveSubject(subjectId: string) {
    if (!Types.ObjectId.isValid(subjectId)) throw new BadRequestException('Invalid subject ID');
    const subject = await this.subjectModel.findOne({
      _id: new Types.ObjectId(subjectId),
      isActive: true,
    }).select('_id').lean();
    if (!subject) throw new NotFoundException('Active subject not found');
  }

  private objectId(id: string) {
    if (!Types.ObjectId.isValid(id)) throw new BadRequestException('Invalid topic ID');
    return new Types.ObjectId(id);
  }
}
