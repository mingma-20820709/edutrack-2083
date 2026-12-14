import { Test } from '@nestjs/testing';
import { BasicSkillsController } from './basic-skills.controller.js';
import { BasicSkillsService } from './basic-skills.service.js';
describe('BasicSkillsController', () => {
  it('should be defined', async () => {
    const module = await Test.createTestingModule({ controllers: [BasicSkillsController], providers: [{ provide: BasicSkillsService, useValue: {} }] }).compile();
    expect(module.get(BasicSkillsController)).toBeDefined();
  });
});