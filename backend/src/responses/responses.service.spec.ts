import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { ResponsesService } from './responses.service.js';
import { StudentResponse } from './schemas/response.schema.js';
import { Student } from '../students/schemas/student.schema.js';
import { Assignment } from '../assignments/schemas/assignment.schema.js';
import { AssignmentsService } from '../assignments/assignments.service.js';

describe('ResponsesService', () => {
  let service: ResponsesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ResponsesService,
        { provide: getModelToken(StudentResponse.name), useValue: { find: vi.fn(), findOne: vi.fn(), findById: vi.fn() } },
        { provide: getModelToken(Student.name), useValue: { find: vi.fn(), findOne: vi.fn() } },
        { provide: getModelToken(Assignment.name), useValue: { find: vi.fn(), findById: vi.fn() } },
        { provide: AssignmentsService, useValue: { findAssignment: vi.fn(), assertCanManageClassSubject: vi.fn() } },
      ],
    }).compile();
    service = module.get<ResponsesService>(ResponsesService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
