
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import {
  ParentStudent,
  ParentStudentSchema,
} from './schemas/parent-student.schema.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      {
        name: ParentStudent.name,
        schema: ParentStudentSchema,
      },
    ]),
  ],
  exports: [MongooseModule],
})
export class ParentStudentsModule {}
