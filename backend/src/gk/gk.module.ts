import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { GkController } from './gk.controller.js';
import { GkService } from './gk.service.js';
import { GkCategory, GkCategorySchema } from './schemas/gk-category.schema.js';
import { GkQuestion, GkQuestionSchema } from './schemas/gk-question.schema.js';
import { GkKnowledgeRecord, GkKnowledgeRecordSchema } from './schemas/gk-knowledge-record.schema.js';

@Module({
  imports: [MongooseModule.forFeature([
    { name: GkCategory.name, schema: GkCategorySchema },
    { name: GkQuestion.name, schema: GkQuestionSchema },
    { name: GkKnowledgeRecord.name, schema: GkKnowledgeRecordSchema },
  ])],
  controllers: [GkController],
  providers: [GkService],
  exports: [GkService],
})
export class GkModule {}
