import { Test, TestingModule } from '@nestjs/testing';
import { HomeworksController } from './homeworks.controller.js';
import { AssignmentsService } from '../assignments/assignments.service.js';

describe('HomeworksController', () => {
  let controller: HomeworksController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [HomeworksController],
      providers: [{
        provide: AssignmentsService,
        useValue: { create: vi.fn(), findAll: vi.fn(), update: vi.fn(), publish: vi.fn(), close: vi.fn() },
      }],
    }).compile();

    controller = module.get<HomeworksController>(HomeworksController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
