import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { SchoolClass, SchoolClassSchema } from '../classes/schemas/class.schema.js';
import { AcademicYear, AcademicYearSchema } from '../academic-years/schemas/academic-year.schema.js';
import { Subject, SubjectSchema } from '../subjects/schemas/subject.schema.js';
import { Topic, TopicSchema } from '../topics/schemas/topic.schema.js';
import { Question, QuestionSchema } from '../questions/schemas/question.schema.js';
import { Student, StudentSchema } from '../students/schemas/student.schema.js';
import { Teacher, TeacherSchema } from '../teachers/schemas/teacher.schema.js';
import { TeacherAssignment, TeacherAssignmentSchema } from '../teacher-assignments/schemas/teacher-assignment.schema.js';
import { Assignment, AssignmentSchema } from './schemas/assignment.schema.js';
import { AssignmentsController } from './assignments.controller.js';
import { AssignmentsService } from './assignments.service.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Assignment.name, schema: AssignmentSchema },
      { name: SchoolClass.name, schema: SchoolClassSchema },
      { name: AcademicYear.name, schema: AcademicYearSchema },
      { name: Subject.name, schema: SubjectSchema },
      { name: Topic.name, schema: TopicSchema },
      { name: Question.name, schema: QuestionSchema },
      { name: Student.name, schema: StudentSchema },
      { name: Teacher.name, schema: TeacherSchema },
      { name: TeacherAssignment.name, schema: TeacherAssignmentSchema },
    ]),
  ],
  controllers: [AssignmentsController],
  providers: [AssignmentsService],
  exports: [AssignmentsService, MongooseModule],
})
export class AssignmentsModule {}
