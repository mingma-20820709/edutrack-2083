import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { ProjectActivity, ProjectActivitySchema } from './schemas/project-activity.schema.js';
import { ProjectSubmission, ProjectSubmissionSchema } from './schemas/project-submission.schema.js';
import { SchoolClass, SchoolClassSchema } from '../classes/schemas/class.schema.js';
import { Subject, SubjectSchema } from '../subjects/schemas/subject.schema.js';
import { Topic, TopicSchema } from '../topics/schemas/topic.schema.js';
import { AcademicYear, AcademicYearSchema } from '../academic-years/schemas/academic-year.schema.js';
import { AcademicPeriod, AcademicPeriodSchema } from '../academic-management/schemas/period.schema.js';
import { Timetable, TimetableSchema } from '../academic-management/schemas/timetable.schema.js';
import { Teacher, TeacherSchema } from '../teachers/schemas/teacher.schema.js';
import { TeacherAssignment, TeacherAssignmentSchema } from '../teacher-assignments/schemas/teacher-assignment.schema.js';
import { Enrollment, EnrollmentSchema } from '../enrollments/schemas/enrollment.schema.js';
import { Student, StudentSchema } from '../students/schemas/student.schema.js';
import { ParentStudent, ParentStudentSchema } from '../parent-students/schemas/parent-student.schema.js';
import { ProjectActivitiesController } from './project-activities.controller.js';
import { ProjectActivitiesService } from './project-activities.service.js';
@Module({
 imports: [NotificationsModule, MongooseModule.forFeature([
  { name: ProjectActivity.name, schema: ProjectActivitySchema },
  { name: ProjectSubmission.name, schema: ProjectSubmissionSchema },
  { name: SchoolClass.name, schema: SchoolClassSchema }, { name: Subject.name, schema: SubjectSchema },
  { name: Topic.name, schema: TopicSchema }, { name: AcademicYear.name, schema: AcademicYearSchema },
  { name: AcademicPeriod.name, schema: AcademicPeriodSchema }, { name: Timetable.name, schema: TimetableSchema },
  { name: Teacher.name, schema: TeacherSchema }, { name: TeacherAssignment.name, schema: TeacherAssignmentSchema },
  { name: Enrollment.name, schema: EnrollmentSchema }, { name: Student.name, schema: StudentSchema },
  { name: ParentStudent.name, schema: ParentStudentSchema },
 ])],
 controllers: [ProjectActivitiesController], providers: [ProjectActivitiesService], exports: [ProjectActivitiesService],
})
export class ProjectActivitiesModule {}