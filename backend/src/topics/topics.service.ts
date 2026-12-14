import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types, type QueryFilter } from 'mongoose';
import { Subject } from '../subjects/schemas/subject.schema.js';
import {
  Topic,
  TopicNodeType,
} from './schemas/topic.schema.js';
import { CreateTopicDto } from './dto/create-topic.dto.js';
import { UpdateTopicDto } from './dto/update-topic.dto.js';
import { QueryTopicsDto } from './dto/query-topics.dto.js';

@Injectable()
export class TopicsService {
  constructor(
    @InjectModel(Topic.name)
    private readonly topicModel: Model<Topic>,
    @InjectModel(Subject.name)
    private readonly subjectModel: Model<Subject>,
  ) {}

  async create(dto: CreateTopicDto) {
    const subject = await this.subjectModel.findById(dto.subjectId).lean();
    if (!subject || !subject.isActive) {
      throw new BadRequestException('The selected subject does not exist or is inactive');
    }

    await this.validateParent(dto.parentTopicId, dto.subjectId, dto.nodeType);

    const title = dto.title.trim();
    await this.ensureUniqueTitle(dto.subjectId, dto.parentTopicId, title);

    return this.topicModel.create({
      ...dto,
      title,
      description: dto.description?.trim(),
      parentTopicId: dto.parentTopicId
        ? new Types.ObjectId(dto.parentTopicId)
        : null,
      order: dto.order ?? 1,
      learningObjectives: (dto.learningObjectives ?? []).map((item) => item.trim()).filter(Boolean),
    });
  }

  async findAll(query: QueryTopicsDto) {
    const filter: QueryFilter<Topic> = {};

    if (query.subjectId) filter.subjectId = new Types.ObjectId(query.subjectId);
    if (query.nodeType) filter.nodeType = query.nodeType;
    if (query.isActive !== undefined) filter.isActive = query.isActive;

    if (query.parentTopicId === 'root') {
      filter.parentTopicId = null;
    } else if (query.parentTopicId) {
      if (!Types.ObjectId.isValid(query.parentTopicId)) {
        throw new BadRequestException('Invalid parentTopicId');
      }
      filter.parentTopicId = new Types.ObjectId(query.parentTopicId);
    }

    if (query.search?.trim()) {
      const escaped = query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { title: { $regex: escaped, $options: 'i' } },
        { description: { $regex: escaped, $options: 'i' } },
        { chapterNumber: { $regex: escaped, $options: 'i' } },
      ];
    }

    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const [data, total] = await Promise.all([
      this.topicModel
        .find(filter)
        .populate('subjectId', 'code name')
        .populate('parentTopicId', 'title nodeType')
        .sort({ subjectId: 1, parentTopicId: 1, order: 1, title: 1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      this.topicModel.countDocuments(filter),
    ]);

    return {
      data,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        hasNextPage: page * limit < total,
        hasPreviousPage: page > 1,
      },
    };
  }

  async findTree(subjectId: string, includeInactive = false) {
    this.validateObjectId(subjectId, 'subjectId');
    const subject = await this.subjectModel.findById(subjectId).select('_id code name').lean();
    if (!subject) throw new NotFoundException('Subject not found');

    const filter: QueryFilter<Topic> = { subjectId: new Types.ObjectId(subjectId) };
    if (!includeInactive) filter.isActive = true;

    const nodes = await this.topicModel
      .find(filter)
      .sort({ order: 1, title: 1 })
      .lean();

    const byId = new Map<string, Record<string, unknown> & { children: unknown[] }>();
    for (const node of nodes) {
      byId.set(String(node._id), { ...node, children: [] });
    }

    const roots: Array<Record<string, unknown>> = [];
    for (const node of nodes) {
      const current = byId.get(String(node._id));
      if (!current) continue;
      const parentId = node.parentTopicId ? String(node.parentTopicId) : null;
      const parent = parentId ? byId.get(parentId) : undefined;
      if (parent) parent.children.push(current);
      else roots.push(current);
    }

    return { subject, data: roots };
  }

  async findOne(id: string) {
    this.validateObjectId(id);
    const topic = await this.topicModel
      .findById(id)
      .populate('subjectId', 'code name')
      .populate('parentTopicId', 'title nodeType')
      .lean();

    if (!topic) throw new NotFoundException('Topic not found');
    return topic;
  }

