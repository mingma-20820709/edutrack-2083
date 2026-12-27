import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { AssessmentRubric, AssessmentScheme, CurriculumSource, LearningActivity } from './schemas/learning-activity.schema.js';

@Injectable()
export class LearningActivitiesService {
  constructor(
    @InjectModel(CurriculumSource.name) private readonly sources: Model<CurriculumSource>,
    @InjectModel(LearningActivity.name) private readonly activities: Model<LearningActivity>,
    @InjectModel(AssessmentScheme.name) private readonly schemes: Model<AssessmentScheme>,
    @InjectModel(AssessmentRubric.name) private readonly rubrics: Model<AssessmentRubric>,
  ) {}

  listSources() {
    return this.sources.find({ isActive: true }).sort({ sourceCode: 1 }).lean().exec();
  }

  listActivities(filters: { grade?: number; subjectCode?: string; activityType?: string; sourceCode?: string }) {
    const query: {
      isActive: boolean;
      grades?: number;
      subjectCode?: string;
      activityType?: string;
      sourceCode?: string;
    } = { isActive: true };
    if (filters.grade) query.grades = filters.grade;
    if (filters.subjectCode) query.subjectCode = filters.subjectCode;
    if (filters.activityType) query.activityType = filters.activityType;
    if (filters.sourceCode) query.sourceCode = filters.sourceCode;
    return this.activities.find(query).sort({ grades: 1, subjectCode: 1, activityCode: 1 }).lean().exec();
  }

  listAssessmentSchemes(grade?: number, subjectCode?: string) {
    const query: { isActive: boolean; grades?: number; subjectCode?: string } = { isActive: true };
    if (grade) query.grades = grade;
    if (subjectCode) query.subjectCode = subjectCode;
    return this.schemes.find(query).sort({ schemeCode: 1 }).lean().exec();
  }

  listRubrics(grade?: number, activityType?: string) {
    const query: { isActive: boolean; grades?: number; activityType?: string } = { isActive: true };
    if (grade) query.grades = grade;
    if (activityType) query.activityType = activityType;
    return this.rubrics.find(query).sort({ rubricCode: 1 }).lean().exec();
  }
}
