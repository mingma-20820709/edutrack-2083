import { Test, TestingModule } from '@nestjs/testing';
import { ClassworksService } from './classworks.service.js';

describe('ClassworksService', () => {
  let service: ClassworksService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ClassworksService],
    }).compile();

    service = module.get<ClassworksService>(ClassworksService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
