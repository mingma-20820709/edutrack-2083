import { Test, TestingModule } from '@nestjs/testing';
import { ClassworksController } from './classworks.controller.js';
import { AssignmentsService } from '../assignments/assignments.service.js';

describe('ClassworksController', () => {
  let controller: ClassworksController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ClassworksController],
      providers: [{
        provide: AssignmentsService,
        useValue: { create: vi.fn(), findAll: vi.fn(), update: vi.fn(), publish: vi.fn(), close: vi.fn() },
      }],
    }).compile();

    controller = module.get<ClassworksController>(ClassworksController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
