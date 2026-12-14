import { Test, TestingModule } from '@nestjs/testing';
import { QuestionsController } from './questions.controller.js';
import { QuestionsService } from './questions.service.js';

describe('QuestionsController', () => {
  let controller: QuestionsController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [QuestionsController],
      providers: [{
        provide: QuestionsService,
        useValue: {
          create: vi.fn(),
          findAll: vi.fn(),
          findOne: vi.fn(),
          update: vi.fn(),
          publish: vi.fn(),
          archive: vi.fn(),
        },
      }],
    }).compile();

    controller = module.get<QuestionsController>(QuestionsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
