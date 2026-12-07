import {
  Body,
  Controller,
  Get,
  Param,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { UserRole } from '../users/schemas/user.schema.js';
import {
  DailyAttendanceQueryDto,
  MonthlyAttendanceQueryDto,
  SaveDailyAttendanceDto,
} from './dto/daily-attendance.dto.js';
import { DailyRecordsService } from './daily-records.service.js';

@ApiTags('Daily attendance')
@ApiBearerAuth()
@Controller('daily-records')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN, UserRole.ACADEMIC_COORDINATOR, UserRole.TEACHER)
export class DailyRecordsController {
  constructor(private readonly dailyRecordsService: DailyRecordsService) {}

  @Get('classes')
  findClasses(
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.dailyRecordsService.findClasses(userId, role);
  }

  @Get('classes/:classId/dates')
  findMonthlyAttendance(
    @Param('classId') classId: string,
    @Query() query: MonthlyAttendanceQueryDto,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.dailyRecordsService.findMonthlyAttendance(
      classId,
      query,
      userId,
      role,
    );
  }

  @Get('classes/:classId')
  findDailyAttendance(
    @Param('classId') classId: string,
    @Query() query: DailyAttendanceQueryDto,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.dailyRecordsService.findDailyAttendance(
      classId,
      query.date,
      userId,
      role,
    );
  }

  @Put('classes/:classId')
  @Roles(UserRole.TEACHER)
  saveDailyAttendance(
    @Param('classId') classId: string,
    @Body() dto: SaveDailyAttendanceDto,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.dailyRecordsService.saveDailyAttendance(
      classId,
      dto,
      userId,
      role,
    );
  }
}
