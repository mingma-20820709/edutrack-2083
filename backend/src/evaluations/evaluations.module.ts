import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AssignmentsModule } from '../assignments/assignments.module.js';
import { Assignment, AssignmentSchema } from '../assignments/schemas/assignment.schema.js';
import { StudentResponse, StudentResponseSchema } from '../responses/schemas/response.schema.js';
import { Teacher, TeacherSchema } from '../teachers/schemas/teacher.schema.js';
import { TeacherAssignment, TeacherAssignmentSchema } from '../teacher-assignments/schemas/teacher-assignment.schema.js';
import { Evaluation, EvaluationSchema } from './schemas/evaluation.schema.js';
import { EvaluationsController } from './evaluations.controller.js';
import { EvaluationsService } from './evaluations.service.js';
import { WeaknessesModule } from '../weaknesses/weaknesses.module.js';
import { NotificationsModule } from '../notifications/notifications.module.js';

@Module({
  imports: [
    AssignmentsModule,
    WeaknessesModule,
    NotificationsModule,
    MongooseModule.forFeature([
      { name: Evaluation.name, schema: EvaluationSchema },
      { name: StudentResponse.name, schema: StudentResponseSchema },
      { name: Assignment.name, schema: AssignmentSchema },
      { name: Teacher.name, schema: TeacherSchema },
      { name: TeacherAssignment.name, schema: TeacherAssignmentSchema },
    ]),
  ],
  controllers: [EvaluationsController],
  providers: [EvaluationsService],
  exports: [EvaluationsService],
})
export class EvaluationsModule {}
