import { Test } from '@nestjs/testing';
import { HandwritingService } from './handwriting.service.js';
describe('HandwritingService', () => {
  it('should be defined', async () => {
    const module = await Test.createTestingModule({ providers: [{ provide: HandwritingService, useValue: {} }] }).compile();
    expect(module.get(HandwritingService)).toBeDefined();
  });
});