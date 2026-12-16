import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import { UserRole } from '../users/schemas/user.schema.js';
import { GkCategory } from './schemas/gk-category.schema.js';
import { GkQuestion } from './schemas/gk-question.schema.js';
import { CreateGkQuestionDto, QueryGkQuestionsDto, ReviewGkQuestionDto, UpdateGkQuestionDto } from './dto/gk-question.dto.js';

const DEFAULT_CATEGORIES = [
  { name: 'Nepal GK', slug: 'nepal-gk', children: ['Geography', 'History', 'Politics and Constitution', 'Culture and Heritage', 'Economy'] },
  { name: 'World GK', slug: 'world-gk', children: ['Countries and Capitals', 'Continents and Oceans', 'International Organizations', 'World History'] },
  { name: 'Science GK', slug: 'science-gk', children: ['Physics', 'Chemistry', 'Biology', 'Space and Astronomy', 'Inventions and Discoveries'] },
  { name: 'Sports GK', slug: 'sports-gk', children: ['Cricket', 'Football', 'Olympics', 'Other Sports'] },
  { name: 'Environment GK', slug: 'environment-gk', children: ['Climate and Weather', 'Biodiversity', 'Conservation'] },
  { name: 'Literature GK', slug: 'literature-gk', children: ['Nepali Literature', 'World Literature', 'Language and Authors'] },
  { name: 'Current Affairs', slug: 'current-affairs', children: ['Nepal', 'World', 'Science and Technology', 'Sports'] },
  { name: 'Miscellaneous GK', slug: 'miscellaneous-gk', children: ['General Facts', 'Awards and Records', 'Important Days'] },
];

@Injectable()
export class GkService {
  constructor(
    @InjectModel(GkCategory.name) private readonly categoryModel: Model<GkCategory>,
    @InjectModel(GkQuestion.name) private readonly questionModel: Model<GkQuestion>,
  ) {}

  private assertPlatformAdmin(role: UserRole) {
    if (role !== UserRole.PLATFORM_ADMIN) {
      throw new ForbiddenException('Only the EduTrack platform owner can manage the global GK bank');
    }
  }

