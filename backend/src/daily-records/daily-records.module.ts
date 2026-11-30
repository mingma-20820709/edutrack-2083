import { Module } from '@nestjs/common';
import { DailyRecordsController } from './daily-records.controller.js';
import { DailyRecordsService } from './daily-records.service.js';

@Module({
  controllers: [DailyRecordsController],
  providers: [DailyRecordsService]
})
export class DailyRecordsModule {}
