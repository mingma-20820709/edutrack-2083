import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { UserRole } from '../users/schemas/user.schema.js';
import { CreateSchoolEventDto, ListSchoolEventsQueryDto } from './dto/school-events.dto.js';
import { SchoolEventsService } from './school-events.service.js';

const eventManagers = [
  UserRole.ADMIN,
  UserRole.PRINCIPAL,
  UserRole.ACADEMIC_COORDINATOR,
  UserRole.ACADEMIC_HEAD,
  UserRole.EXAM_COORDINATOR,
  UserRole.ECA_COORDINATOR,
  UserRole.QUIZ_COORDINATOR,
  UserRole.QUIZ_ORGANIZER,
  UserRole.QUIZ_CLUB_COACH,
  UserRole.TEACHER,
];

@ApiTags('Activity events')
@ApiBearerAuth()
@Controller('activity-events')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(...eventManagers)
export class SchoolEventsController {
  constructor(private readonly events: SchoolEventsService) {}

  @Post()
  create(
    @Body() dto: CreateSchoolEventDto,
    @CurrentUser('userId') userId: string,
    @CurrentUser('schoolId') schoolId: string,
  ) {
    return this.events.create(dto, userId, schoolId);
  }

  @Get()
  findAll(
    @Query() query: ListSchoolEventsQueryDto,
    @CurrentUser('schoolId') schoolId: string,
  ) {
    return this.events.findAll(query, schoolId);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser('schoolId') schoolId: string) {
    return this.events.findOne(id, schoolId);
  }
}
