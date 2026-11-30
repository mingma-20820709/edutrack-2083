import { Module } from '@nestjs/common';
import { HandwritingController } from './handwriting.controller.js';
import { HandwritingService } from './handwriting.service.js';

@Module({
  controllers: [HandwritingController],
  providers: [HandwritingService]
})
export class HandwritingModule {}
