import { Controller, Get, Query } from '@nestjs/common';
import { LearningActivitiesService } from './learning-activities.service.js';

@Controller('learning-activities')
export class LearningActivitiesController {
  constructor(private readonly service: LearningActivitiesService) {}

  @Get('sources')
  sources() {
    return this.service.listSources();
  }

  @Get()
  activities(
    @Query('grade') grade?: string,
    @Query('subjectCode') subjectCode?: string,
    @Query('activityType') activityType?: string,
    @Query('sourceCode') sourceCode?: string,
  ) {
    return this.service.listActivities({
      grade: grade !== undefined ? Number(grade) : undefined,
      subjectCode,
      activityType,
      sourceCode,
    });
  }


  @Get('learning-outcomes')
  learningOutcomes(
    @Query('grade') grade?: string,
    @Query('subjectCode') subjectCode?: string,
    @Query('themeTitle') themeTitle?: string,
    @Query('skillArea') skillArea?: string,
    @Query('sourceCode') sourceCode?: string,
  ) {
    return this.service.listLearningOutcomes({
      grade: grade !== undefined ? Number(grade) : undefined,
      subjectCode, themeTitle, skillArea, sourceCode,
    });
  }

  @Get('learning-indicators')
  learningIndicators(@Query('outcomeId') outcomeId?: string, @Query('grade') grade?: string, @Query('sourceCode') sourceCode?: string) {
    return this.service.listLearningIndicators({ outcomeId, grade: grade !== undefined ? Number(grade) : undefined, sourceCode });
  }

  @Get('assessment-schemes')
  assessmentSchemes(@Query('grade') grade?: string, @Query('subjectCode') subjectCode?: string) {
    return this.service.listAssessmentSchemes(grade !== undefined ? Number(grade) : undefined, subjectCode);
  }

  @Get('assessment-methods')
  assessmentMethods(@Query('grade') grade?: string, @Query('methodType') methodType?: string) {
    return this.service.listAssessmentMethods(grade !== undefined ? Number(grade) : undefined, methodType);
  }

  @Get('assessment-scales')
  assessmentScales(@Query('grade') grade?: string, @Query('scaleType') scaleType?: string) {
    return this.service.listAssessmentScales(grade !== undefined ? Number(grade) : undefined, scaleType);
  }

  @Get('rubrics')
  rubrics(@Query('grade') grade?: string, @Query('activityType') activityType?: string) {
    return this.service.listRubrics(grade !== undefined ? Number(grade) : undefined, activityType);
  }
}
