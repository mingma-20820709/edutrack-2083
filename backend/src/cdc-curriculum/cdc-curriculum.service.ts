import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { CurriculumSource } from '../learning-activities/schemas/learning-activity.schema.js';
import {
  CdcCurriculumLesson, CdcCurriculumSubject, CdcCurriculumTopic, CdcCurriculumUnit,
  CdcCurriculumDomain, CdcCurriculumCompetency, CdcCurriculumTheme,
} from './schemas/cdc-curriculum.schema.js';

type CurriculumFilters = {
  grade?: number; subjectCode?: string; unitCode?: string; lessonCode?: string;
  sourceCode?: string; sourceVersion?: string; educationLevel?: string; limit?: number;
};

@Injectable()
export class CdcCurriculumService {
  constructor(
    @InjectModel(CurriculumSource.name) private readonly sources: Model<CurriculumSource>,
    @InjectModel(CdcCurriculumSubject.name) private readonly subjects: Model<CdcCurriculumSubject>,
    @InjectModel(CdcCurriculumUnit.name) private readonly units: Model<CdcCurriculumUnit>,
    @InjectModel(CdcCurriculumLesson.name) private readonly lessons: Model<CdcCurriculumLesson>,
    @InjectModel(CdcCurriculumTopic.name) private readonly topics: Model<CdcCurriculumTopic>,
    @InjectModel(CdcCurriculumDomain.name) private readonly domains: Model<CdcCurriculumDomain>,
    @InjectModel(CdcCurriculumCompetency.name) private readonly competencies: Model<CdcCurriculumCompetency>,
    @InjectModel(CdcCurriculumTheme.name) private readonly themes: Model<CdcCurriculumTheme>,
  ) {}

  private buildQuery(filters: CurriculumFilters) {
    const query: Record<string, unknown> = { isActive: true };
    if (filters.grade !== undefined) query.grade = filters.grade;
    if (filters.subjectCode) query.subjectCode = filters.subjectCode.toUpperCase();
    if (filters.unitCode) query.unitCode = filters.unitCode.toUpperCase();
    if (filters.lessonCode) query.lessonCode = filters.lessonCode.toUpperCase();
    if (filters.sourceCode) query.sourceCode = filters.sourceCode.toUpperCase();
    if (filters.sourceVersion) query.sourceVersion = filters.sourceVersion;
    if (filters.educationLevel) query.educationLevel = filters.educationLevel.toUpperCase();
    return query;
  }

  private safeLimit(limit?: number) {
    return Number.isFinite(limit) && limit! > 0 ? Math.min(Math.floor(limit!), 5000) : 1000;
  }

  listSubjects(filters: CurriculumFilters) {
    return this.subjects.find(this.buildQuery(filters)).sort({ grade: 1, subjectName: 1 })
      .limit(this.safeLimit(filters.limit)).lean().exec();
  }

  listUnits(filters: CurriculumFilters) {
    return this.units.find(this.buildQuery(filters)).sort({ grade: 1, subjectCode: 1, unitNumber: 1 })
      .limit(this.safeLimit(filters.limit)).lean().exec();
  }

  listLessons(filters: CurriculumFilters) {
    return this.lessons.find(this.buildQuery(filters)).sort({ grade: 1, subjectCode: 1, unitCode: 1, lessonNumber: 1 })
      .limit(this.safeLimit(filters.limit)).lean().exec();
  }

  listDomains(filters: CurriculumFilters) {
    return this.domains.find(this.buildQuery(filters)).sort({ grade: 1, domainCode: 1 })
      .limit(this.safeLimit(filters.limit)).lean().exec();
  }

  listCompetencies(filters: CurriculumFilters) {
    return this.competencies.find(this.buildQuery(filters)).sort({ grade: 1, competencyCode: 1 })
      .limit(this.safeLimit(filters.limit)).lean().exec();
  }

  listThemes(filters: CurriculumFilters) {
    return this.themes.find(this.buildQuery(filters)).sort({ grade: 1, order: 1, themeCode: 1 })
      .limit(this.safeLimit(filters.limit)).lean().exec();
  }

