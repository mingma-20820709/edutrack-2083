import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { ACADEMIC_STAFF_ROLES, TEACHING_STAFF_ROLES, UserRole } from '../users/schemas/user.schema.js';
import { StudentProgressReportQueryDto } from './dto/student-progress-report.dto.js';
import { ReportsService } from './reports.service.js';

@ApiTags('Student progress reports')
@ApiBearerAuth()
@Controller('reports')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(...ACADEMIC_STAFF_ROLES, UserRole.MANAGER, UserRole.LEVEL_COORDINATOR, ...TEACHING_STAFF_ROLES, UserRole.STUDENT, UserRole.PARENT)
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('me/progress')\n  @Roles(UserRole.STUDENT)\n  getMyProgress(\n    @Query() query: StudentProgressReportQueryDto,\n    @CurrentUser('userId') userId: string,\n    @CurrentUser('role') role: UserRole,\n  ) {\n    return this.reportsService.getMyProgress(userId, query, role);\n  }\n\n  @Get('students/:studentId/progress')
  getStudentProgress(
    @Param('studentId') studentId: string,
    @Query() query: StudentProgressReportQueryDto,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.reportsService.getStudentProgress(studentId, query, userId, role);
  }
}
