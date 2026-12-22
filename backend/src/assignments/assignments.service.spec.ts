import { ConflictException } from '@nestjs/common';
import { AssignmentsService } from './assignments.service.js';
import { AssignmentKind, AssignmentStatus } from './schemas/assignment.schema.js';
import { UserRole } from '../users/schemas/user.schema.js';

describe('AssignmentsService', () => {
  const assignmentModel = { findById: vi.fn() };
  const emptyModel = {};
  const notificationsService = { notifyStudents: vi.fn().mockResolvedValue(1) };
  let service: AssignmentsService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new AssignmentsService(
      assignmentModel as never,
      emptyModel as never,
      emptyModel as never,
      emptyModel as never,
      emptyModel as never,
      emptyModel as never,
      emptyModel as never,
      emptyModel as never,
      emptyModel as never,
      emptyModel as never,
      emptyModel as never,
      emptyModel as never,
      emptyModel as never,
      notificationsService as never,
    );
  });

  const admin = { userId: '507f1f77bcf86cd799439011', role: UserRole.ADMIN };

  it('publishes a complete draft and records publisher metadata', async () => {
    const assignment = {
      kind: AssignmentKind.CLASSWORK,
      status: AssignmentStatus.DRAFT,
      studentIds: ['student-id'],
      questions: [{ questionId: 'question-id' }],
      publishedBy: undefined,
      publishedAt: undefined,
      save: vi.fn().mockImplementation(function (this: Record<string, unknown>) {
        return Promise.resolve(this);
      }),
      toObject() {
        return { ...this, questions: this.questions };
      },
    };
    assignmentModel.findById.mockResolvedValue(assignment);

    const result = await service.publish('507f1f77bcf86cd799439012', admin);

    expect(assignment.status).toBe(AssignmentStatus.PUBLISHED);
    expect(assignment.publishedBy).toBeDefined();
    expect(assignment.publishedAt).toBeInstanceOf(Date);
    expect(assignment.save).toHaveBeenCalledOnce();
    expect(notificationsService.notifyStudents).toHaveBeenCalledOnce();
    expect(result).not.toHaveProperty('questions.0.answerKey');
  });

  it('does not allow a closed assignment to be published again', async () => {
    assignmentModel.findById.mockResolvedValue({
      status: AssignmentStatus.CLOSED,
      studentIds: ['student-id'],
      questions: [{ questionId: 'question-id' }],
    });

    await expect(service.publish('507f1f77bcf86cd799439012', admin))
      .rejects.toBeInstanceOf(ConflictException);
  });
});
