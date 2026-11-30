import { Test, TestingModule } from '@nestjs/testing';
import { BasicSkillsController } from './basic-skills.controller.js';

describe('BasicSkillsController', () => {
  let controller: BasicSkillsController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [BasicSkillsController],
    }).compile();

    controller = module.get<BasicSkillsController>(BasicSkillsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
