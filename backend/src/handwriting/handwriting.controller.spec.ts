import { Test, TestingModule } from '@nestjs/testing';
import { HandwritingController } from './handwriting.controller.js';
import { HandwritingService } from './handwriting.service.js';

describe('HandwritingController', () => {
  let controller: HandwritingController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [HandwritingController],
      providers: [{
        provide: HandwritingService,
        useValue: { create: jest.fn(), findForStudent: jest.fn() },
      }],
    }).compile();

    controller = module.get<HandwritingController>(HandwritingController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
