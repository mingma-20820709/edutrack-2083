import { Module } from '@nestjs/common';
import { QuestionGeneratorController } from './question-generator.controller.js';
import { QuestionGeneratorService } from './question-generator.service.js';

@Module({
  controllers: [QuestionGeneratorController],
  providers: [QuestionGeneratorService]
})
export class QuestionGeneratorModule {}
