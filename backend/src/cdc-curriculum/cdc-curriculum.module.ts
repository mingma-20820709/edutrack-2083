import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CdcCurriculumController } from './cdc-curriculum.controller.js';
import { CdcCurriculumService } from './cdc-curriculum.service.js';
import {
  CdcCurriculumLesson, CdcCurriculumLessonSchema,
  CdcCurriculumSubject, CdcCurriculumSubjectSchema,
  CdcCurriculumTopic, CdcCurriculumTopicSchema,
  CdcCurriculumUnit, CdcCurriculumUnitSchema,
} from './schemas/cdc-curriculum.schema.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: CdcCurriculumSubject.name, schema: CdcCurriculumSubjectSchema },
      { name: CdcCurriculumUnit.name, schema: CdcCurriculumUnitSchema },
      { name: CdcCurriculumLesson.name, schema: CdcCurriculumLessonSchema },
      { name: CdcCurriculumTopic.name, schema: CdcCurriculumTopicSchema },
    ]),
  ],
  controllers: [CdcCurriculumController],
  providers: [CdcCurriculumService],
  exports: [CdcCurriculumService, MongooseModule],
})
export class CdcCurriculumModule {}
