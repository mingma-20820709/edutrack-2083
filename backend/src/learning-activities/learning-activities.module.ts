import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { LearningActivitiesController } from './learning-activities.controller.js';
import { LearningActivitiesService } from './learning-activities.service.js';
import {
  AssessmentRubric, AssessmentRubricSchema,
  AssessmentScheme, AssessmentSchemeSchema,
  AssessmentMethod, AssessmentMethodSchema,
  AssessmentScale, AssessmentScaleSchema,
  CurriculumSource, CurriculumSourceSchema,
  LearningActivity, LearningActivitySchema,
  LearningOutcome, LearningOutcomeSchema,
  LearningIndicator, LearningIndicatorSchema,
} from './schemas/learning-activity.schema.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: CurriculumSource.name, schema: CurriculumSourceSchema },
      { name: LearningActivity.name, schema: LearningActivitySchema },
      { name: LearningOutcome.name, schema: LearningOutcomeSchema },
      { name: LearningIndicator.name, schema: LearningIndicatorSchema },
      { name: AssessmentScheme.name, schema: AssessmentSchemeSchema },
      { name: AssessmentRubric.name, schema: AssessmentRubricSchema },
      { name: AssessmentMethod.name, schema: AssessmentMethodSchema },
      { name: AssessmentScale.name, schema: AssessmentScaleSchema },
    ]),
  ],
  controllers: [LearningActivitiesController],
  providers: [LearningActivitiesService],
  exports: [LearningActivitiesService, MongooseModule],
})
export class LearningActivitiesModule {}
