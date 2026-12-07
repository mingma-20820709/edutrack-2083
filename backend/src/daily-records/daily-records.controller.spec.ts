import { Test, TestingModule } from '@nestjs/testing';
import { DailyRecordsController } from './daily-records.controller.js';
import { DailyRecordsService } from './daily-records.service.js';

describe('DailyRecordsController', () => {
  let controller: DailyRecordsController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [DailyRecordsController],
      providers: [{ provide: DailyRecordsService, useValue: {} }],
    }).compile();

    controller = module.get<DailyRecordsController>(DailyRecordsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
