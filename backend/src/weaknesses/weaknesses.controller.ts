import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { ACADEMIC_STAFF_ROLES, UserRole } from '../users/schemas/user.schema.js';
import { CreateWeaknessDto } from './dto/create-weakness.dto.js';
import { UpdateWeaknessStatusDto } from './dto/update-weakness-status.dto.js';
import { WeaknessStatus } from './schemas/weakness.schema.js';
import { WeaknessesService } from './weaknesses.service.js';
@ApiTags('Student weaknesses') @ApiBearerAuth() @Controller('weaknesses') @UseGuards(JwtAuthGuard, RolesGuard) @Roles(...ACADEMIC_STAFF_ROLES, UserRole.TEACHER)
export class WeaknessesController {
  constructor(private readonly service: WeaknessesService) {}
  @Post('students/:studentId') @ApiOperation({ summary: 'Record a learning weakness; source-linked records are idempotent' })
  create(@Param('studentId') studentId: string, @Body() dto: CreateWeaknessDto, @CurrentUser('userId') userId: string, @CurrentUser('role') role: UserRole) { return this.service.create(studentId, dto, userId, role); }
  @Get('students/:studentId') @ApiOperation({ summary: 'List a student’s open and historical weaknesses' })
  findForStudent(@Param('studentId') studentId: string, @Query('status') status: WeaknessStatus | undefined, @CurrentUser('userId') userId: string, @CurrentUser('role') role: UserRole) { return this.service.findForStudent(studentId, userId, role, status); }
  @Patch(':id/status') @ApiOperation({ summary: 'Update weakness progress while preserving status history' })
  updateStatus(@Param('id') id: string, @Body() dto: UpdateWeaknessStatusDto, @CurrentUser('userId') userId: string, @CurrentUser('role') role: UserRole) { return this.service.updateStatus(id, dto, userId, role); }
}