  async createStructure(kind: 'domain' | 'competency' | 'theme', dto: {
    sourceId: string; sourceCode: string; sourceVersion: string; educationLevel: string;
    grade: number; code: string; title: string; titleNe?: string; description?: string;
    descriptionNe?: string; parentCode?: string; subjectCode?: string; order?: number;
    sourceLocation: Record<string, unknown>;
  }) {
    if (!Types.ObjectId.isValid(dto.sourceId)) {
      throw new BadRequestException('Invalid curriculum source id.');
    }
    const source = await this.sources.findById(dto.sourceId)
      .select({ sourceCode: 1, curriculumVersion: 1, isActive: 1 })
      .lean()
      .exec();
    if (!source || !source.isActive) {
      throw new BadRequestException('The selected curriculum source does not exist or is inactive.');
    }
    const normalizedSourceCode = dto.sourceCode.trim().toUpperCase();
    if (source.sourceCode !== normalizedSourceCode) {
      throw new BadRequestException('sourceCode does not match the selected curriculum source.');
    }
    const requestedVersion = dto.sourceVersion.trim();
    if (source.curriculumVersion?.trim() && source.curriculumVersion.trim() !== requestedVersion) {
      throw new BadRequestException('sourceVersion does not match the selected curriculum source version.');
    }
    if ((dto.grade === 0 && dto.educationLevel !== 'ECED') || (dto.grade > 0 && dto.educationLevel === 'ECED')) {
      throw new BadRequestException('ECED records must use grade 0; BASIC and SECONDARY records must use grades 1–12.');
    }
    const common = {
      sourceId: new Types.ObjectId(dto.sourceId), sourceCode: normalizedSourceCode,
      sourceVersion: requestedVersion, educationLevel: dto.educationLevel,
      grade: dto.grade, subjectCode: dto.subjectCode?.trim().toUpperCase(),
      sourceLocation: dto.sourceLocation, verificationStatus: 'pending_review', isActive: true,
    };
    try {
    if (kind === 'domain') return await this.domains.create({
      ...common, domainCode: dto.code.trim().toUpperCase(), parentDomainCode: dto.parentCode?.trim().toUpperCase(),
      title: dto.title.trim(), titleNe: dto.titleNe, description: dto.description, descriptionNe: dto.descriptionNe,
    });
    if (kind === 'competency') return await this.competencies.create({
      ...common, competencyCode: dto.code.trim().toUpperCase(), domainCode: dto.parentCode?.trim().toUpperCase(),
      statement: dto.title.trim(), statementNe: dto.titleNe, explanation: dto.description, explanationNe: dto.descriptionNe,
    });
    return await this.themes.create({
      ...common, themeCode: dto.code.trim().toUpperCase(), parentThemeCode: dto.parentCode?.trim().toUpperCase(),
      title: dto.title.trim(), titleNe: dto.titleNe, description: dto.description, descriptionNe: dto.descriptionNe, order: dto.order,
    });
    } catch (error) {
      if ((error as { code?: number }).code === 11000) {
        throw new ConflictException('A record with this source, version and code already exists.');
      }
      throw error;
    }
  }

  async updateStructure(kind: 'domain' | 'competency' | 'theme', id: string, dto: Record<string, unknown>) {
    if (!Types.ObjectId.isValid(id)) throw new BadRequestException('Invalid curriculum record id.');
    const update: Record<string, unknown> = { ...dto };
    if (dto.parentCode !== undefined) {
      update[kind === 'domain' ? 'parentDomainCode' : kind === 'competency' ? 'domainCode' : 'parentThemeCode'] = String(dto.parentCode).trim().toUpperCase();
      delete update.parentCode;
    }
    if (kind === 'competency') {
      if (dto.title !== undefined) update.statement = dto.title;
      if (dto.titleNe !== undefined) update.statementNe = dto.titleNe;
      if (dto.description !== undefined) update.explanation = dto.description;
      if (dto.descriptionNe !== undefined) update.explanationNe = dto.descriptionNe;
      delete update.title; delete update.titleNe; delete update.description; delete update.descriptionNe;
    }
    if (dto.subjectCode !== undefined) update.subjectCode = String(dto.subjectCode).trim().toUpperCase();
    const result = kind === 'domain'
      ? await this.domains.findByIdAndUpdate(id, update, { new: true, runValidators: true }).exec()
      : kind === 'competency'
        ? await this.competencies.findByIdAndUpdate(id, update, { new: true, runValidators: true }).exec()
        : await this.themes.findByIdAndUpdate(id, update, { new: true, runValidators: true }).exec();
    if (!result) throw new NotFoundException('CDC curriculum record not found');
    return result;
  }

  async archiveStructure(kind: 'domain' | 'competency' | 'theme', id: string) {
    if (!Types.ObjectId.isValid(id)) throw new BadRequestException('Invalid curriculum record id.');
    const result = kind === 'domain'
      ? await this.domains.findByIdAndUpdate(id, { isActive: false }, { new: true }).exec()
      : kind === 'competency'
        ? await this.competencies.findByIdAndUpdate(id, { isActive: false }, { new: true }).exec()
        : await this.themes.findByIdAndUpdate(id, { isActive: false }, { new: true }).exec();
    if (!result) throw new NotFoundException('CDC curriculum record not found');
    return result;
  }

  listTopics(filters: CurriculumFilters) {
    return this.topics.find(this.buildQuery(filters)).sort({ grade: 1, subjectCode: 1, unitCode: 1, lessonCode: 1, topicNumber: 1 })
      .limit(this.safeLimit(filters.limit)).lean().exec();
  }
}
