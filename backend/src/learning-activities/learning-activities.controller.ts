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
      grade: grade ? Number(grade) : undefined,
      subjectCode,
      activityType,
      sourceCode,
    });
  }

  @Get('assessment-schemes')
  assessmentSchemes(@Query('grade') grade?: string, @Query('subjectCode') subjectCode?: string) {
    return this.service.listAssessmentSchemes(grade ? Number(grade) : undefined, subjectCode);
  }

  @Get('rubrics')
  rubrics(@Query('grade') grade?: string, @Query('activityType') activityType?: string) {
    return this.service.listRubrics(grade ? Number(grade) : undefined, activityType);
  }
}
