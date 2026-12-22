import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { ACADEMIC_STAFF_ROLES, TEACHING_STAFF_ROLES, UserRole } from '../users/schemas/user.schema.js';
import { ProjectActivitiesService } from './project-activities.service.js';
import { CreateProjectActivityDto } from './dto/create-project-activity.dto.js';
import { QueryProjectActivitiesDto } from './dto/query-project-activities.dto.js';
import { SubmitProjectDto } from './dto/submit-project.dto.js';
import { ReviewProjectDto } from './dto/review-project.dto.js';

interface Actor { userId: string; role: UserRole }
@ApiTags('Project Activities')
@ApiBearerAuth()
@Controller('project-activities')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ProjectActivitiesController {
  constructor(private readonly service: ProjectActivitiesService) {}
  @Post()
  @Roles(...ACADEMIC_STAFF_ROLES, ...TEACHING_STAFF_ROLES)
  @ApiOperation({ summary: 'Create a project activity draft for a class and timetable period' })
  create(@Body() dto: CreateProjectActivityDto, @CurrentUser() actor: Actor) { return this.service.create(dto, actor); }
  @Get()
  @Roles(...ACADEMIC_STAFF_ROLES, ...TEACHING_STAFF_ROLES)
  @ApiOperation({ summary: 'List project activities for staff' })
  findAll(@Query() query: QueryProjectActivitiesDto, @CurrentUser() actor: Actor) { return this.service.findAll(query, actor); }
  @Patch(':id/publish')
  @Roles(...ACADEMIC_STAFF_ROLES, ...TEACHING_STAFF_ROLES)
  publish(@Param('id') id: string, @CurrentUser() actor: Actor) { return this.service.publish(id, actor); }
  @Post(':id/submit')
  @Roles(UserRole.STUDENT)
  @ApiOperation({ summary: 'Submit or update the signed-in student project work' })
  submit(@Param('id') id: string, @Body() dto: SubmitProjectDto, @CurrentUser() actor: Actor) { return this.service.submit(id, dto, actor); }
  @Get(':id/submissions')
  @Roles(...ACADEMIC_STAFF_ROLES, ...TEACHING_STAFF_ROLES)
  @ApiOperation({ summary: 'View student submissions for a project' })
  submissions(@Param('id') id: string, @CurrentUser() actor: Actor) { return this.service.findSubmissions(id, actor); }
  @Patch(':id/submissions/:submissionId/review')
  @Roles(...ACADEMIC_STAFF_ROLES, ...TEACHING_STAFF_ROLES)
  @ApiOperation({ summary: 'Review or return a student project submission' })
  review(@Param('id') id: string, @Param('submissionId') submissionId: string, @Body() dto: ReviewProjectDto, @CurrentUser() actor: Actor) { return this.service.reviewSubmission(id, submissionId, dto, actor); }
  @Get('mine')
  @Roles(UserRole.STUDENT, UserRole.PARENT)
  @ApiOperation({ summary: 'List published projects assigned to the signed-in student or linked children' })
  mine(@CurrentUser() actor: Actor) { return this.service.findMine(actor); }
}