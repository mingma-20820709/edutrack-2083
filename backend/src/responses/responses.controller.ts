import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { ACADEMIC_STAFF_ROLES, UserRole } from '../users/schemas/user.schema.js';
import { ResponsesService, type ResponseActor } from './responses.service.js';
import { SubmitResponseDto } from './dto/submit-response.dto.js';
import { QuerySubmissionsDto } from './dto/query-submissions.dto.js';

@ApiTags('Student Responses')
@ApiBearerAuth()
@Controller('responses')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ResponsesController {
  constructor(private readonly responsesService: ResponsesService) {}

  @Get('assigned')
  @Roles(UserRole.STUDENT)
  @ApiOperation({ summary: 'List published assignments for the authenticated student' })
  findAssigned(@CurrentUser() actor: ResponseActor) {
    return this.responsesService.findAssigned(actor);
  }

  @Post(':assignmentId/submit')
  @Roles(UserRole.STUDENT)
  @ApiOperation({ summary: 'Submit student responses; read-only activities may be submitted without written answers' })
  submit(
    @Param('assignmentId') assignmentId: string,
    @Body() dto: SubmitResponseDto,
    @CurrentUser() actor: ResponseActor,
  ) {
    return this.responsesService.submit(assignmentId, dto, actor);
  }

  @Get(':assignmentId/mine')
  @Roles(UserRole.STUDENT)
  @ApiOperation({ summary: 'View the authenticated student submission history' })
  findMine(@Param('assignmentId') assignmentId: string, @CurrentUser() actor: ResponseActor) {
    return this.responsesService.findMine(assignmentId, actor);
  }

  @Get(':assignmentId/submissions')
  @Roles(...ACADEMIC_STAFF_ROLES, UserRole.TEACHER)
  @ApiOperation({ summary: 'View the full class submission register, including pending students' })
  findSubmissions(
    @Param('assignmentId') assignmentId: string,
    @Query() query: QuerySubmissionsDto,
    @CurrentUser() actor: ResponseActor,
  ) {
    return this.responsesService.findSubmissions(assignmentId, query, actor);
  }

  @Get(':assignmentId/summary')
  @Roles(...ACADEMIC_STAFF_ROLES, UserRole.TEACHER)
  @ApiOperation({ summary: 'View assignment submission and evaluation progress' })
  getSummary(@Param('assignmentId') assignmentId: string, @CurrentUser() actor: ResponseActor) {
    return this.responsesService.getSummary(assignmentId, actor);
  }
}
