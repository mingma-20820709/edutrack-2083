import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { SchoolEvent, SchoolEventSchema } from './schemas/school-event.schema.js';
import { SchoolEventsController } from './school-events.controller.js';
import { SchoolEventsService } from './school-events.service.js';
import { AcademicManagementModule } from '../academic-management/academic-management.module.js';

@Module({
  imports: [MongooseModule.forFeature([
    { name: SchoolEvent.name, schema: SchoolEventSchema },
  ]), AcademicManagementModule],
  controllers: [SchoolEventsController],
  providers: [SchoolEventsService],
  exports: [SchoolEventsService],
})
export class EventsModule {}
