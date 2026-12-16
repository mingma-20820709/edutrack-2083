import { ClassworksController } from './classworks.controller.js';

describe('ClassworksController', () => {
  const assignmentsService = {
    createClasswork: vi.fn(),
  };
  let controller: ClassworksController;

  beforeEach(() => {
    vi.clearAllMocks();
    controller = new ClassworksController(assignmentsService as never);
  });

  it('delegates classwork creation to the shared assignment service', async () => {
    const dto = { title: 'Fractions practice', sessionDate: '2026-12-16' };
    const actor = { userId: 'user-id', role: 'teacher' };
    assignmentsService.createClasswork.mockResolvedValue({ id: 'assignment-id' });

    await expect(controller.create(dto as never, actor as never))
      .resolves.toEqual({ id: 'assignment-id' });
    expect(assignmentsService.createClasswork).toHaveBeenCalledWith(dto, actor);
  });
});
