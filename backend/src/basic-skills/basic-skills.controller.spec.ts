import { Test, TestingModule } from '@nestjs/testing';
import { BasicSkillsController } from './basic-skills.controller.js';
import { BasicSkillsService } from './basic-skills.service.js';

describe('BasicSkillsController', () => {
  let controller: BasicSkillsController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [BasicSkillsController],
      providers: [{ provide: BasicSkillsService, useValue: { create: vi.fn(), findForStudent: vi.fn() } }],
    }).compile();

    controller = module.get<BasicSkillsController>(BasicSkillsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
