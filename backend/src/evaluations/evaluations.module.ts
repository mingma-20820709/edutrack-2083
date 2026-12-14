import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AssignmentsModule } from '../assignments/assignments.module.js';
import { WeaknessesModule } from '../weaknesses/weaknesses.module.js';
import { Assignment, AssignmentSchema } from '../assignments/schemas/assignment.schema.js';
import { StudentResponse, StudentResponseSchema } from '../responses/schemas/response.schema.js';
import { Evaluation, EvaluationSchema } from './schemas/evaluation.schema.js';
import { EvaluationsController } from './evaluations.controller.js';
import { EvaluationsService } from './evaluations.service.js';
@Module({
  imports: [AssignmentsModule, WeaknessesModule, MongooseModule.forFeature([
    { name: Evaluation.name, schema: EvaluationSchema },
    { name: StudentResponse.name, schema: StudentResponseSchema },
    { name: Assignment.name, schema: AssignmentSchema },
  ])],
  controllers: [EvaluationsController],
  providers: [EvaluationsService],
  exports: [EvaluationsService, MongooseModule],
})
export class EvaluationsModule {}