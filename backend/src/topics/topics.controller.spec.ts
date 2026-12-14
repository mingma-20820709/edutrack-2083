import { Test, TestingModule } from '@nestjs/testing';
import { TopicsController } from './topics.controller.js';
import { TopicsService } from './topics.service.js';

describe('TopicsController', () => {
  let controller: TopicsController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [TopicsController],
      providers: [{
        provide: TopicsService,
        useValue: {
          create: vi.fn(),
          findAll: vi.fn(),
          findTree: vi.fn(),
          findOne: vi.fn(),
          update: vi.fn(),
          activate: vi.fn(),
          deactivate: vi.fn(),
        },
      }],
    }).compile();

    controller = module.get<TopicsController>(TopicsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
