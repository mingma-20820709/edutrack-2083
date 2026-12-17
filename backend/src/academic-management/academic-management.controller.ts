import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { ACADEMIC_STAFF_ROLES, TEACHING_STAFF_ROLES, UserRole } from '../users/schemas/user.schema.js';
import {
  CreateBookDto,
  CreatePeriodDto,
  CreateScheduleBreakDto,
  CreateSubjectDto,
  CreateTeacherProfileDto,
  SaveTeacherAssignmentDto,
  SaveTimetableDto,
  UpdatePeriodSettingsDto,
  UpdateBookDto,
  UpdatePeriodDto,
  UpdateScheduleBreakDto,
  UpdateSubjectDto,
  UpdateTeacherProfileDto,
} from './dto/academic-management.dto.js';
import { AcademicManagementService } from './academic-management.service.js';
import { AcademicSessionType } from './schemas/period.schema.js';
import { TimetableDay } from './schemas/timetable.schema.js';
import { TimetableStatus } from './schemas/timetable.schema.js';

@ApiTags('Academic management')
@ApiBearerAuth()
@Controller('academic-management')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(...ACADEMIC_STAFF_ROLES)
export class AcademicManagementController {
  constructor(private readonly academicManagementService: AcademicManagementService) {}

  @Get('teacher-accounts')
  findTeacherAccounts() {
    return this.academicManagementService.findTeacherAccounts();
  }

  @Get('teachers')
  findTeacherProfiles() {
    return this.academicManagementService.findTeacherProfiles();
  }

  @Get('teachers/:id')
  findTeacherProfile(@Param('id') id: string) {
    return this.academicManagementService.findTeacherProfile(id);
  }

  @Post('teachers')
  createTeacherProfile(@Body() dto: CreateTeacherProfileDto) {
    return this.academicManagementService.createTeacherProfile(dto);
  }

  @Patch('teachers/:id')
  updateTeacherProfile(@Param('id') id: string, @Body() dto: UpdateTeacherProfileDto) {
    return this.academicManagementService.updateTeacherProfile(id, dto);
  }

  @Get('subjects')
  @Roles(...ACADEMIC_STAFF_ROLES, UserRole.MANAGER, UserRole.LEVEL_COORDINATOR, ...TEACHING_STAFF_ROLES)
  findSubjects(@Query('classId') classId?: string) {
    return this.academicManagementService.findSubjects(classId);
  }

  @Post('subjects')
  createSubject(@Body() dto: CreateSubjectDto) {
    return this.academicManagementService.createSubject(dto);
  }

  @Patch('subjects/:id')
  updateSubject(@Param('id') id: string, @Body() dto: UpdateSubjectDto) {
    return this.academicManagementService.updateSubject(id, dto);
  }

  @Get('books')
  findBooks(
    @Query('classId') classId?: string,
    @Query('subjectId') subjectId?: string,
  ) {
    return this.academicManagementService.findBooks(classId, subjectId);
  }

  @Post('books')
  createBook(@Body() dto: CreateBookDto) {
    return this.academicManagementService.createBook(dto);
  }

  @Patch('books/:id')
  updateBook(@Param('id') id: string, @Body() dto: UpdateBookDto) {
    return this.academicManagementService.updateBook(id, dto);
  }

  @Get('allocations')
  findAllocations(
    @Query('className') className: string,
    @Query('academicYearId') academicYearId: string,
  ) {
    if (!className?.trim() || !academicYearId) {
      throw new BadRequestException('Select an academic year and class');
    }
    return this.academicManagementService.findAllocations(className, academicYearId);
  }

  @Post('assignments')
  saveAssignment(@Body() dto: SaveTeacherAssignmentDto) {
    return this.academicManagementService.saveAssignment(dto);
  }

  @Delete('assignments/:classId/:subjectId')
  removeAssignment(
    @Param('classId') classId: string,
    @Param('subjectId') subjectId: string,
  ) {
    return this.academicManagementService.removeAssignment(classId, subjectId);
  }

  @Get('periods')
  @Roles(...ACADEMIC_STAFF_ROLES, UserRole.MANAGER, ...TEACHING_STAFF_ROLES)
  findPeriods(
    @Query('academicYearId') academicYearId: string,
    @Query('sessionType') sessionType?: string,
  ) {
    if (!academicYearId) throw new BadRequestException('Select an academic year');
    return this.academicManagementService.findPeriods(
      academicYearId,
      this.parseSessionType(sessionType) ?? AcademicSessionType.REGULAR,
    );
  }

  @Get('period-settings')
  @Roles(...ACADEMIC_STAFF_ROLES, UserRole.MANAGER)
  findPeriodSettings(
    @Query('academicYearId') academicYearId: string,
    @Query('sessionType') sessionType?: string,
  ) {
    if (!academicYearId) throw new BadRequestException('Select an academic year');
    return this.academicManagementService.findPeriodSettings(
      academicYearId,
      this.parseSessionType(sessionType) ?? AcademicSessionType.REGULAR,
    );
  }

