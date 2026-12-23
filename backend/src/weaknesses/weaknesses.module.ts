import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { Teacher, TeacherSchema } from '../teachers/schemas/teacher.schema.js';
import { TeacherAssignment, TeacherAssignmentSchema } from '../teacher-assignments/schemas/teacher-assignment.schema.js';
import { Student, StudentSchema } from '../students/schemas/student.schema.js';
import { StudentWeakness, StudentWeaknessSchema } from './schemas/student-weakness.schema.js';
import { WeaknessesController } from './weaknesses.controller.js';
import { WeaknessesService } from './weaknesses.service.js';

@Module({
  imports: [
    NotificationsModule,
    MongooseModule.forFeature([
      { name: StudentWeakness.name, schema: StudentWeaknessSchema },
      { name: Teacher.name, schema: TeacherSchema },
      { name: TeacherAssignment.name, schema: TeacherAssignmentSchema },
      { name: Student.name, schema: StudentSchema },
    ]),
  ],
  controllers: [WeaknessesController],
  providers: [WeaknessesService],
  exports: [WeaknessesService],
})
export class WeaknessesModule {}
