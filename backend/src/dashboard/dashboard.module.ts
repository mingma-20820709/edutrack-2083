import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Student, StudentSchema } from '../students/schemas/student.schema.js';
import { Teacher, TeacherSchema } from '../teachers/schemas/teacher.schema.js';
import { SchoolClass, SchoolClassSchema } from '../classes/schemas/class.schema.js';
import { TeacherAssignment, TeacherAssignmentSchema } from '../teacher-assignments/schemas/teacher-assignment.schema.js';
import { Assignment, AssignmentSchema } from '../assignments/schemas/assignment.schema.js';
import { ProjectActivity, ProjectActivitySchema } from '../project-activities/schemas/project-activity.schema.js';
import { ProjectSubmission, ProjectSubmissionSchema } from '../project-activities/schemas/project-submission.schema.js';
import { StudentResponse, StudentResponseSchema } from '../responses/schemas/response.schema.js';
import { Evaluation, EvaluationSchema } from '../evaluations/schemas/evaluation.schema.js';
import { DailyAttendance, DailyAttendanceSchema } from '../daily-records/schemas/daily-attendance.schema.js';
import { StudentWeakness, StudentWeaknessSchema } from '../weaknesses/schemas/student-weakness.schema.js';
import { ParentStudent, ParentStudentSchema } from '../parent-students/schemas/parent-student.schema.js';
import { Enrollment, EnrollmentSchema } from '../enrollments/schemas/enrollment.schema.js';
import { Timetable, TimetableSchema } from '../academic-management/schemas/timetable.schema.js';
import { ReportsModule } from '../reports/reports.module.js';
import { DashboardController } from './dashboard.controller.js';
import { DashboardService } from './dashboard.service.js';

@Module({
  imports: [
    ReportsModule,
    MongooseModule.forFeature([
      { name: Student.name, schema: StudentSchema },
      { name: Teacher.name, schema: TeacherSchema },
      { name: SchoolClass.name, schema: SchoolClassSchema },
      { name: TeacherAssignment.name, schema: TeacherAssignmentSchema },
      { name: Assignment.name, schema: AssignmentSchema },
      { name: ProjectActivity.name, schema: ProjectActivitySchema },
      { name: ProjectSubmission.name, schema: ProjectSubmissionSchema },
      { name: StudentResponse.name, schema: StudentResponseSchema },
      { name: Evaluation.name, schema: EvaluationSchema },
      { name: DailyAttendance.name, schema: DailyAttendanceSchema },
      { name: StudentWeakness.name, schema: StudentWeaknessSchema },
      { name: ParentStudent.name, schema: ParentStudentSchema },
      { name: Enrollment.name, schema: EnrollmentSchema },
      { name: Timetable.name, schema: TimetableSchema },
    ]),
  ],
  controllers: [DashboardController],
  providers: [DashboardService],
  exports: [DashboardService],
})
export class DashboardModule {}