  @Put('period-settings')
  @Roles(...ACADEMIC_STAFF_ROLES, UserRole.MANAGER)
  updatePeriodSettings(@Body() dto: UpdatePeriodSettingsDto) {
    return this.academicManagementService.updatePeriodSettings(dto);
  }

  @Get('schedule-breaks')
  @Roles(...ACADEMIC_STAFF_ROLES, UserRole.MANAGER)
  findScheduleBreaks(
    @Query('academicYearId') academicYearId: string,
    @Query('sessionType') sessionType?: string,
  ) {
    if (!academicYearId) throw new BadRequestException('Select an academic year');
    return this.academicManagementService.findScheduleBreaks(
      academicYearId,
      this.parseSessionType(sessionType) ?? AcademicSessionType.REGULAR,
    );
  }

  @Post('schedule-breaks')
  @Roles(...ACADEMIC_STAFF_ROLES, UserRole.MANAGER)
  createScheduleBreak(@Body() dto: CreateScheduleBreakDto) {
    return this.academicManagementService.createScheduleBreak(dto);
  }

  @Patch('schedule-breaks/:id')
  @Roles(...ACADEMIC_STAFF_ROLES, UserRole.MANAGER)
  updateScheduleBreak(@Param('id') id: string, @Body() dto: UpdateScheduleBreakDto) {
    return this.academicManagementService.updateScheduleBreak(id, dto);
  }

  @Delete('schedule-breaks/:id')
  @Roles(...ACADEMIC_STAFF_ROLES, UserRole.MANAGER)
  removeScheduleBreak(@Param('id') id: string) {
    return this.academicManagementService.removeScheduleBreak(id);
  }

  @Post('periods')
  createPeriod(@Body() dto: CreatePeriodDto) {
    return this.academicManagementService.createPeriod(dto);
  }

  @Delete('periods/:id')
  deactivatePeriod(@Param('id') id: string) {
    return this.academicManagementService.deactivatePeriod(id);
  }

  @Patch('periods/:id')
  @Roles(...ACADEMIC_STAFF_ROLES, UserRole.MANAGER)
  updatePeriod(
    @Param('id') id: string,
    @Body() dto: UpdatePeriodDto,
    @CurrentUser('role') role: UserRole,
  ) {
    if (
      role === UserRole.MANAGER &&
      (dto.periodNumber !== undefined || dto.sessionType !== undefined || dto.isActive !== undefined)
    ) {
      throw new ForbiddenException('Managers can only edit period start and end times');
    }
    return this.academicManagementService.updatePeriod(id, dto);
  }

  @Get('timetables')
  findTimetables(
    @Query('academicYearId') academicYearId?: string,
    @Query('status') status?: string,
    @Query('sessionType') sessionType?: string,
    @Query('dayOfWeek') dayOfWeek?: string,
  ) {
    if (status && !Object.values(TimetableStatus).includes(status as TimetableStatus)) {
      throw new BadRequestException('Invalid timetable status');
    }
    return this.academicManagementService.findTimetables(
      academicYearId,
      status as TimetableStatus | undefined,
      this.parseSessionType(sessionType),
      this.parseDayOfWeek(dayOfWeek),
    );
  }

  @Get('my-timetable')
  @Roles(...TEACHING_STAFF_ROLES, UserRole.STUDENT, UserRole.PARENT)
  findMyTimetables(
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
    @Query('academicYearId') academicYearId?: string,
    @Query('sessionType') sessionType?: string,
    @Query('dayOfWeek') dayOfWeek?: string,
  ) {
    return this.academicManagementService.findMyTimetables(
      userId,
      role,
      academicYearId,
      this.parseSessionType(sessionType),
      this.parseDayOfWeek(dayOfWeek),
    );
  }

  @Get('timetables/class/:classId')
  findTimetable(
    @Param('classId') classId: string,
    @Query('academicYearId') academicYearId: string,
    @Query('sessionType') sessionType?: string,
  ) {
    if (!academicYearId) throw new BadRequestException('Select an academic year');
    return this.academicManagementService.findTimetable(
      classId,
      academicYearId,
      this.parseSessionType(sessionType) ?? AcademicSessionType.REGULAR,
    );
  }

  @Put('timetables/class/:classId')
  saveTimetable(@Param('classId') classId: string, @Body() dto: SaveTimetableDto) {
    return this.academicManagementService.saveTimetable(classId, dto);
  }

  @Patch('timetables/:id/publish')
  publishTimetable(@Param('id') id: string) {
    return this.academicManagementService.publishTimetable(id);
  }

  @Patch('timetables/:id/unpublish')
  unpublishTimetable(@Param('id') id: string) {
    return this.academicManagementService.unpublishTimetable(id);
  }

  private parseSessionType(value?: string) {
    if (!value) return undefined;
    if (!Object.values(AcademicSessionType).includes(value as AcademicSessionType)) {
      throw new BadRequestException('Invalid academic session type');
    }
    return value as AcademicSessionType;
  }

  private parseDayOfWeek(value?: string) {
    if (!value) return undefined;
    if (!Object.values(TimetableDay).includes(value as TimetableDay)) {
      throw new BadRequestException('Invalid timetable day');
    }
    return value as TimetableDay;
  }
}
