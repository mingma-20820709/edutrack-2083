import { Test, TestingModule } from '@nestjs/testing';
import { HandwritingService } from './handwriting.service.js';

describe('HandwritingService', () => {
  let service: HandwritingService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [HandwritingService],
    }).compile();

    service = module.get<HandwritingService>(HandwritingService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
