import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { QuestionsService } from './questions.service.js';
import { Question } from './schemas/question.schema.js';
import { Subject } from '../subjects/schemas/subject.schema.js';
import { Topic } from '../topics/schemas/topic.schema.js';
import { SchoolClass } from '../classes/schemas/class.schema.js';
import { Teacher } from '../teachers/schemas/teacher.schema.js';
import { TeacherAssignment } from '../teacher-assignments/schemas/teacher-assignment.schema.js';

describe('QuestionsService', () => {
  let service: QuestionsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        QuestionsService,
        { provide: getModelToken(Question.name), useValue: {} },
        { provide: getModelToken(Subject.name), useValue: {} },
        { provide: getModelToken(Topic.name), useValue: {} },
        { provide: getModelToken(SchoolClass.name), useValue: {} },
        { provide: getModelToken(Teacher.name), useValue: {} },
        { provide: getModelToken(TeacherAssignment.name), useValue: {} },
      ],
    }).compile();

    service = module.get<QuestionsService>(QuestionsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
