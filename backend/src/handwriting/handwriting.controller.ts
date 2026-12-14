import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { ACADEMIC_STAFF_ROLES, UserRole } from '../users/schemas/user.schema.js';
import { CreateHandwritingObservationDto } from './dto/create-handwriting-observation.dto.js';
import { HandwritingService } from './handwriting.service.js';
@ApiTags('Handwriting observations') @ApiBearerAuth() @Controller('handwriting') @UseGuards(JwtAuthGuard, RolesGuard) @Roles(...ACADEMIC_STAFF_ROLES, UserRole.TEACHER)
export class HandwritingController {
  constructor(private readonly service: HandwritingService) {}
  @Post('students/:studentId') @ApiOperation({ summary: 'Record a dated handwriting score and rubric notes' })
  create(@Param('studentId') studentId: string, @Body() dto: CreateHandwritingObservationDto, @CurrentUser('userId') userId: string, @CurrentUser('role') role: UserRole) { return this.service.create(studentId, dto, userId, role); }
  @Get('students/:studentId') @ApiOperation({ summary: 'View handwriting history and progress trend' })
  history(@Param('studentId') studentId: string, @CurrentUser('userId') userId: string, @CurrentUser('role') role: UserRole) { return this.service.history(studentId, userId, role); }
}