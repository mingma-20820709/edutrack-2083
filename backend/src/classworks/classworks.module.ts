import { Module } from '@nestjs/common';
import { ClassworksController } from './classworks.controller.js';
import { ClassworksService } from './classworks.service.js';

@Module({
  controllers: [ClassworksController],
  providers: [ClassworksService]
})
export class ClassworksModule {}
