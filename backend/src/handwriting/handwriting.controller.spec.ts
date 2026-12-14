import { Test } from '@nestjs/testing';
import { HandwritingController } from './handwriting.controller.js';
import { HandwritingService } from './handwriting.service.js';
describe('HandwritingController', () => {
  it('should be defined', async () => {
    const module = await Test.createTestingModule({ controllers: [HandwritingController], providers: [{ provide: HandwritingService, useValue: {} }] }).compile();
    expect(module.get(HandwritingController)).toBeDefined();
  });
});