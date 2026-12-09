import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { SchoolClass, SchoolClassSchema } from '../classes/schemas/class.schema.js';
import { Student, StudentSchema } from '../students/schemas/student.schema.js';
import { User, UserSchema } from '../users/schemas/user.schema.js';
import { Teacher, TeacherSchema } from '../teachers/schemas/teacher.schema.js';
import { Timetable, TimetableSchema } from '../academic-management/schemas/timetable.schema.js';
import { AcademicPeriod, AcademicPeriodSchema } from '../academic-management/schemas/period.schema.js';
import { DailyRecordsController } from './daily-records.controller.js';
import { DailyRecordsService } from './daily-records.service.js';
import {
  DailyAttendance,
  DailyAttendanceSchema,
} from './schemas/daily-attendance.schema.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: DailyAttendance.name, schema: DailyAttendanceSchema },
      { name: SchoolClass.name, schema: SchoolClassSchema },
      { name: Student.name, schema: StudentSchema },
      { name: User.name, schema: UserSchema },
      { name: Teacher.name, schema: TeacherSchema },
      { name: Timetable.name, schema: TimetableSchema },
      { name: AcademicPeriod.name, schema: AcademicPeriodSchema },
    ]),
  ],
  controllers: [DailyRecordsController],
  providers: [DailyRecordsService],
})
export class DailyRecordsModule {}
