import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { QuizEvent, QuizEventSchema } from './schemas/event.schema.js';
import { EventsController } from './events.controller.js';
import { EventsService } from './events.service.js';
import { AcademicManagementModule } from '../academic-management/academic-management.module.js';
import { Student, StudentSchema } from '../students/schemas/student.schema.js';
import { SchoolClass, SchoolClassSchema } from '../classes/schemas/class.schema.js';
import { House, HouseSchema } from '../houses/schemas/house.schema.js';
import { CompetitionGroup, CompetitionGroupSchema } from '../houses/schemas/competition-group.schema.js';
import { Subject, SubjectSchema } from '../subjects/schemas/subject.schema.js';

@Module({
  imports: [MongooseModule.forFeature([{ name: QuizEvent.name, schema: QuizEventSchema }, { name: Student.name, schema: StudentSchema }, { name: SchoolClass.name, schema: SchoolClassSchema }, { name: House.name, schema: HouseSchema }, { name: CompetitionGroup.name, schema: CompetitionGroupSchema }, { name: Subject.name, schema: SubjectSchema }]), AcademicManagementModule],
  controllers: [EventsController],
  providers: [EventsService],
})
export class EventsModule {}