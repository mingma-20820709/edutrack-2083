import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { ACADEMIC_STAFF_ROLES, UserRole } from '../users/schemas/user.schema.js';
import { SubmitResponseDto } from './dto/submit-response.dto.js';
import { ResponsesService } from './responses.service.js';

@ApiTags('Student Responses')
@ApiBearerAuth()
@Controller('responses')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ResponsesController {
  constructor(private readonly responses: ResponsesService) {}

  @Get('assigned')
  @Roles(UserRole.STUDENT)
  @ApiOperation({ summary: 'List published classwork and homework assigned to the current student' })
  assigned(@CurrentUser('userId') userId: string) {
    return this.responses.assignedActivities(userId);
  }

  @Post(':assignmentId/submit')
  @Roles(UserRole.STUDENT)
  @ApiOperation({ summary: 'Submit or resubmit answers to an assigned activity' })
  submit(
    @Param('assignmentId') assignmentId: string,
    @Body() dto: SubmitResponseDto,
    @CurrentUser('userId') userId: string,
  ) {
    return this.responses.submit(assignmentId, dto, userId);
  }

  @Get(':assignmentId/mine')
  @Roles(UserRole.STUDENT)
  myResponse(@Param('assignmentId') id: string, @CurrentUser('userId') userId: string) {
    return this.responses.myResponse(id, userId);
  }

  @Get(':assignmentId/summary')
  @Roles(...ACADEMIC_STAFF_ROLES, UserRole.TEACHER)
  @ApiOperation({ summary: 'Get assignment completion, missing work and evaluated-score summary' })
  summary(
    @Param('assignmentId') id: string,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.responses.summaryForAssignment(id, userId, role);
  }

  @Get(':assignmentId/submissions')
  @Roles(...ACADEMIC_STAFF_ROLES, UserRole.TEACHER)
  listForAssignment(
    @Param('assignmentId') id: string,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.responses.listForAssignment(id, userId, role);
  }
}
