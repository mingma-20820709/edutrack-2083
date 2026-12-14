import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { EvaluationsService } from './evaluations.service.js';
import { Evaluation } from './schemas/evaluation.schema.js';
import { StudentResponse } from '../responses/schemas/response.schema.js';
import { Assignment } from '../assignments/schemas/assignment.schema.js';
import { AssignmentsService } from '../assignments/assignments.service.js';
import { WeaknessesService } from '../weaknesses/weaknesses.service.js';

describe('EvaluationsService', () => {
  let service: EvaluationsService;
  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EvaluationsService,
        { provide: getModelToken(Evaluation.name), useValue: { find: vi.fn(), findOne: vi.fn(), create: vi.fn() } },
        { provide: getModelToken(StudentResponse.name), useValue: { findById: vi.fn() } },
        { provide: getModelToken(Assignment.name), useValue: { findById: vi.fn() } },
        { provide: AssignmentsService, useValue: { assertCanManageClassSubject: vi.fn() } },
        { provide: WeaknessesService, useValue: { create: vi.fn() } },
      ],
    }).compile();
    service = module.get<EvaluationsService>(EvaluationsService);
  });
  it('should be defined', () => { expect(service).toBeDefined(); });
});