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
import { ACADEMIC_STAFF_ROLES, TEACHING_STAFF_ROLES, UserRole } from '../users/schemas/user.schema.js';
import {
  DailyAttendanceQueryDto,
  MonthlyAttendanceQueryDto,
  SaveDailyAttendanceDto,
} from './dto/daily-attendance.dto.js';
import { DailyRecordsService } from './daily-records.service.js';
import { ClassDailyLearningQueryDto, DailyLearningRecordQueryDto, SaveDailyStudentNoteDto } from './dto/daily-learning-record.dto.js';

@ApiTags('Daily attendance')
@ApiBearerAuth()
@Controller('daily-records')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(...ACADEMIC_STAFF_ROLES, UserRole.MANAGER, UserRole.LEVEL_COORDINATOR, ...TEACHING_STAFF_ROLES)
export class DailyRecordsController {
  constructor(private readonly dailyRecordsService: DailyRecordsService) {}

  @Get('classes/:classId/learning')
  getClassDailyLearningOverview(
    @Param('classId') classId: string,
    @Query() query: ClassDailyLearningQueryDto,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.dailyRecordsService.getClassDailyLearningOverview(classId, query.date, query.page ?? 1, query.limit ?? 50, userId, role);
  }

  @Get('classes/:classId/students/:studentId/learning')
  getDailyLearningRecord(
    @Param('classId') classId: string,
    @Param('studentId') studentId: string,
    @Query() query: DailyLearningRecordQueryDto,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.dailyRecordsService.getDailyLearningRecord(studentId, classId, query.date, userId, role);
  }

  @Put('classes/:classId/student-notes')
  saveDailyStudentNote(
    @Param('classId') classId: string,
    @Body() dto: SaveDailyStudentNoteDto,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.dailyRecordsService.saveDailyStudentNote(classId, dto, userId, role);
  }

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

  @Get('classes/:classId/absence-ranking')
  findMonthlyAbsenceRanking(
    @Param('classId') classId: string,
    @Query() query: MonthlyAttendanceQueryDto,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.dailyRecordsService.getMonthlyAbsenceRanking(classId, query, userId, role);
  }

  @Get('classes/:classId/analytics')
  findAttendanceAnalytics(
    @Param('classId') classId: string,
    @Query() query: MonthlyAttendanceQueryDto,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.dailyRecordsService.getAttendanceAnalytics(classId, query, userId, role);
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
  @Roles(...TEACHING_STAFF_ROLES)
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
