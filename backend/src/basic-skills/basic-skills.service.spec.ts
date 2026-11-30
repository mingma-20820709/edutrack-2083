import { Test, TestingModule } from '@nestjs/testing';
import { BasicSkillsService } from './basic-skills.service.js';

describe('BasicSkillsService', () => {
  let service: BasicSkillsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [BasicSkillsService],
    }).compile();

    service = module.get<BasicSkillsService>(BasicSkillsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
