import { Test } from '@nestjs/testing';
import { DisciplineService } from './discipline.service.js';
describe('DisciplineService', () => {
  it('should be defined', async () => {
    const module = await Test.createTestingModule({ providers: [{ provide: DisciplineService, useValue: {} }] }).compile();
    expect(module.get(DisciplineService)).toBeDefined();
  });
});