  async ensureDefaultCategories() {
    for (let i = 0; i < DEFAULT_CATEGORIES.length; i++) {
      const item = DEFAULT_CATEGORIES[i];
      const parent = await this.categoryModel.findOneAndUpdate(
        { scope: 'global', slug: item.slug },
        { $setOnInsert: { scope: 'global', name: item.name, slug: item.slug, isSystem: true, isActive: true, sortOrder: i } },
        { upsert: true, new: true, setDefaultsOnInsert: true },
      );
      if (!parent) throw new BadRequestException('Could not initialize global GK category');
      for (let j = 0; j < item.children.length; j++) {
        const name = item.children[j];
        const slug = `${item.slug}-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
        await this.categoryModel.updateOne(
          { scope: 'global', slug },
          { $setOnInsert: { scope: 'global', name, slug, parentId: parent._id, isSystem: true, isActive: true, sortOrder: j } },
          { upsert: true, setDefaultsOnInsert: true },
        );
      }
    }
  }

  async categories() {
    await this.ensureDefaultCategories();
    return this.categoryModel.find({ scope: 'global', isActive: true })
      .sort({ parentId: 1, sortOrder: 1, name: 1 }).lean();
  }

  async create(dto: CreateGkQuestionDto, userId: string) {
    await this.assertCategory(dto.categoryId, dto.subcategoryId);
    const options = dto.options ?? [];
    if (['mcq', 'multiple_choice', 'true_false'].includes(dto.type) &&
        (!options.length || !options.some((option) => option.isCorrect))) {
      throw new BadRequestException('Choice questions need options and at least one correct option');
    }
    return new this.questionModel({
      ...dto,
      scope: 'global',
      categoryId: new Types.ObjectId(dto.categoryId),
      subcategoryId: dto.subcategoryId ? new Types.ObjectId(dto.subcategoryId) : undefined,
      createdBy: new Types.ObjectId(userId),
      status: dto.status ?? 'approved',
    }).save();
  }

  async findAll(query: QueryGkQuestionsDto, role: UserRole) {
    const filter: Record<string, unknown> = { scope: 'global' };
    // School users can consume approved global questions only. Draft, pending,
    // rejected and review metadata remain visible only to platform administrators.
    if (role !== UserRole.PLATFORM_ADMIN) filter.status = 'approved';
    else if (query.status) filter.status = query.status;
    if (query.categoryId) filter.categoryId = new Types.ObjectId(query.categoryId);
    if (query.subcategoryId) filter.subcategoryId = new Types.ObjectId(query.subcategoryId);
    if (query.difficulty) filter.difficulty = query.difficulty;
    if (query.language) filter.language = query.language;
    if (query.type) filter.type = query.type;
    if (query.search?.trim()) {
      const escaped = query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [{ text: { $regex: escaped, $options: 'i' } }, { textNepali: { $regex: escaped, $options: 'i' } }];
    }
    const page = Math.max(query.page || 1, 1);
    const limit = Math.min(Math.max(query.limit || 20, 1), 100);
    const skip = (page - 1) * limit;
    const [data, total] = await Promise.all([
      this.questionModel.find(filter).sort({ createdAt: -1, _id: -1 }).skip(skip).limit(limit)
        .populate('categoryId', 'name nameNepali slug')
        .populate('subcategoryId', 'name nameNepali slug')
        .populate('createdBy', 'displayName username').lean(),
      this.questionModel.countDocuments(filter),
    ]);
    return { data, pagination: { total, page, limit, totalPages: Math.ceil(total / limit), hasNextPage: skip + data.length < total, hasPreviousPage: page > 1 } };
  }

  async update(id: string, dto: UpdateGkQuestionDto) {
    const question = await this.getQuestion(id);
    const categoryId = dto.categoryId ?? String(question.categoryId);
    const subcategoryId = dto.subcategoryId !== undefined
      ? dto.subcategoryId
      : (question.subcategoryId ? String(question.subcategoryId) : undefined);
    await this.assertCategory(categoryId, subcategoryId);
    Object.assign(question, dto);
    question.categoryId = new Types.ObjectId(categoryId);
    question.subcategoryId = subcategoryId ? new Types.ObjectId(subcategoryId) : undefined;
    if (['mcq', 'multiple_choice', 'true_false'].includes(question.type) &&
        (!question.options?.length || !question.options.some((option) => option.isCorrect))) {
      throw new BadRequestException('Choice questions need options and at least one correct option');
    }
    return question.save();
  }

  async review(id: string, dto: ReviewGkQuestionDto, reviewerId: string) {
    const question = await this.getQuestion(id);
    question.status = dto.status;
    question.reviewedBy = new Types.ObjectId(reviewerId);
    question.reviewedAt = new Date();
    return question.save();
  }

  async remove(id: string) {
    const question = await this.getQuestion(id);
    return question.deleteOne();
  }

  private async getQuestion(id: string) {
    if (!isValidObjectId(id)) throw new BadRequestException('Invalid GK question ID');
    const question = await this.questionModel.findOne({ _id: new Types.ObjectId(id), scope: 'global' });
    if (!question) throw new NotFoundException('Global GK question not found');
    return question;
  }

  private async assertCategory(categoryId: string, subcategoryId?: string) {
    if (!isValidObjectId(categoryId)) throw new BadRequestException('Invalid GK category');
    const parent = await this.categoryModel.findOne({
      _id: new Types.ObjectId(categoryId), scope: 'global', isActive: true,
    });
    if (!parent || parent.parentId) throw new BadRequestException('Select an active top-level global GK category');
    if (subcategoryId) {
      if (!isValidObjectId(subcategoryId)) throw new BadRequestException('Invalid GK subcategory');
      const child = await this.categoryModel.findOne({
        _id: new Types.ObjectId(subcategoryId), scope: 'global', parentId: parent._id, isActive: true,
      });
      if (!child) throw new BadRequestException('Subcategory does not belong to the selected global GK category');
    }
  }
}
