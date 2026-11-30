import { Test, TestingModule } from '@nestjs/testing';
import { ClassworksController } from './classworks.controller.js';

describe('ClassworksController', () => {
  let controller: ClassworksController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ClassworksController],
    }).compile();

    controller = module.get<ClassworksController>(ClassworksController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
