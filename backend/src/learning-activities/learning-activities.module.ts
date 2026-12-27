import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { LearningActivitiesController } from './learning-activities.controller.js';
import { LearningActivitiesService } from './learning-activities.service.js';
import {
  AssessmentRubric, AssessmentRubricSchema,
  AssessmentScheme, AssessmentSchemeSchema,
  CurriculumSource, CurriculumSourceSchema,
  LearningActivity, LearningActivitySchema,
} from './schemas/learning-activity.schema.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: CurriculumSource.name, schema: CurriculumSourceSchema },
      { name: LearningActivity.name, schema: LearningActivitySchema },
      { name: AssessmentScheme.name, schema: AssessmentSchemeSchema },
      { name: AssessmentRubric.name, schema: AssessmentRubricSchema },
    ]),
  ],
  controllers: [LearningActivitiesController],
  providers: [LearningActivitiesService],
  exports: [LearningActivitiesService, MongooseModule],
})
export class LearningActivitiesModule {}
