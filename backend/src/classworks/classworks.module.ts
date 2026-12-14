import { Module } from '@nestjs/common';
import { AssignmentsModule } from '../assignments/assignments.module.js';
import { ClassworksController } from './classworks.controller.js';

@Module({
  imports: [AssignmentsModule],
  controllers: [ClassworksController],
})
export class ClassworksModule {}
