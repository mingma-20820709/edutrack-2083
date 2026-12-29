import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CdcCurriculumController } from './cdc-curriculum.controller.js';
import { CdcCurriculumService } from './cdc-curriculum.service.js';
import { LearningActivitiesModule } from '../learning-activities/learning-activities.module.js';
import {
  CdcCurriculumLesson, CdcCurriculumLessonSchema,
  CdcCurriculumSubject, CdcCurriculumSubjectSchema,
  CdcCurriculumTopic, CdcCurriculumTopicSchema,
  CdcCurriculumUnit, CdcCurriculumUnitSchema,
  CdcCurriculumDomain, CdcCurriculumDomainSchema,
  CdcCurriculumCompetency, CdcCurriculumCompetencySchema,
  CdcCurriculumTheme, CdcCurriculumThemeSchema,
} from './schemas/cdc-curriculum.schema.js';

@Module({
  imports: [
    LearningActivitiesModule,
    MongooseModule.forFeature([
      { name: CdcCurriculumSubject.name, schema: CdcCurriculumSubjectSchema },
      { name: CdcCurriculumUnit.name, schema: CdcCurriculumUnitSchema },
      { name: CdcCurriculumLesson.name, schema: CdcCurriculumLessonSchema },
      { name: CdcCurriculumTopic.name, schema: CdcCurriculumTopicSchema },
      { name: CdcCurriculumDomain.name, schema: CdcCurriculumDomainSchema },
      { name: CdcCurriculumCompetency.name, schema: CdcCurriculumCompetencySchema },
      { name: CdcCurriculumTheme.name, schema: CdcCurriculumThemeSchema },
    ]),
  ],
  controllers: [CdcCurriculumController],
  providers: [CdcCurriculumService],
  exports: [CdcCurriculumService, MongooseModule],
})
export class CdcCurriculumModule {}
