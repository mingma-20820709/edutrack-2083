import { Test, TestingModule } from '@nestjs/testing';
import { HandwritingController } from './handwriting.controller.js';

describe('HandwritingController', () => {
  let controller: HandwritingController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [HandwritingController],
    }).compile();

    controller = module.get<HandwritingController>(HandwritingController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
