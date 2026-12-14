import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Student, StudentSchema } from '../students/schemas/student.schema.js';
import { Teacher, TeacherSchema } from '../teachers/schemas/teacher.schema.js';
import { TeacherAssignment, TeacherAssignmentSchema } from '../teacher-assignments/schemas/teacher-assignment.schema.js';
import { BasicSkillObservation, BasicSkillObservationSchema } from './schemas/basic-skill-observation.schema.js';
import { BasicSkillsController } from './basic-skills.controller.js';
import { BasicSkillsService } from './basic-skills.service.js';
@Module({ imports: [MongooseModule.forFeature([{ name: BasicSkillObservation.name, schema: BasicSkillObservationSchema }, { name: Student.name, schema: StudentSchema }, { name: Teacher.name, schema: TeacherSchema }, { name: TeacherAssignment.name, schema: TeacherAssignmentSchema }])], controllers: [BasicSkillsController], providers: [BasicSkillsService], exports: [BasicSkillsService] })
export class BasicSkillsModule {}