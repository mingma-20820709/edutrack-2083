import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { UserRole } from '../users/schemas/user.schema.js';
import { StudentHistoryService } from './student-history.service.js';

@ApiTags('Student History')
@ApiBearerAuth()
@Controller('student-history')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN, UserRole.TEACHER, UserRole.ACADEMIC_HEAD, UserRole.PRINCIPAL)
export class StudentHistoryController {
  constructor(private readonly historyService: StudentHistoryService) {}

  @Post('change-status')
  @Roles(UserRole.ADMIN)
  changeStatus(
    @Body() dto: { studentId: string; status: string; reason?: string; classId?: string; academicYearId?: string },
    @CurrentUser('userId') userId: string,
  ) {
    return this.historyService.changeStatus(dto, userId);
  }

  @Get('student/:studentId')
  getHistory(@Param('studentId') studentId: string) {
    return this.historyService.getHistory(studentId);
  }
}
