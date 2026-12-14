import { Test } from '@nestjs/testing';
import { DisciplineController } from './discipline.controller.js';
import { DisciplineService } from './discipline.service.js';
describe('DisciplineController', () => {
  it('should be defined', async () => {
    const module = await Test.createTestingModule({ controllers: [DisciplineController], providers: [{ provide: DisciplineService, useValue: {} }] }).compile();
    expect(module.get(DisciplineController)).toBeDefined();
  });
});