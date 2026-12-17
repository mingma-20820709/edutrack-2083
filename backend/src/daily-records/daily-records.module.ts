import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { SchoolClass, SchoolClassSchema } from '../classes/schemas/class.schema.js';
import { Student, StudentSchema } from '../students/schemas/student.schema.js';
import { User, UserSchema } from '../users/schemas/user.schema.js';
import { DailyRecordsController } from './daily-records.controller.js';
import { DailyRecordsService } from './daily-records.service.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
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
    NotificationsModule,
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
    ]),
  ],
  controllers: [DailyRecordsController],
  providers: [DailyRecordsService],
})
export class DailyRecordsModule {}
