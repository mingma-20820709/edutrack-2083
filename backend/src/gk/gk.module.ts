import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { GkController } from './gk.controller.js';
import { GkService } from './gk.service.js';
import { GkCategory, GkCategorySchema } from './schemas/gk-category.schema.js';
import { GkQuestion, GkQuestionSchema } from './schemas/gk-question.schema.js';

@Module({
  imports: [MongooseModule.forFeature([
    { name: GkCategory.name, schema: GkCategorySchema },
    { name: GkQuestion.name, schema: GkQuestionSchema },
  ])],
  controllers: [GkController],
  providers: [GkService],
  exports: [GkService],
})
export class GkModule {}
