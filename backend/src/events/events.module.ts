import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { QuizEvent, QuizEventSchema } from './schemas/event.schema.js';
import { SchoolEvent, SchoolEventSchema } from './schemas/school-event.schema.js';
import { EventsController } from './events.controller.js';
import { EventsService } from './events.service.js';
import { SchoolEventsController } from './school-events.controller.js';
import { SchoolEventsService } from './school-events.service.js';
import { AcademicManagementModule } from '../academic-management/academic-management.module.js';
import { Student, StudentSchema } from '../students/schemas/student.schema.js';
import { SchoolClass, SchoolClassSchema } from '../classes/schemas/class.schema.js';
import { House, HouseSchema } from '../houses/schemas/house.schema.js';
import { CompetitionGroup, CompetitionGroupSchema } from '../houses/schemas/competition-group.schema.js';
import { Subject, SubjectSchema } from '../subjects/schemas/subject.schema.js';

@Module({
  imports: [MongooseModule.forFeature([
    { name: QuizEvent.name, schema: QuizEventSchema },
    { name: SchoolEvent.name, schema: SchoolEventSchema },
    { name: Student.name, schema: StudentSchema },
    { name: SchoolClass.name, schema: SchoolClassSchema },
    { name: House.name, schema: HouseSchema },
    { name: CompetitionGroup.name, schema: CompetitionGroupSchema },
    { name: Subject.name, schema: SubjectSchema },
  ]), AcademicManagementModule],
  controllers: [EventsController, SchoolEventsController],
  providers: [EventsService, SchoolEventsService],
  exports: [SchoolEventsService],
})
export class EventsModule {}