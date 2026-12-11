import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AcademicYear, AcademicYearSchema } from '../academic-years/schemas/academic-year.schema.js';
import { SchoolClass, SchoolClassSchema } from '../classes/schemas/class.schema.js';
import { ParentStudent, ParentStudentSchema } from '../parent-students/schemas/parent-student.schema.js';
import { Student, StudentSchema } from '../students/schemas/student.schema.js';
import { Subject, SubjectSchema } from '../subjects/schemas/subject.schema.js';
import { Teacher, TeacherSchema } from '../teachers/schemas/teacher.schema.js';
import { TeacherAssignment, TeacherAssignmentSchema } from '../teacher-assignments/schemas/teacher-assignment.schema.js';
import { User, UserSchema } from '../users/schemas/user.schema.js';
import { AcademicManagementController } from './academic-management.controller.js';
import { AcademicManagementService } from './academic-management.service.js';
import { Book, BookSchema } from './schemas/book.schema.js';
import { AcademicPeriod, AcademicPeriodSchema } from './schemas/period.schema.js';
import { Timetable, TimetableSchema } from './schemas/timetable.schema.js';
import { ClassPeriodSetting, ClassPeriodSettingSchema } from './schemas/class-period-setting.schema.js';
import { ScheduleBreak, ScheduleBreakSchema } from './schemas/schedule-break.schema.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: AcademicYear.name, schema: AcademicYearSchema },
      { name: SchoolClass.name, schema: SchoolClassSchema },
      { name: Student.name, schema: StudentSchema },
      { name: ParentStudent.name, schema: ParentStudentSchema },
      { name: Subject.name, schema: SubjectSchema },
      { name: Teacher.name, schema: TeacherSchema },
      { name: TeacherAssignment.name, schema: TeacherAssignmentSchema },
      { name: User.name, schema: UserSchema },
      { name: Book.name, schema: BookSchema },
      { name: AcademicPeriod.name, schema: AcademicPeriodSchema },
      { name: ClassPeriodSetting.name, schema: ClassPeriodSettingSchema },
      { name: ScheduleBreak.name, schema: ScheduleBreakSchema },
      { name: Timetable.name, schema: TimetableSchema },
    ]),
  ],
  controllers: [AcademicManagementController],
  providers: [AcademicManagementService],
  exports: [AcademicManagementService],
})
export class AcademicManagementModule {}
