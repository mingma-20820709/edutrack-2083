import { Test, TestingModule } from '@nestjs/testing';
import { QuestionGeneratorController } from './question-generator.controller.js';

describe('QuestionGeneratorController', () => {
  let controller: QuestionGeneratorController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [QuestionGeneratorController],
    }).compile();

    controller = module.get<QuestionGeneratorController>(QuestionGeneratorController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
