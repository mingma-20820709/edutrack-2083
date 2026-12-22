import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { SchoolClass, SchoolClassSchema } from '../classes/schemas/class.schema.js';
import { Subject, SubjectSchema } from '../subjects/schemas/subject.schema.js';
import { Topic, TopicSchema } from '../topics/schemas/topic.schema.js';
import { AcademicYear, AcademicYearSchema } from '../academic-years/schemas/academic-year.schema.js';
import { Student, StudentSchema } from '../students/schemas/student.schema.js';
import { Enrollment, EnrollmentSchema } from '../enrollments/schemas/enrollment.schema.js';
import { Teacher, TeacherSchema } from '../teachers/schemas/teacher.schema.js';
import { TeacherAssignment, TeacherAssignmentSchema } from '../teacher-assignments/schemas/teacher-assignment.schema.js';
import { CurriculumQuestion, CurriculumQuestionSchema } from '../questions/schemas/question.schema.js';
import { Assignment, AssignmentSchema } from './schemas/assignment.schema.js';
import { AssignmentsController } from './assignments.controller.js';
import { AssignmentsService } from './assignments.service.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { AcademicPeriod, AcademicPeriodSchema } from '../academic-management/schemas/period.schema.js';
import { Timetable, TimetableSchema } from '../academic-management/schemas/timetable.schema.js';
import { StudentWeakness, StudentWeaknessSchema } from '../weaknesses/schemas/student-weakness.schema.js';

@Module({
  imports: [
    NotificationsModule,
    MongooseModule.forFeature([
      { name: Assignment.name, schema: AssignmentSchema },
      { name: SchoolClass.name, schema: SchoolClassSchema },
      { name: Subject.name, schema: SubjectSchema },
      { name: Topic.name, schema: TopicSchema },
      { name: AcademicYear.name, schema: AcademicYearSchema },
      { name: Student.name, schema: StudentSchema },
      { name: Enrollment.name, schema: EnrollmentSchema },
      { name: Teacher.name, schema: TeacherSchema },
      { name: TeacherAssignment.name, schema: TeacherAssignmentSchema },
      { name: CurriculumQuestion.name, schema: CurriculumQuestionSchema },
      { name: AcademicPeriod.name, schema: AcademicPeriodSchema },
      { name: Timetable.name, schema: TimetableSchema },
      { name: StudentWeakness.name, schema: StudentWeaknessSchema },
    ]),
  ],
  controllers: [AssignmentsController],
  providers: [AssignmentsService],
  exports: [AssignmentsService, MongooseModule],
})
export class AssignmentsModule {}
