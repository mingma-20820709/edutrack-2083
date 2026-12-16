import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Student, StudentSchema } from '../students/schemas/student.schema.js';
import { SchoolClass, SchoolClassSchema } from '../classes/schemas/class.schema.js';
import { Teacher, TeacherSchema } from '../teachers/schemas/teacher.schema.js';
import { TeacherAssignment, TeacherAssignmentSchema } from '../teacher-assignments/schemas/teacher-assignment.schema.js';
import { HandwritingAssessment, HandwritingAssessmentSchema } from './schemas/handwriting-assessment.schema.js';
import { HandwritingController } from './handwriting.controller.js';
import { HandwritingService } from './handwriting.service.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: HandwritingAssessment.name, schema: HandwritingAssessmentSchema },
      { name: Student.name, schema: StudentSchema },
      { name: SchoolClass.name, schema: SchoolClassSchema },
      { name: Teacher.name, schema: TeacherSchema },
      { name: TeacherAssignment.name, schema: TeacherAssignmentSchema },
    ]),
  ],
  controllers: [HandwritingController],
  providers: [HandwritingService],
  exports: [HandwritingService],
})
export class HandwritingModule {}
