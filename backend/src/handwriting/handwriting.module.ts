import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Student, StudentSchema } from '../students/schemas/student.schema.js';
import { Teacher, TeacherSchema } from '../teachers/schemas/teacher.schema.js';
import { TeacherAssignment, TeacherAssignmentSchema } from '../teacher-assignments/schemas/teacher-assignment.schema.js';
import { HandwritingObservation, HandwritingObservationSchema } from './schemas/handwriting-observation.schema.js';
import { HandwritingController } from './handwriting.controller.js';
import { HandwritingService } from './handwriting.service.js';
@Module({ imports: [MongooseModule.forFeature([{ name: HandwritingObservation.name, schema: HandwritingObservationSchema }, { name: Student.name, schema: StudentSchema }, { name: Teacher.name, schema: TeacherSchema }, { name: TeacherAssignment.name, schema: TeacherAssignmentSchema }])], controllers: [HandwritingController], providers: [HandwritingService], exports: [HandwritingService] })
export class HandwritingModule {}