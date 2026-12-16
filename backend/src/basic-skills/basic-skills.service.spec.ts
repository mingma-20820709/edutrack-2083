import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { BasicSkillsService } from './basic-skills.service.js';
import { BasicSkillRecord } from './schemas/basic-skill-record.schema.js';
import { Student } from '../students/schemas/student.schema.js';
import { SchoolClass } from '../classes/schemas/class.schema.js';
import { Subject } from '../subjects/schemas/subject.schema.js';
import { Teacher } from '../teachers/schemas/teacher.schema.js';
import { TeacherAssignment } from '../teacher-assignments/schemas/teacher-assignment.schema.js';

describe('BasicSkillsService', () => {
  let service: BasicSkillsService;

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
        BasicSkillsService,
        { provide: getModelToken(BasicSkillRecord.name), useValue: model },
        { provide: getModelToken(Student.name), useValue: model },
        { provide: getModelToken(SchoolClass.name), useValue: model },
        { provide: getModelToken(Subject.name), useValue: model },
        { provide: getModelToken(Teacher.name), useValue: model },
        { provide: getModelToken(TeacherAssignment.name), useValue: model },
      ],
    }).compile();

    service = module.get<BasicSkillsService>(BasicSkillsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
