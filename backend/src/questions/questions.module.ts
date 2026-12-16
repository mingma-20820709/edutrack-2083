import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { SchoolClass, SchoolClassSchema } from '../classes/schemas/class.schema.js';
import { Subject, SubjectSchema } from '../subjects/schemas/subject.schema.js';
import { Topic, TopicSchema } from '../topics/schemas/topic.schema.js';
import { Teacher, TeacherSchema } from '../teachers/schemas/teacher.schema.js';
import {
  TeacherAssignment,
  TeacherAssignmentSchema,
} from '../teacher-assignments/schemas/teacher-assignment.schema.js';
import {
  CurriculumQuestion,
  CurriculumQuestionSchema,
} from './schemas/question.schema.js';
import { QuestionsController } from './questions.controller.js';
import { QuestionsService } from './questions.service.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: CurriculumQuestion.name, schema: CurriculumQuestionSchema },
      { name: Subject.name, schema: SubjectSchema },
      { name: Topic.name, schema: TopicSchema },
      { name: SchoolClass.name, schema: SchoolClassSchema },
      { name: Teacher.name, schema: TeacherSchema },
      { name: TeacherAssignment.name, schema: TeacherAssignmentSchema },
    ]),
  ],
  controllers: [QuestionsController],
  providers: [QuestionsService],
  exports: [QuestionsService],
})
export class QuestionsModule {}
