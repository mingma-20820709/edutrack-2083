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

  async ensureDefaultCategories(schoolId: string) {
    const school = new Types.ObjectId(schoolId);
    for (let i = 0; i < DEFAULT_CATEGORIES.length; i++) {
      const item = DEFAULT_CATEGORIES[i];
      const parent = await this.categoryModel.findOneAndUpdate(
        { schoolId: school, slug: item.slug },
        { $setOnInsert: { schoolId: school, name: item.name, slug: item.slug, isSystem: true, isActive: true, sortOrder: i } },
        { upsert: true, new: true, setDefaultsOnInsert: true },
      );
      if (!parent) throw new BadRequestException('Could not initialize GK category');
      for (let j = 0; j < item.children.length; j++) {
        const name = item.children[j];
        const slug = `${item.slug}-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
        await this.categoryModel.updateOne(
          { schoolId: school, slug },
          { $setOnInsert: { schoolId: school, name, slug, parentId: parent._id, isSystem: true, isActive: true, sortOrder: j } },
          { upsert: true, setDefaultsOnInsert: true },
        );
      }
    }
  }

  async categories(schoolId: string) {
    await this.ensureDefaultCategories(schoolId);
    return this.categoryModel.find({ schoolId: new Types.ObjectId(schoolId), isActive: true }).sort({ parentId: 1, sortOrder: 1, name: 1 }).lean();
  }

  async create(dto: CreateGkQuestionDto, userId: string, schoolId: string, role: UserRole) {
    await this.assertCategory(dto.categoryId, dto.subcategoryId, schoolId);
    if (role === UserRole.TEACHER && dto.status === 'approved') {
      throw new ForbiddenException('Teachers cannot publish GK questions directly');
    }
    const options = dto.options ?? [];
    if (['mcq', 'multiple_choice', 'true_false'].includes(dto.type) && (!options.length || !options.some((option) => option.isCorrect))) {
      throw new BadRequestException('Choice questions need options and at least one correct option');
    }
    return new this.questionModel({
      ...dto,
      schoolId: new Types.ObjectId(schoolId),
      categoryId: new Types.ObjectId(dto.categoryId),
      subcategoryId: dto.subcategoryId ? new Types.ObjectId(dto.subcategoryId) : undefined,
      createdBy: new Types.ObjectId(userId),
      status: role === UserRole.TEACHER ? 'pending' : (dto.status ?? 'draft'),
    }).save();
  }

  async findAll(schoolId: string, query: QueryGkQuestionsDto) {
    const filter: Record<string, unknown> = { schoolId: new Types.ObjectId(schoolId) };
    if (query.categoryId) filter.categoryId = new Types.ObjectId(query.categoryId);
    if (query.subcategoryId) filter.subcategoryId = new Types.ObjectId(query.subcategoryId);
    if (query.difficulty) filter.difficulty = query.difficulty;
    if (query.language) filter.language = query.language;
    if (query.type) filter.type = query.type;
    if (query.status) filter.status = query.status;
    if (query.search?.trim()) {
      const escaped = query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [{ text: { $regex: escaped, $options: 'i' } }, { textNepali: { $regex: escaped, $options: 'i' } }];
    }
    const page = Math.max(query.page || 1, 1);
    const limit = Math.min(Math.max(query.limit || 20, 1), 100);
    const skip = (page - 1) * limit;
    const [data, total] = await Promise.all([
      this.questionModel.find(filter).sort({ createdAt: -1, _id: -1 }).skip(skip).limit(limit).populate('categoryId', 'name nameNepali slug').populate('subcategoryId', 'name nameNepali slug').populate('createdBy', 'displayName username').lean(),
      this.questionModel.countDocuments(filter),
    ]);
    return { data, pagination: { total, page, limit, totalPages: Math.ceil(total / limit), hasNextPage: skip + data.length < total, hasPreviousPage: page > 1 } };
  }

  async update(id: string, dto: UpdateGkQuestionDto, userId: string, schoolId: string, role: UserRole) {
    const question = await this.getQuestion(id, schoolId);
    if (role !== UserRole.ADMIN && String(question.createdBy) !== userId) throw new ForbiddenException('You can edit only GK questions you created');
    const categoryId = dto.categoryId ?? String(question.categoryId);
    const subcategoryId = dto.subcategoryId !== undefined ? dto.subcategoryId : (question.subcategoryId ? String(question.subcategoryId) : undefined);
    await this.assertCategory(categoryId, subcategoryId, schoolId);
    Object.assign(question, dto);
    question.categoryId = new Types.ObjectId(categoryId);
    question.subcategoryId = subcategoryId ? new Types.ObjectId(subcategoryId) : undefined;
    if (role === UserRole.TEACHER && dto.status === 'approved') throw new ForbiddenException('Teachers cannot publish GK questions directly');
    return question.save();
  }

  async review(id: string, dto: ReviewGkQuestionDto, reviewerId: string, schoolId: string) {
    const question = await this.getQuestion(id, schoolId);
    question.status = dto.status;
    question.reviewedBy = new Types.ObjectId(reviewerId);
    question.reviewedAt = new Date();
    return question.save();
  }

  async remove(id: string, schoolId: string, userId: string, role: UserRole) {
    const question = await this.getQuestion(id, schoolId);
    if (role !== UserRole.ADMIN && String(question.createdBy) !== userId) throw new ForbiddenException('You can delete only GK questions you created');
    return question.deleteOne();
  }

  private async getQuestion(id: string, schoolId: string) {
    if (!isValidObjectId(id)) throw new BadRequestException('Invalid GK question ID');
    const question = await this.questionModel.findOne({ _id: new Types.ObjectId(id), schoolId: new Types.ObjectId(schoolId) });
    if (!question) throw new NotFoundException('GK question not found');
    return question;
  }

  private async assertCategory(categoryId: string, subcategoryId: string | undefined, schoolId: string) {
    if (!isValidObjectId(categoryId)) throw new BadRequestException('Invalid GK category');
    const parent = await this.categoryModel.findOne({ _id: new Types.ObjectId(categoryId), schoolId: new Types.ObjectId(schoolId), isActive: true });
    if (!parent || parent.parentId) throw new BadRequestException('Select an active top-level GK category');
    if (subcategoryId) {
      if (!isValidObjectId(subcategoryId)) throw new BadRequestException('Invalid GK subcategory');
      const child = await this.categoryModel.findOne({ _id: new Types.ObjectId(subcategoryId), schoolId: new Types.ObjectId(schoolId), parentId: parent._id, isActive: true });
      if (!child) throw new BadRequestException('Subcategory does not belong to the selected GK category');
    }
  }
}
