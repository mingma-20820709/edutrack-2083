
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import {
  CurriculumQuestion,
  CurriculumQuestionSchema,
} from './schemas/question.schema.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      {
        name: CurriculumQuestion.name,
        schema: CurriculumQuestionSchema,
      },
    ]),
  ],

  exports: [MongooseModule],
})
export class QuestionsModule {}
