import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CdcCurriculumController } from './cdc-curriculum.controller.js';
import { CdcCurriculumService } from './cdc-curriculum.service.js';
import { CDC_COLLECTIONS, CdcRecordSchema } from './schemas/cdc-record.schema.js';

@Module({
  imports: [MongooseModule.forFeature(CDC_COLLECTIONS.map((name) => ({ name, schema: CdcRecordSchema, collection: name })))],
  controllers: [CdcCurriculumController],
  providers: [CdcCurriculumService],
  exports: [CdcCurriculumService],
})
export class CdcCurriculumModule {}
