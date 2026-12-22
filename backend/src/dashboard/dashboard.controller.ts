import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { ACADEMIC_STAFF_ROLES, TEACHING_STAFF_ROLES, UserRole } from '../users/schemas/user.schema.js';
import { DashboardService } from './dashboard.service.js';

@ApiTags('Dashboard')
@ApiBearerAuth()
@Controller('dashboard')
@UseGuards(JwtAuthGuard, RolesGuard)
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('admin')
  @Roles(...ACADEMIC_STAFF_ROLES, UserRole.MANAGER)
  getAdminDashboard(@CurrentUser('role') role: UserRole) {
    return this.dashboardService.getAdminDashboard(role);
  }

  @Get('daily')
  @Roles(...ACADEMIC_STAFF_ROLES, UserRole.MANAGER, ...TEACHING_STAFF_ROLES)
  getDailyTeachingOverview(
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
    @Query('date') date?: string,
  ) {
    return this.dashboardService.getDailyTeachingOverview(userId, role, date);
  }

  @Get('classes/:classId/classwork-analytics')
  @Roles(...ACADEMIC_STAFF_ROLES, UserRole.MANAGER, ...TEACHING_STAFF_ROLES)
  getClassworkAnalytics(
    @Param('classId') classId: string,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.dashboardService.getClassworkAnalytics(classId, userId, role, from, to);
  }

  @Get('student')
  @Roles(UserRole.STUDENT)
  getStudentDashboard(
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.dashboardService.getStudentDashboard(userId, role);
  }

  @Get('parent')
  @Roles(UserRole.PARENT)
  getParentDashboard(
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.dashboardService.getParentDashboard(userId, role);
  }

  @Get('teacher')
  @Roles(...TEACHING_STAFF_ROLES)
  getTeacherDashboard(
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.dashboardService.getTeacherDashboard(userId, role);
  }
}
