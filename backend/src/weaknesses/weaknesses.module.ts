import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Student, StudentSchema } from '../students/schemas/student.schema.js';
import { Teacher, TeacherSchema } from '../teachers/schemas/teacher.schema.js';
import { TeacherAssignment, TeacherAssignmentSchema } from '../teacher-assignments/schemas/teacher-assignment.schema.js';
import { Weakness, WeaknessSchema } from './schemas/weakness.schema.js';
import { WeaknessesController } from './weaknesses.controller.js';
import { WeaknessesService } from './weaknesses.service.js';
@Module({ imports: [MongooseModule.forFeature([{ name: Weakness.name, schema: WeaknessSchema }, { name: Student.name, schema: StudentSchema }, { name: Teacher.name, schema: TeacherSchema }, { name: TeacherAssignment.name, schema: TeacherAssignmentSchema }])], controllers: [WeaknessesController], providers: [WeaknessesService], exports: [WeaknessesService] })
export class WeaknessesModule {}