  async update(id: string, dto: UpdateTopicDto) {
    this.validateObjectId(id);
    const topic = await this.topicModel.findById(id);
    if (!topic) throw new NotFoundException('Topic not found');

    const subjectId = dto.subjectId ?? String(topic.subjectId);
    const nodeType = dto.nodeType ?? topic.nodeType;
    const parentTopicId = dto.parentTopicId !== undefined
      ? dto.parentTopicId
      : topic.parentTopicId
        ? String(topic.parentTopicId)
        : undefined;

    if (dto.subjectId) {
      const subject = await this.subjectModel.findById(dto.subjectId).lean();
      if (!subject || !subject.isActive) {
        throw new BadRequestException('The selected subject does not exist or is inactive');
      }
    }

    await this.validateParent(parentTopicId, subjectId, nodeType, id);

    const hasChildren = await this.topicModel.exists({ parentTopicId: topic._id });
    if (hasChildren && dto.subjectId && dto.subjectId !== String(topic.subjectId)) {
      throw new BadRequestException(
        'A curriculum node with children cannot be moved to another subject. Move its children first.',
      );
    }

    if (hasChildren && dto.nodeType && dto.nodeType !== topic.nodeType) {
      const allowedChildType =
        dto.nodeType === TopicNodeType.CHAPTER
          ? TopicNodeType.UNIT
          : dto.nodeType === TopicNodeType.UNIT
            ? TopicNodeType.TOPIC
            : null;
      if (!allowedChildType) {
        throw new BadRequestException(
          'A node with children cannot be changed to a type that cannot contain them',
        );
      }
      const invalidChild = await this.topicModel.exists({
        parentTopicId: topic._id,
        nodeType: { $ne: allowedChildType },
      });
      if (invalidChild) {
        throw new BadRequestException(
          'The new node type is incompatible with one or more existing children',
        );
      }
    }

    const title = dto.title?.trim() ?? topic.title;
    if (
      dto.title !== undefined ||
      dto.subjectId !== undefined ||
      dto.parentTopicId !== undefined
    ) {
      await this.ensureUniqueTitle(subjectId, parentTopicId, title, id);
    }

    if (dto.subjectId !== undefined) topic.subjectId = new Types.ObjectId(dto.subjectId);
    if (dto.parentTopicId !== undefined) {
      topic.parentTopicId = dto.parentTopicId
        ? new Types.ObjectId(dto.parentTopicId)
        : null;
    }
    if (dto.nodeType !== undefined) topic.nodeType = dto.nodeType;
    if (dto.title !== undefined) topic.title = title;
    if (dto.description !== undefined) topic.description = dto.description.trim();
    if (dto.order !== undefined) topic.order = dto.order;
    if (dto.isActive !== undefined) topic.isActive = dto.isActive;
    if (dto.chapterNumber !== undefined) topic.chapterNumber = dto.chapterNumber.trim();
    if (dto.learningObjectives !== undefined) {
      topic.learningObjectives = dto.learningObjectives.map((item) => item.trim()).filter(Boolean);
    }
    if (dto.estimatedPeriods !== undefined) topic.estimatedPeriods = dto.estimatedPeriods;

    return topic.save();
  }

  async deactivate(id: string) {
    this.validateObjectId(id);
    const topic = await this.topicModel.findById(id);
    if (!topic) throw new NotFoundException('Topic not found');
    const activeChild = await this.topicModel.exists({
      parentTopicId: topic._id,
      isActive: true,
    });
    if (activeChild) {
      throw new ConflictException(
        'Deactivate or move the child curriculum nodes before deactivating this node',
      );
    }
    topic.isActive = false;
    await topic.save();
    return { message: 'Topic deactivated', id: String(topic._id) };
  }

  async activate(id: string) {
    this.validateObjectId(id);
    const topic = await this.topicModel.findById(id);
    if (!topic) throw new NotFoundException('Topic not found');
    topic.isActive = true;
    await topic.save();
    return { message: 'Topic activated', id: String(topic._id) };
  }

  private async validateParent(
    parentId: string | null | undefined,
    subjectId: string,
    nodeType: TopicNodeType,
    currentId?: string,
  ) {
    if (!parentId) {
      if (nodeType !== TopicNodeType.CHAPTER) {
        throw new BadRequestException('Top-level curriculum nodes must be chapters');
      }
      return;
    }

    this.validateObjectId(parentId, 'parentTopicId');
    if (currentId && parentId === currentId) {
      throw new BadRequestException('A topic cannot be its own parent');
    }

    const parent = await this.topicModel.findById(parentId).lean();
    if (!parent) throw new BadRequestException('Parent curriculum node not found');
    if (String(parent.subjectId) !== subjectId) {
      throw new BadRequestException('Parent and child must belong to the same subject');
    }
    if (!parent.isActive) {
      throw new BadRequestException('Cannot add a child under an inactive curriculum node');
    }

    const expectedParentType =
      nodeType === TopicNodeType.UNIT
        ? TopicNodeType.CHAPTER
        : nodeType === TopicNodeType.TOPIC
          ? TopicNodeType.UNIT
          : null;

    if (!expectedParentType || parent.nodeType !== expectedParentType) {
      throw new BadRequestException(
        'Curriculum hierarchy must follow Chapter → Unit → Topic',
      );
    }

    if (currentId) {
      let ancestorId: Types.ObjectId | null = parent.parentTopicId ?? null;
      while (ancestorId) {
        if (String(ancestorId) === currentId) {
          throw new BadRequestException('This change would create a curriculum hierarchy cycle');
        }
        const ancestor = await this.topicModel
          .findById(ancestorId)
          .select('parentTopicId')
          .lean();
        ancestorId = ancestor?.parentTopicId ?? null;
      }
    }
  }

  private async ensureUniqueTitle(
    subjectId: string,
    parentId: string | null | undefined,
    title: string,
    excludeId?: string,
  ) {
    const filter: QueryFilter<Topic> = {
      subjectId: new Types.ObjectId(subjectId),
      title: { $regex: '^' + title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$', $options: 'i' },
      parentTopicId: parentId ? new Types.ObjectId(parentId) : null,
    };
    if (excludeId) filter._id = { $ne: new Types.ObjectId(excludeId) };

    if (await this.topicModel.exists(filter)) {
      throw new ConflictException('A curriculum node with this title already exists at this level');
    }
  }

  private validateObjectId(value: string, field = 'id') {
    if (!Types.ObjectId.isValid(value)) {
      throw new BadRequestException(`Invalid ${field} format`);
    }
  }
}
