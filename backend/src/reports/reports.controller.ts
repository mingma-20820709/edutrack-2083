import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { ACADEMIC_STAFF_ROLES, TEACHING_STAFF_ROLES, UserRole } from '../users/schemas/user.schema.js';
import { ClassAnalyticsQueryDto, ClassProgressReportQueryDto, StudentProgressReportQueryDto } from './dto/student-progress-report.dto.js';
import { ReportsService } from './reports.service.js';

@ApiTags('Student progress reports')
@ApiBearerAuth()
@Controller('reports')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(...ACADEMIC_STAFF_ROLES, UserRole.MANAGER, UserRole.LEVEL_COORDINATOR, ...TEACHING_STAFF_ROLES, UserRole.STUDENT, UserRole.PARENT)
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('classes/:classId/progress')
  @Roles(...ACADEMIC_STAFF_ROLES, UserRole.MANAGER, UserRole.LEVEL_COORDINATOR, ...TEACHING_STAFF_ROLES)
  getClassProgress(
    @Param('classId') classId: string,
    @Query() query: ClassProgressReportQueryDto,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.reportsService.getClassProgress(classId, query, userId, role);
  }

  @Get('classes/:classId/analytics')
  @Roles(...ACADEMIC_STAFF_ROLES, UserRole.MANAGER, UserRole.LEVEL_COORDINATOR, ...TEACHING_STAFF_ROLES)
  getClassAnalytics(
    @Param('classId') classId: string,
    @Query() query: ClassAnalyticsQueryDto,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.reportsService.getClassAnalytics(classId, query, userId, role);
  }

  @Get('learning-signals')
  @Roles(...ACADEMIC_STAFF_ROLES, UserRole.MANAGER, UserRole.LEVEL_COORDINATOR, ...TEACHING_STAFF_ROLES)
  getLearningSignals(
    @Query('classId') classId: string | undefined,
    @Query('subjectId') subjectId: string | undefined,
    @Query('days') days: string | undefined,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.reportsService.getLearningSignals({ classId, subjectId, days }, userId, role);
  }

  @Get('intervention-monitoring')
  @Roles(...ACADEMIC_STAFF_ROLES, UserRole.MANAGER)
  getSchoolWideInterventionMonitoring(
    @Query('classId') classId: string | undefined,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.reportsService.getSchoolWideInterventionMonitoring({ classId }, userId, role);
  }

  @Get('learning-support')
  @Roles(...ACADEMIC_STAFF_ROLES, UserRole.MANAGER, UserRole.LEVEL_COORDINATOR, ...TEACHING_STAFF_ROLES)
  getLearningSupportAnalytics(
    @Query('classId') classId: string | undefined,
    @Query('subjectId') subjectId: string | undefined,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.reportsService.getLearningSupportAnalytics({ classId, subjectId }, userId, role);
  }

  @Get('me/progress')
  @Roles(UserRole.STUDENT)
  getMyProgress(
    @Query() query: StudentProgressReportQueryDto,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.reportsService.getMyProgress(userId, query, role);
  }

  @Get('students/:studentId/progress')
  getStudentProgress(
    @Param('studentId') studentId: string,
    @Query() query: StudentProgressReportQueryDto,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.reportsService.getStudentProgress(studentId, query, userId, role);
  }
}
