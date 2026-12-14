import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { ACADEMIC_STAFF_ROLES, UserRole } from '../users/schemas/user.schema.js';
import { CreateDisciplineObservationDto } from './dto/create-discipline-observation.dto.js';
import { DisciplineService } from './discipline.service.js';
@ApiTags('Student conduct observations') @ApiBearerAuth() @Controller('discipline') @UseGuards(JwtAuthGuard, RolesGuard) @Roles(...ACADEMIC_STAFF_ROLES, UserRole.TEACHER)
export class DisciplineController {
  constructor(private readonly service: DisciplineService) {}
  @Post('students/:studentId') @ApiOperation({ summary: 'Record a factual, dated student conduct observation' })
  create(@Param('studentId') studentId: string, @Body() dto: CreateDisciplineObservationDto, @CurrentUser('userId') userId: string, @CurrentUser('role') role: UserRole) { return this.service.create(studentId, dto, userId, role); }
  @Get('students/:studentId') @ApiOperation({ summary: 'View dated conduct observations for a student' })
  history(@Param('studentId') studentId: string, @Query('from') from: string | undefined, @Query('to') to: string | undefined, @CurrentUser('userId') userId: string, @CurrentUser('role') role: UserRole) { return this.service.history(studentId, userId, role, from, to); }
}