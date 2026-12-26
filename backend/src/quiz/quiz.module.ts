import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AcademicManagementModule } from '../academic-management/academic-management.module.js';
import { SchoolEvent, SchoolEventSchema } from '../events/schemas/school-event.schema.js';
import { Student, StudentSchema } from '../students/schemas/student.schema.js';
import { DailyAttendance, DailyAttendanceSchema } from '../daily-records/schemas/daily-attendance.schema.js';
import { ParentStudent, ParentStudentSchema } from '../parent-students/schemas/parent-student.schema.js';
import { SchoolClass, SchoolClassSchema } from '../classes/schemas/class.schema.js';
import { House, HouseSchema } from '../houses/schemas/house.schema.js';
import { CompetitionGroup, CompetitionGroupSchema } from '../houses/schemas/competition-group.schema.js';
import { Subject, SubjectSchema } from '../subjects/schemas/subject.schema.js';
import { EventsController } from './events.controller.js';
import { EventsService } from './events.service.js';
import { QuizEvent, QuizEventSchema } from './schemas/quiz-event.schema.js';
import { Question, QuestionSchema } from './schemas/question.schema.js';
import { SharedAcademicQuestion, SharedAcademicQuestionSchema } from './schemas/shared-academic-question.schema.js';
import { Quiz, QuizSchema } from './schemas/quiz.schema.js';
import { QuizAttempt, QuizAttemptSchema } from './schemas/quiz-attempt.schema.js';
import { QuizRound, QuizRoundSchema } from './schemas/quiz-round.schema.js';
import { GkQuestion, GkQuestionSchema } from '../gk/schemas/gk-question.schema.js';
import { QuizController } from './quiz.controller.js';
import { QuizReferenceDataController } from './quiz-reference-data.controller.js';
import { QuizService } from './quiz.service.js';
import { QuizzesController } from './quizzes.controller.js';
import { QuizzesService } from './quizzes.service.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Question.name, schema: QuestionSchema },
      { name: SharedAcademicQuestion.name, schema: SharedAcademicQuestionSchema },
      { name: Quiz.name, schema: QuizSchema },
      { name: QuizAttempt.name, schema: QuizAttemptSchema },
      { name: QuizRound.name, schema: QuizRoundSchema },
      { name: GkQuestion.name, schema: GkQuestionSchema },
      { name: Student.name, schema: StudentSchema },
      { name: DailyAttendance.name, schema: DailyAttendanceSchema },
      { name: ParentStudent.name, schema: ParentStudentSchema },
      { name: SchoolClass.name, schema: SchoolClassSchema },
      { name: House.name, schema: HouseSchema },
      { name: CompetitionGroup.name, schema: CompetitionGroupSchema },
      { name: QuizEvent.name, schema: QuizEventSchema },
      { name: SchoolEvent.name, schema: SchoolEventSchema },
      { name: Subject.name, schema: SubjectSchema },
    ]),
    AcademicManagementModule,
  ],
  controllers: [QuizController, QuizzesController, EventsController, QuizReferenceDataController],
  providers: [QuizService, QuizzesService, EventsService],
  exports: [QuizService, QuizzesService],
})
export class QuizModule {}
