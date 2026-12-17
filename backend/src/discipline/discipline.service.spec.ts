import { BadRequestException } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import { DisciplineService } from './discipline.service.js';
import { DisciplineObservation } from './schemas/discipline-observation.schema.js';
import { Student } from '../students/schemas/student.schema.js';
import { SchoolClass } from '../classes/schemas/class.schema.js';
import { Teacher } from '../teachers/schemas/teacher.schema.js';
import { TeacherAssignment } from '../teacher-assignments/schemas/teacher-assignment.schema.js';

const modelMock = () => ({
  find: vi.fn(),
  findOne: vi.fn(),
  findById: vi.fn(),
  findByIdAndUpdate: vi.fn(),
  create: vi.fn(),
});

describe('DisciplineService', () => {
  let service: DisciplineService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DisciplineService,
        { provide: getModelToken(DisciplineObservation.name), useValue: modelMock() },
        { provide: getModelToken(Student.name), useValue: modelMock() },
        { provide: getModelToken(SchoolClass.name), useValue: modelMock() },
        { provide: getModelToken(Teacher.name), useValue: modelMock() },
        { provide: getModelToken(TeacherAssignment.name), useValue: modelMock() },
      ],
    }).compile();
    service = module.get<DisciplineService>(DisciplineService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('rejects malformed student identifiers', async () => {
    await expect(service.findForStudent('not-an-id', { userId: 'not-an-id', role: 'admin' as never }))
      .rejects.toBeInstanceOf(BadRequestException);
  });
});
