import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { QuestionsModule } from '../questions/questions.module.js';
import { GeneratedQuestionSet, GeneratedQuestionSetSchema } from './schemas/generated-question-set.schema.js';
import { QuestionGeneratorController } from './question-generator.controller.js';
import { QuestionGeneratorService } from './question-generator.service.js';

@Module({
  imports: [
    QuestionsModule,
    MongooseModule.forFeature([
      { name: GeneratedQuestionSet.name, schema: GeneratedQuestionSetSchema },
    ]),
  ],
  controllers: [QuestionGeneratorController],
  providers: [QuestionGeneratorService],
  exports: [QuestionGeneratorService],
})
export class QuestionGeneratorModule {}
