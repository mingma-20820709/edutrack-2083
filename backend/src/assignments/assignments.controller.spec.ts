import { describe, expect, it, vi } from 'vitest';
import { AssignmentsController } from './assignments.controller.js';
import { AssignmentKind } from './schemas/assignment.schema.js';

describe('AssignmentsController', () => {
  const service = {
    createClasswork: vi.fn().mockResolvedValue({ id: 'classwork-id' }),
    createHomework: vi.fn().mockResolvedValue({ id: 'homework-id' }),
    findAll: vi.fn(),
    findOne: vi.fn(),
    updateDraft: vi.fn(),
    publish: vi.fn(),
    close: vi.fn(),
  };
  const controller = new AssignmentsController(service as never);
  const actor = { userId: '507f1f77bcf86cd799439011', role: 'teacher' as never };

  it('creates a classwork draft', async () => {
    const dto = { title: 'Class activity', sessionDate: '2026-12-17T00:00:00.000Z' };
    await expect(controller.createClasswork(dto as never, actor)).resolves.toEqual({ id: 'classwork-id' });
    expect(service.createClasswork).toHaveBeenCalledWith(dto, actor);
  });

  it('creates a homework draft', async () => {
    const dto = { title: 'Homework', dueAt: '2026-12-20T00:00:00.000Z' };
    await expect(controller.createHomework(dto as never, actor)).resolves.toEqual({ id: 'homework-id' });
    expect(service.createHomework).toHaveBeenCalledWith(dto, actor);
  });
});
