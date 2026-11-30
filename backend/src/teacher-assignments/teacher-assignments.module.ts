
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  TeacherAssignment,
  TeacherAssignmentSchema,
} from './schemas/teacher-assignment.schema.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      {
        name: TeacherAssignment.name,
        schema: TeacherAssignmentSchema,
      },
    ]),
  ],
  exports: [MongooseModule],
})
export class TeacherAssignmentsModule {}
