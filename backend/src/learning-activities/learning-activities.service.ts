import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { AssessmentMethod, AssessmentRubric, AssessmentScale, AssessmentScheme, CurriculumSource, LearningActivity, LearningOutcome, LearningIndicator, ActivityType } from './schemas/learning-activity.schema.js';

@Injectable()
export class LearningActivitiesService {
  constructor(
    @InjectModel(CurriculumSource.name) private readonly sources: Model<CurriculumSource>,
    @InjectModel(LearningActivity.name) private readonly activities: Model<LearningActivity>,
    @InjectModel(LearningOutcome.name) private readonly outcomes: Model<LearningOutcome>,
    @InjectModel(LearningIndicator.name) private readonly indicators: Model<LearningIndicator>,
    @InjectModel(AssessmentScheme.name) private readonly schemes: Model<AssessmentScheme>,
    @InjectModel(AssessmentRubric.name) private readonly rubrics: Model<AssessmentRubric>,
    @InjectModel(AssessmentMethod.name) private readonly methods: Model<AssessmentMethod>,
    @InjectModel(AssessmentScale.name) private readonly scales: Model<AssessmentScale>,
  ) {}

  listSources() {
    return this.sources.find({ isActive: true }).sort({ sourceCode: 1 }).lean().exec();
  }

  listActivities(filters: { grade?: number; subjectCode?: string; activityType?: string; sourceCode?: string }) {
    const query: {
      isActive: boolean;
      grades?: number;
      subjectCode?: string;
      activityType?: ActivityType;
      sourceCode?: string;
    } = { isActive: true };
    if (filters.grade !== undefined) query.grades = filters.grade;
    if (filters.subjectCode) query.subjectCode = filters.subjectCode;
    if (filters.activityType) query.activityType = filters.activityType as ActivityType;
    if (filters.sourceCode) query.sourceCode = filters.sourceCode;
    return this.activities.find(query).sort({ grades: 1, subjectCode: 1, activityCode: 1 }).lean().exec();
  }


  listLearningOutcomes(filters: { grade?: number; subjectCode?: string; themeTitle?: string; skillArea?: string; sourceCode?: string }) {
    const query: {
      isActive: boolean; grade?: number; subjectCode?: string; themeTitle?: string;
      skillArea?: string; sourceCode?: string;
    } = { isActive: true };
    if (filters.grade !== undefined) query.grade = filters.grade;
    if (filters.subjectCode) query.subjectCode = filters.subjectCode;
    if (filters.themeTitle) query.themeTitle = filters.themeTitle;
    if (filters.skillArea) query.skillArea = filters.skillArea;
    if (filters.sourceCode) query.sourceCode = filters.sourceCode;
    return this.outcomes.find(query).sort({ grade: 1, subjectCode: 1, themeTitle: 1, skillArea: 1, outcomeCode: 1 }).lean().exec();
  }

  listLearningIndicators(filters: { outcomeId?: string; grade?: number; sourceCode?: string }) {
    const query: Record<string, unknown> = { isActive: true };
    if (filters.outcomeId) query.outcomeId = filters.outcomeId;
    if (filters.grade !== undefined) query.grade = filters.grade;
    if (filters.sourceCode) query.sourceCode = filters.sourceCode;
    return this.indicators.find(query).sort({ outcomeId: 1, order: 1 }).lean().exec();
  }

  listAssessmentSchemes(grade?: number, subjectCode?: string) {
    const query: { isActive: boolean; grades?: number; subjectCode?: string } = { isActive: true };
    if (grade !== undefined) query.grades = grade;
    if (subjectCode) query.subjectCode = subjectCode;
    return this.schemes.find(query).sort({ schemeCode: 1 }).lean().exec();
  }

  listRubrics(grade?: number, activityType?: string) {
    const query: { isActive: boolean; grades?: number; activityType?: string } = { isActive: true };
    if (grade) query.grades = grade;
    if (activityType) query.activityType = activityType;
    return this.rubrics.find(query).sort({ rubricCode: 1 }).lean().exec();
  }
  listAssessmentMethods(grade?: number, methodType?: string) {
    const query: { isActive: boolean; grades?: number; methodType?: string } = { isActive: true };
    if (grade) query.grades = grade;
    if (methodType) query.methodType = methodType;
    return this.methods.find(query).sort({ methodType: 1, methodCode: 1 }).lean().exec();
  }

  listAssessmentScales(grade?: number, scaleType?: string) {
    const query: { isActive: boolean; grades?: number; scaleType?: string } = { isActive: true };
    if (grade) query.grades = grade;
    if (scaleType) query.scaleType = scaleType;
    return this.scales.find(query).sort({ scaleCode: 1 }).lean().exec();
  }
}
