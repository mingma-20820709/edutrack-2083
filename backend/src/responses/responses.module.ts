import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AssignmentsModule } from '../assignments/assignments.module.js';
import { Assignment, AssignmentSchema } from '../assignments/schemas/assignment.schema.js';
import { Student, StudentSchema } from '../students/schemas/student.schema.js';
import { StudentResponse, StudentResponseSchema } from './schemas/response.schema.js';
import { ResponsesController } from './responses.controller.js';
import { ResponsesService } from './responses.service.js';

@Module({
  imports: [
    AssignmentsModule,
    MongooseModule.forFeature([
      { name: StudentResponse.name, schema: StudentResponseSchema },
      { name: Student.name, schema: StudentSchema },
      { name: Assignment.name, schema: AssignmentSchema },
    ]),
  ],
  controllers: [ResponsesController],
  providers: [ResponsesService],
  exports: [ResponsesService, MongooseModule],
})
export class ResponsesModule {}
