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
import { Assignment, AssignmentSchema } from '../assignments/schemas/assignment.schema.js';
import { StudentResponse, StudentResponseSchema } from '../responses/schemas/response.schema.js';
import { Evaluation, EvaluationSchema } from '../evaluations/schemas/evaluation.schema.js';
import { BasicSkillRecord, BasicSkillRecordSchema } from '../basic-skills/schemas/basic-skill-record.schema.js';
import { HandwritingAssessment, HandwritingAssessmentSchema } from '../handwriting/schemas/handwriting-assessment.schema.js';
import { StudentWeakness, StudentWeaknessSchema } from '../weaknesses/schemas/student-weakness.schema.js';
import { DailyStudentNote, DailyStudentNoteSchema } from './schemas/daily-student-note.schema.js';
import { DisciplineObservation, DisciplineObservationSchema } from '../discipline/schemas/discipline-observation.schema.js';
import {
  DailyAttendance,
  DailyAttendanceSchema,
} from './schemas/daily-attendance.schema.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: DailyAttendance.name, schema: DailyAttendanceSchema },
      { name: DailyStudentNote.name, schema: DailyStudentNoteSchema },
      { name: DisciplineObservation.name, schema: DisciplineObservationSchema },
      { name: Assignment.name, schema: AssignmentSchema },
      { name: StudentResponse.name, schema: StudentResponseSchema },
      { name: Evaluation.name, schema: EvaluationSchema },
      { name: BasicSkillRecord.name, schema: BasicSkillRecordSchema },
      { name: HandwritingAssessment.name, schema: HandwritingAssessmentSchema },
      { name: StudentWeakness.name, schema: StudentWeaknessSchema },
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
