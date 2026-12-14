import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { AssignmentsService } from './assignments.service.js';
import { Assignment } from './schemas/assignment.schema.js';
import { SchoolClass } from '../classes/schemas/class.schema.js';
import { AcademicYear } from '../academic-years/schemas/academic-year.schema.js';
import { Subject } from '../subjects/schemas/subject.schema.js';
import { Topic } from '../topics/schemas/topic.schema.js';
import { Question } from '../questions/schemas/question.schema.js';
import { Student } from '../students/schemas/student.schema.js';
import { Teacher } from '../teachers/schemas/teacher.schema.js';
import { TeacherAssignment } from '../teacher-assignments/schemas/teacher-assignment.schema.js';

describe('AssignmentsService', () => {
  let service: AssignmentsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AssignmentsService,
        ...[
          Assignment, SchoolClass, AcademicYear, Subject, Topic,
          Question, Student, Teacher, TeacherAssignment,
        ].map((model) => ({
          provide: getModelToken(model.name),
          useValue: { find: vi.fn(), findById: vi.fn(), findOne: vi.fn(), exists: vi.fn(), create: vi.fn(), countDocuments: vi.fn() },
        })),
      ],
    }).compile();
    service = module.get<AssignmentsService>(AssignmentsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
