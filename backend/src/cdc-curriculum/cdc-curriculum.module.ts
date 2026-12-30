
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { LearningActivitiesModule } from '../learning-activities/learning-activities.module.js';

import { CdcCurriculumController } from './cdc-curriculum.controller.js';
import { CdcMasterCurriculumController } from './cdc-master-curriculum.controller.js';

import { CdcCurriculumService } from './cdc-curriculum.service.js';
import { CdcMasterCurriculumService } from './cdc-master-curriculum.service.js';

import {
  CDC_COLLECTIONS,
  CdcRecordSchema,
} from './schemas/cdc-record.schema.js';

import {
  CdcCurriculumLesson,
  CdcCurriculumLessonSchema,
  CdcCurriculumSubject,
  CdcCurriculumSubjectSchema,
  CdcCurriculumTopic,
  CdcCurriculumTopicSchema,
  CdcCurriculumUnit,
  CdcCurriculumUnitSchema,
  CdcCurriculumDomain,
  CdcCurriculumDomainSchema,
  CdcCurriculumCompetency,
  CdcCurriculumCompetencySchema,
  CdcCurriculumTheme,
  CdcCurriculumThemeSchema,
} from './schemas/cdc-curriculum.schema.js';

@Module({
  imports: [
    LearningActivitiesModule,
    MongooseModule.forFeature([
      ...CDC_COLLECTIONS.map((name) => ({
        name,
        schema: CdcRecordSchema,
        collection: name,
      })),
      { name: CdcCurriculumSubject.name, schema: CdcCurriculumSubjectSchema },
      { name: CdcCurriculumUnit.name, schema: CdcCurriculumUnitSchema },
      { name: CdcCurriculumLesson.name, schema: CdcCurriculumLessonSchema },
      { name: CdcCurriculumTopic.name, schema: CdcCurriculumTopicSchema },
      { name: CdcCurriculumDomain.name, schema: CdcCurriculumDomainSchema },
      { name: CdcCurriculumCompetency.name, schema: CdcCurriculumCompetencySchema },
      { name: CdcCurriculumTheme.name, schema: CdcCurriculumThemeSchema },
    ]),
  ],
  controllers: [
    CdcCurriculumController,
    CdcMasterCurriculumController,
  ],
  providers: [
    CdcCurriculumService,
    CdcMasterCurriculumService,
  ],
  exports: [
    CdcCurriculumService,
    CdcMasterCurriculumService,
    MongooseModule,
  ],
})
export class CdcCurriculumModule {}
