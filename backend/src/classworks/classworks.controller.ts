import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { ACADEMIC_STAFF_ROLES, UserRole } from '../users/schemas/user.schema.js';
import { AssignmentsService, type AssignmentActor } from '../assignments/assignments.service.js';
import { CreateClassworkDto } from './dto/create-classwork.dto.js';

@ApiTags('Classwork')
@ApiBearerAuth()
@Controller('classworks')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(...ACADEMIC_STAFF_ROLES, UserRole.TEACHER)
export class ClassworksController {
  constructor(private readonly assignmentsService: AssignmentsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a classwork draft for a class session' })
  create(@Body() dto: CreateClassworkDto, @CurrentUser() actor: AssignmentActor) {
    return this.assignmentsService.createClasswork(dto, actor);
  }
}
