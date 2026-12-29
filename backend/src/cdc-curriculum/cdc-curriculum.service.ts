import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  CdcCurriculumLesson, CdcCurriculumSubject, CdcCurriculumTopic, CdcCurriculumUnit,\n  CdcCurriculumDomain, CdcCurriculumCompetency, CdcCurriculumTheme,
} from './schemas/cdc-curriculum.schema.js';

type CurriculumFilters = {
  grade?: number; subjectCode?: string; unitCode?: string; lessonCode?: string;
  sourceCode?: string; sourceVersion?: string; educationLevel?: string; limit?: number;
};

@Injectable()
export class CdcCurriculumService {
  constructor(
    @InjectModel(CdcCurriculumSubject.name) private readonly subjects: Model<CdcCurriculumSubject>,
    @InjectModel(CdcCurriculumUnit.name) private readonly units: Model<CdcCurriculumUnit>,
    @InjectModel(CdcCurriculumLesson.name) private readonly lessons: Model<CdcCurriculumLesson>,
    @InjectModel(CdcCurriculumTopic.name) private readonly topics: Model<CdcCurriculumTopic>,\n    @InjectModel(CdcCurriculumDomain.name) private readonly domains: Model<CdcCurriculumDomain>,\n    @InjectModel(CdcCurriculumCompetency.name) private readonly competencies: Model<CdcCurriculumCompetency>,\n    @InjectModel(CdcCurriculumTheme.name) private readonly themes: Model<CdcCurriculumTheme>,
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

  listDomains(filters: CurriculumFilters) {\n    return this.domains.find(this.buildQuery(filters)).sort({ grade: 1, domainCode: 1 })\n      .limit(this.safeLimit(filters.limit)).lean().exec();\n  }\n\n  listCompetencies(filters: CurriculumFilters) {\n    return this.competencies.find(this.buildQuery(filters)).sort({ grade: 1, competencyCode: 1 })\n      .limit(this.safeLimit(filters.limit)).lean().exec();\n  }\n\n  listThemes(filters: CurriculumFilters) {\n    return this.themes.find(this.buildQuery(filters)).sort({ grade: 1, order: 1, themeCode: 1 })\n      .limit(this.safeLimit(filters.limit)).lean().exec();\n  }\n\n  listTopics(filters: CurriculumFilters) {
    return this.topics.find(this.buildQuery(filters)).sort({ grade: 1, subjectCode: 1, unitCode: 1, lessonCode: 1, topicNumber: 1 })
      .limit(this.safeLimit(filters.limit)).lean().exec();
  }
}
