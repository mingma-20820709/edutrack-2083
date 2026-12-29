import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { CurriculumSource, LearningIndicator, LearningOutcome } from './schemas/learning-activity.schema.js';
import { CreateLearningIndicatorDto, CreateLearningOutcomeDto, UpdateLearningIndicatorDto, UpdateLearningOutcomeDto } from './dto/learning-curriculum-admin.dto.js';

@Injectable()
export class LearningCurriculumAdminService {
  constructor(
    @InjectModel(CurriculumSource.name) private readonly sources: Model<CurriculumSource>,
    @InjectModel(LearningOutcome.name) private readonly outcomes: Model<LearningOutcome>,
    @InjectModel(LearningIndicator.name) private readonly indicators: Model<LearningIndicator>,
  ) {}

  private async source(sourceId: string, sourceCode: string, sourceVersion: string) {
    if (!Types.ObjectId.isValid(sourceId)) throw new BadRequestException('Invalid curriculum source id.');
    const source = await this.sources.findById(sourceId).select({ sourceCode: 1, curriculumVersion: 1, isActive: 1 }).lean().exec();
    if (!source || !source.isActive) throw new BadRequestException('The selected curriculum source does not exist or is inactive.');
    const normalizedCode = sourceCode.trim().toUpperCase();
    if (source.sourceCode !== normalizedCode) throw new BadRequestException('sourceCode does not match the selected curriculum source.');
    const version = sourceVersion.trim();
    if (source.curriculumVersion?.trim() && source.curriculumVersion.trim() !== version) {
      throw new BadRequestException('sourceVersion does not match the selected curriculum source version.');
    }
    return { sourceId: new Types.ObjectId(sourceId), sourceCode: normalizedCode, sourceVersion: version };
  }

  private validateLevel(grade: number, level: string) {
    if ((grade === 0 && level !== 'ECED') || (grade > 0 && level === 'ECED')) {
      throw new BadRequestException('ECED records must use grade 0; BASIC and SECONDARY records must use grades 1–12.');
    }
  }

  async createOutcome(dto: CreateLearningOutcomeDto) {
    this.validateLevel(dto.grade, dto.educationLevel);
    const provenance = await this.source(dto.sourceId, dto.sourceCode, dto.sourceVersion);
    const outcomeCode = String(dto.outcomeCode).trim().toUpperCase();
    try {
      return await this.outcomes.create({
        ...dto, ...provenance, outcomeCode, subjectCode: dto.subjectCode.trim().toUpperCase(),
        isActive: true,
      });
    } catch (error) {
      if ((error as { code?: number }).code === 11000) throw new ConflictException('A learning outcome with this code already exists.');
      throw error;
    }
  }

  async updateOutcome(id: string, dto: UpdateLearningOutcomeDto) {
    if (!Types.ObjectId.isValid(id)) throw new BadRequestException('Invalid learning outcome id.');
    const result = await this.outcomes.findByIdAndUpdate(id, { ...dto }, { new: true, runValidators: true }).exec();
    if (!result) throw new NotFoundException('Learning outcome not found.');
    return result;
  }

  async archiveOutcome(id: string) {
    if (!Types.ObjectId.isValid(id)) throw new BadRequestException('Invalid learning outcome id.');
    const result = await this.outcomes.findByIdAndUpdate(id, { isActive: false }, { new: true }).exec();
    if (!result) throw new NotFoundException('Learning outcome not found.');
    await this.indicators.updateMany({ outcomeId: result._id }, { isActive: false }).exec();
    return result;
  }

  async createIndicator(dto: CreateLearningIndicatorDto) {
    if (!Types.ObjectId.isValid(dto.outcomeId)) throw new BadRequestException('Invalid learning outcome id.');
    const outcome = await this.outcomes.findById(dto.outcomeId).lean().exec();
    if (!outcome || !outcome.isActive) throw new BadRequestException('The linked learning outcome does not exist or is inactive.');
    const provenance = await this.source(String(outcome.sourceId), outcome.sourceCode, outcome.sourceVersion);
    try {
      return await this.indicators.create({
        ...dto, ...provenance, outcomeId: new Types.ObjectId(dto.outcomeId),
        educationLevel: outcome.educationLevel ?? (outcome.grade === 0 ? 'ECED' : outcome.grade <= 8 ? 'BASIC' : 'SECONDARY'),
        grade: outcome.grade, verificationStatus: 'pending_review', isActive: true,
      });
    } catch (error) {
      if ((error as { code?: number }).code === 11000) throw new ConflictException('This indicator code or order is already used for the linked outcome.');
      throw error;
    }
  }

  async updateIndicator(id: string, dto: UpdateLearningIndicatorDto) {
    if (!Types.ObjectId.isValid(id)) throw new BadRequestException('Invalid learning indicator id.');
    const result = await this.indicators.findByIdAndUpdate(id, dto, { new: true, runValidators: true }).exec();
    if (!result) throw new NotFoundException('Learning indicator not found.');
    return result;
  }

  async archiveIndicator(id: string) {
    if (!Types.ObjectId.isValid(id)) throw new BadRequestException('Invalid learning indicator id.');
    const result = await this.indicators.findByIdAndUpdate(id, { isActive: false }, { new: true }).exec();
    if (!result) throw new NotFoundException('Learning indicator not found.');
    return result;
  }
}
