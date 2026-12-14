import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { TopicsService } from './topics.service.js';
import { Topic } from './schemas/topic.schema.js';
import { Subject } from '../subjects/schemas/subject.schema.js';

describe('TopicsService', () => {
  let service: TopicsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TopicsService,
        { provide: getModelToken(Topic.name), useValue: {} },
        { provide: getModelToken(Subject.name), useValue: {} },
      ],
    }).compile();

    service = module.get<TopicsService>(TopicsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
