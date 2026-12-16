import { Module } from '@nestjs/common';
import { AssignmentsModule } from '../assignments/assignments.module.js';
import { HomeworksController } from './homeworks.controller.js';

@Module({
  imports: [AssignmentsModule],
  controllers: [HomeworksController],
})
export class HomeworksModule {}
