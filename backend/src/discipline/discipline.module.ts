import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Student, StudentSchema } from '../students/schemas/student.schema.js';
import { Teacher, TeacherSchema } from '../teachers/schemas/teacher.schema.js';
import { TeacherAssignment, TeacherAssignmentSchema } from '../teacher-assignments/schemas/teacher-assignment.schema.js';
import { DisciplineObservation, DisciplineObservationSchema } from './schemas/discipline-observation.schema.js';
import { DisciplineController } from './discipline.controller.js';
import { DisciplineService } from './discipline.service.js';
@Module({ imports: [MongooseModule.forFeature([{ name: DisciplineObservation.name, schema: DisciplineObservationSchema }, { name: Student.name, schema: StudentSchema }, { name: Teacher.name, schema: TeacherSchema }, { name: TeacherAssignment.name, schema: TeacherAssignmentSchema }])], controllers: [DisciplineController], providers: [DisciplineService], exports: [DisciplineService] })
export class DisciplineModule {}