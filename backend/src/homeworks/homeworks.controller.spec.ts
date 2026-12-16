import { HomeworksController } from './homeworks.controller.js';

describe('HomeworksController', () => {
  const assignmentsService = {
    createHomework: vi.fn(),
  };
  let controller: HomeworksController;

  beforeEach(() => {
    vi.clearAllMocks();
    controller = new HomeworksController(assignmentsService as never);
  });

  it('delegates homework creation to the shared assignment service', async () => {
    const dto = { title: 'Decimal practice', dueAt: '2026-12-18T16:00:00.000Z' };
    const actor = { userId: 'user-id', role: 'teacher' };
    assignmentsService.createHomework.mockResolvedValue({ id: 'assignment-id' });

    await expect(controller.create(dto as never, actor as never))
      .resolves.toEqual({ id: 'assignment-id' });
    expect(assignmentsService.createHomework).toHaveBeenCalledWith(dto, actor);
  });
});
