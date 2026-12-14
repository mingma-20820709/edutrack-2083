import { BadRequestException, Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { ACADEMIC_STAFF_ROLES, UserRole } from '../users/schemas/user.schema.js';
import { CreateAssignmentDto } from './dto/create-assignment.dto.js';
import { QueryAssignmentsDto } from './dto/query-assignments.dto.js';
import { UpdateAssignmentDto } from './dto/update-assignment.dto.js';
import { AssignmentKind } from './schemas/assignment.schema.js';
import { AssignmentsService } from './assignments.service.js';

@ApiTags('Assignments')
@ApiBearerAuth()
@Controller('assignments')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(...ACADEMIC_STAFF_ROLES, UserRole.TEACHER)
export class AssignmentsController {
  constructor(private readonly assignments: AssignmentsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a draft classwork or homework assignment' })
  create(
    @Body() dto: CreateAssignmentDto,
    @Query('kind') kind: AssignmentKind,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    if (!Object.values(AssignmentKind).includes(kind)) {
      throw new BadRequestException('Query kind must be classwork or homework');
    }
    return this.assignments.create(kind, dto, userId, role);
  }

  @Get()
  findAll(@Query() query: QueryAssignmentsDto, @CurrentUser('userId') userId: string, @CurrentUser('role') role: UserRole) {
    return this.assignments.findAll(query, userId, role);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser('userId') userId: string, @CurrentUser('role') role: UserRole) {
    return this.assignments.findOne(id, userId, role);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Edit a draft assignment before publishing' })
  update(@Param('id') id: string, @Body() dto: UpdateAssignmentDto, @CurrentUser('userId') userId: string, @CurrentUser('role') role: UserRole) {
    return this.assignments.update(id, dto, userId, role);
  }

  @Patch(':id/publish')
  publish(@Param('id') id: string, @CurrentUser('userId') userId: string, @CurrentUser('role') role: UserRole) {
    return this.assignments.publish(id, userId, role);
  }

  @Patch(':id/close')
  close(@Param('id') id: string, @CurrentUser('userId') userId: string, @CurrentUser('role') role: UserRole) {
    return this.assignments.close(id, userId, role);
  }
}
