import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ReportsController } from './reports.controller.js';
import { ReportsService } from './reports.service.js';
import { Student, StudentSchema } from '../students/schemas/student.schema.js';
import { SchoolClass, SchoolClassSchema } from '../classes/schemas/class.schema.js';
import { User, UserSchema } from '../users/schemas/user.schema.js';
import { Teacher, TeacherSchema } from '../teachers/schemas/teacher.schema.js';
import { TeacherAssignment, TeacherAssignmentSchema } from '../teacher-assignments/schemas/teacher-assignment.schema.js';
import { ParentStudent, ParentStudentSchema } from '../parent-students/schemas/parent-student.schema.js';
import { Assignment, AssignmentSchema } from '../assignments/schemas/assignment.schema.js';
import { StudentResponse, StudentResponseSchema } from '../responses/schemas/response.schema.js';
import { Evaluation, EvaluationSchema } from '../evaluations/schemas/evaluation.schema.js';
import { DailyAttendance, DailyAttendanceSchema } from '../daily-records/schemas/daily-attendance.schema.js';
import { BasicSkillRecord, BasicSkillRecordSchema } from '../basic-skills/schemas/basic-skill-record.schema.js';
import { HandwritingAssessment, HandwritingAssessmentSchema } from '../handwriting/schemas/handwriting-assessment.schema.js';
import { StudentWeakness, StudentWeaknessSchema } from '../weaknesses/schemas/student-weakness.schema.js';
import { DisciplineObservation, DisciplineObservationSchema } from '../discipline/schemas/discipline-observation.schema.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Student.name, schema: StudentSchema },
      { name: SchoolClass.name, schema: SchoolClassSchema },
      { name: User.name, schema: UserSchema },
      { name: Teacher.name, schema: TeacherSchema },
      { name: TeacherAssignment.name, schema: TeacherAssignmentSchema },
      { name: ParentStudent.name, schema: ParentStudentSchema },
      { name: Assignment.name, schema: AssignmentSchema },
      { name: StudentResponse.name, schema: StudentResponseSchema },
      { name: Evaluation.name, schema: EvaluationSchema },
      { name: DailyAttendance.name, schema: DailyAttendanceSchema },
      { name: BasicSkillRecord.name, schema: BasicSkillRecordSchema },
      { name: HandwritingAssessment.name, schema: HandwritingAssessmentSchema },
      { name: StudentWeakness.name, schema: StudentWeaknessSchema },
      { name: DisciplineObservation.name, schema: DisciplineObservationSchema },
    ]),
  ],
  controllers: [ReportsController],
  providers: [ReportsService],
  exports: [ReportsService],
})
export class ReportsModule {}
