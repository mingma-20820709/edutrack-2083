import { Test, TestingModule } from '@nestjs/testing';
import { DisciplineController } from './discipline.controller.js';
import { DisciplineService } from './discipline.service.js';

describe('DisciplineController', () => {
  let controller: DisciplineController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [DisciplineController],
      providers: [{ provide: DisciplineService, useValue: {
        create: vi.fn(),
        findForStudent: vi.fn(),
        findForClassDate: vi.fn(),
        updateFollowUp: vi.fn(),
      } }],
    }).compile();
    controller = module.get<DisciplineController>(DisciplineController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
