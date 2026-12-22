import { Module } from '@nestjs/common';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { createObserveModule } from '@nestjs/observe';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { DatabaseModule } from './database/database.module.js';
import { UsersModule } from './users/users.module.js';
import { AuthModule } from './auth/auth.module.js';
import { AuditLogsModule } from './audit-logs/audit-logs.module.js';
import { StudentsModule } from './students/students.module.js';
import { TeachersModule } from './teachers/teachers.module.js';
import { ClassesModule } from './classes/classes.module.js';
import { SubjectsModule } from './subjects/subjects.module.js';
import { TopicsModule } from './topics/topics.module.js';
import { QuestionsModule } from './questions/questions.module.js';
import { AssignmentsModule } from './assignments/assignments.module.js';
import { ResponsesModule } from './responses/responses.module.js';
import { EvaluationsModule } from './evaluations/evaluations.module.js';
import { WeaknessesModule } from './weaknesses/weaknesses.module.js';
import { PerformanceModule } from './performance/performance.module.js';
import { ReportsModule } from './reports/reports.module.js';
import { QuestionGeneratorModule } from './question-generator/question-generator.module.js';
import { ClassworksModule } from './classworks/classworks.module.js';
import { HomeworksModule } from './homeworks/homeworks.module.js';
import { DisciplineModule } from './discipline/discipline.module.js';
import { HandwritingModule } from './handwriting/handwriting.module.js';
import { BasicSkillsModule } from './basic-skills/basic-skills.module.js';
import { DailyRecordsModule } from './daily-records/daily-records.module.js';
import { HealthModule } from './health/health.module.js';
import { AcademicYearsModule } from './academic-years/academic-years.module.js';
import { EnrollmentsModule } from './enrollments/enrollments.module.js';
import { TeacherAssignmentsModule } from './teacher-assignments/teacher-assignments.module.js';
import { ParentStudentsModule } from './parent-students/parent-students.module.js';
import { SchoolsModule } from './schools/schools.module.js';
import { SchoolTenantInterceptor } from './schools/school-tenant.interceptor.js';
import { FeesModule } from './fees/fees.module.js';
import { StudentHistoryModule } from './student-history/student-history.module.js';
import { AcademicManagementModule } from './academic-management/academic-management.module.js';
import { EventsModule } from './events/events.module.js';
import { QuizModule } from './quiz/quiz.module.js';
import { HousesModule } from './houses/houses.module.js';
import { DashboardModule } from './dashboard/dashboard.module.js';
import { ProjectActivitiesModule } from './project-activities/project-activities.module.js';
import { NotificationsModule } from './notifications/notifications.module.js';
export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    ThrottlerModule.forRoot([
      { ttl: 60_000, limit: 100 },
    ]),
    // Distributed tracing, auto-correlated logs, request/job metrics, error
    // telemetry, alarms, and more — out of the box. Sign up at https://observe.nestjs.com,
    // then run `npx @nestjs/observe link` to write your key pair into .env.
    ObserveModule.forRoot({
      appKey: process.env.OBSERVE_APP_KEY ?? 'YOUR_APP_KEY',
      appSecret: process.env.OBSERVE_APP_SECRET ?? 'YOUR_APP_SECRET',
      serviceId: 'backend',
    }),
    DatabaseModule,
    SchoolsModule,
    UsersModule,
    AuthModule,
    AuditLogsModule,
    StudentsModule,
    ParentStudentsModule,
    TeachersModule,
    ClassesModule,
    SubjectsModule,
    TopicsModule,
    QuestionsModule,
    AssignmentsModule,
    ResponsesModule,
    EvaluationsModule,
    WeaknessesModule,
    PerformanceModule,
    ReportsModule,
    QuestionGeneratorModule,
    ClassworksModule,
    HomeworksModule,
    DisciplineModule,
    HandwritingModule,
    BasicSkillsModule,
    DailyRecordsModule,
    HealthModule,
    AcademicYearsModule,
    EnrollmentsModule,
    TeacherAssignmentsModule,
    FeesModule,
    StudentHistoryModule,
    AcademicManagementModule,
    EventsModule,
    QuizModule,
    HousesModule,
    DashboardModule,
    ProjectActivitiesModule,
    NotificationsModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: SchoolTenantInterceptor,
    },
  ],
})
export class AppModule {}
