import { Test } from '@nestjs/testing';
import { BasicSkillsService } from './basic-skills.service.js';
describe('BasicSkillsService', () => {
  it('should be defined', async () => {
    const module = await Test.createTestingModule({ providers: [{ provide: BasicSkillsService, useValue: {} }] }).compile();
    expect(module.get(BasicSkillsService)).toBeDefined();
  });
});