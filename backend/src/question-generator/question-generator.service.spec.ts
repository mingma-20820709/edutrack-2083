import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { QuestionGeneratorService } from './question-generator.service.js';
import { GeneratedQuestionSet } from './schemas/generated-question-set.schema.js';
import { QuestionsService } from '../questions/questions.service.js';
import { Student } from '../students/schemas/student.schema.js';

describe('QuestionGeneratorService', () => {
  let service: QuestionGeneratorService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        QuestionGeneratorService,
        {
          provide: getModelToken(GeneratedQuestionSet.name),
          useValue: {
            find: vi.fn(() => ({ select: vi.fn().mockReturnThis(), lean: vi.fn().mockResolvedValue([]) })),
            findById: vi.fn(),
            create: vi.fn(),
          },
        },
        {
          provide: QuestionsService,
          useValue: { findAll: vi.fn() },
        },
        { provide: getModelToken(Student.name), useValue: { find: vi.fn() } },
      ],
    }).compile();

    service = module.get<QuestionGeneratorService>(QuestionGeneratorService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
