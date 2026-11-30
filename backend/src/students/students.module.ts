
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { StudentsController } from './students.controller.js';
import { StudentsService } from './students.service.js';

import {
  Student,
  StudentSchema,
} from './schemas/student.schema.js';

import {
  User,
  UserSchema,
} from '../users/schemas/user.schema.js';

import {
  SchoolClass,
  SchoolClassSchema,
} from '../classes/schemas/class.schema.js';

import {
  ParentStudent,
  ParentStudentSchema,
} from '../parent-students/schemas/parent-student.schema.js';

import { UsersModule } from '../users/users.module.js';

@Module({
  imports: [
    UsersModule,
    MongooseModule.forFeature([
      {
        name: Student.name,
        schema: StudentSchema,
      },
      {
        name: User.name,
        schema: UserSchema,
      },
      {
        name: SchoolClass.name,
        schema: SchoolClassSchema,
      },
      {
        name: ParentStudent.name,
        schema: ParentStudentSchema,
      },
    ]),
  ],
  controllers: [StudentsController],
  providers: [StudentsService],
  exports: [StudentsService],
})
export class StudentsModule {}
