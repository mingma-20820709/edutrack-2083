import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { ACADEMIC_STAFF_ROLES, UserRole } from '../users/schemas/user.schema.js';
import { CreateBasicSkillObservationDto } from './dto/create-basic-skill-observation.dto.js';
import { BasicSkillsService } from './basic-skills.service.js';
@ApiTags('Basic learning skills') @ApiBearerAuth() @Controller('basic-skills') @UseGuards(JwtAuthGuard, RolesGuard) @Roles(...ACADEMIC_STAFF_ROLES, UserRole.TEACHER)
export class BasicSkillsController {
  constructor(private readonly service: BasicSkillsService) {}
  @Post('students/:studentId') @ApiOperation({ summary: 'Record a dated basic-skill observation' })
  create(@Param('studentId') studentId: string, @Body() dto: CreateBasicSkillObservationDto, @CurrentUser('userId') userId: string, @CurrentUser('role') role: UserRole) { return this.service.create(studentId, dto, userId, role); }
  @Get('students/:studentId') @ApiOperation({ summary: 'View a student’s basic-skill observation history' })
  history(@Param('studentId') studentId: string, @Query('skillCode') skillCode: string | undefined, @CurrentUser('userId') userId: string, @CurrentUser('role') role: UserRole) { return this.service.history(studentId, userId, role, skillCode); }
}