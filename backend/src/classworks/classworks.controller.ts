import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { ACADEMIC_STAFF_ROLES, UserRole } from '../users/schemas/user.schema.js';
import { CreateAssignmentDto } from '../assignments/dto/create-assignment.dto.js';
import { QueryAssignmentsDto } from '../assignments/dto/query-assignments.dto.js';
import { UpdateAssignmentDto } from '../assignments/dto/update-assignment.dto.js';
import { AssignmentKind } from '../assignments/schemas/assignment.schema.js';
import { AssignmentsService } from '../assignments/assignments.service.js';

@ApiTags('Classwork')
@ApiBearerAuth()
@Controller('classworks')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(...ACADEMIC_STAFF_ROLES, UserRole.TEACHER)
export class ClassworksController {
  constructor(private readonly assignments: AssignmentsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a draft classwork activity for a class session' })
  create(@Body() dto: CreateAssignmentDto, @CurrentUser('userId') userId: string, @CurrentUser('role') role: UserRole) {
    return this.assignments.create(AssignmentKind.CLASSWORK, dto, userId, role);
  }

  @Get()
  findAll(@Query() query: QueryAssignmentsDto, @CurrentUser('userId') userId: string, @CurrentUser('role') role: UserRole) {
    return this.assignments.findAll({ ...query, kind: AssignmentKind.CLASSWORK }, userId, role);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Edit a draft activity before publishing' })
  update(@Param('id') id: string, @Body() dto: UpdateAssignmentDto, @CurrentUser('userId') userId: string, @CurrentUser('role') role: UserRole) {
    return this.assignments.update(id, dto, userId, role);
  }

  @Patch(':id/close')
  @ApiOperation({ summary: 'Close this activity and stop further submissions' })
  close(@Param('id') id: string, @CurrentUser('userId') userId: string, @CurrentUser('role') role: UserRole) {
    return this.assignments.close(id, userId, role);
  }

  @Patch(':id/publish')
  @ApiOperation({ summary: 'Publish a classwork activity' })
  publish(@Param('id') id: string, @CurrentUser('userId') userId: string, @CurrentUser('role') role: UserRole) {
    return this.assignments.publish(id, userId, role);
  }
}
