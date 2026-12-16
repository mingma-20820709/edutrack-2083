import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { ACADEMIC_STAFF_ROLES, UserRole } from '../users/schemas/user.schema.js';
import { AssignmentsService, type AssignmentActor } from '../assignments/assignments.service.js';
import { CreateHomeworkDto } from './dto/create-homework.dto.js';

@ApiTags('Homework')
@ApiBearerAuth()
@Controller('homeworks')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(...ACADEMIC_STAFF_ROLES, UserRole.TEACHER)
export class HomeworksController {
  constructor(private readonly assignmentsService: AssignmentsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a homework draft with a due date' })
  create(@Body() dto: CreateHomeworkDto, @CurrentUser() actor: AssignmentActor) {
    return this.assignmentsService.createHomework(dto, actor);
  }
}
