import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  StudentStatusHistory,
  StudentStatusHistorySchema,
} from './schemas/student-status-history.schema.js';
import { StudentHistoryController } from './student-history.controller.js';
import { StudentHistoryService } from './student-history.service.js';
import { Student, StudentSchema } from '../students/schemas/student.schema.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      {
        name: StudentStatusHistory.name,
        schema: StudentStatusHistorySchema,
      },
      { name: Student.name, schema: StudentSchema },
    ]),
  ],
  controllers: [StudentHistoryController],
  providers: [StudentHistoryService],
  exports: [MongooseModule],
})
export class StudentHistoryModule {}
