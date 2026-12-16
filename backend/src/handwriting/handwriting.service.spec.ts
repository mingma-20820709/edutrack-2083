import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { HandwritingService } from './handwriting.service.js';
import { HandwritingAssessment } from './schemas/handwriting-assessment.schema.js';
import { Student } from '../students/schemas/student.schema.js';
import { SchoolClass } from '../classes/schemas/class.schema.js';
import { Teacher } from '../teachers/schemas/teacher.schema.js';
import { TeacherAssignment } from '../teacher-assignments/schemas/teacher-assignment.schema.js';

describe('HandwritingService', () => {
  let service: HandwritingService;

  beforeEach(async () => {
    const model = {
      findById: jest.fn(),
      findOne: jest.fn(),
      find: jest.fn(),
      create: jest.fn(),
      exists: jest.fn(),
    };
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        HandwritingService,
        { provide: getModelToken(HandwritingAssessment.name), useValue: model },
        { provide: getModelToken(Student.name), useValue: model },
        { provide: getModelToken(SchoolClass.name), useValue: model },
        { provide: getModelToken(Teacher.name), useValue: model },
        { provide: getModelToken(TeacherAssignment.name), useValue: model },
      ],
    }).compile();

    service = module.get<HandwritingService>(HandwritingService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
