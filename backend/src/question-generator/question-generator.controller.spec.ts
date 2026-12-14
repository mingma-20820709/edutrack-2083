import { Test, TestingModule } from '@nestjs/testing';
import { QuestionGeneratorController } from './question-generator.controller.js';
import { QuestionGeneratorService } from './question-generator.service.js';

describe('QuestionGeneratorController', () => {
  let controller: QuestionGeneratorController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [QuestionGeneratorController],
      providers: [{
        provide: QuestionGeneratorService,
        useValue: {
          generate: vi.fn(),
          generateForStudents: vi.fn(),
          findOne: vi.fn(),
          replaceQuestion: vi.fn(),
          save: vi.fn(),
        },
      }],
    }).compile();

    controller = module.get<QuestionGeneratorController>(QuestionGeneratorController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
