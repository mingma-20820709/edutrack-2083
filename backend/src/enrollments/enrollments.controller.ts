import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { UserRole } from '../users/schemas/user.schema.js';
import { EnrollmentsService } from './enrollments.service.js';
import { CreateEnrollmentDto } from './dto/create-enrollment.dto.js';
import { TransitionEnrollmentDto } from './dto/transition-enrollment.dto.js';
import { EnrollmentStatus } from './schemas/enrollment.schema.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';

@ApiTags('Enrollments')
@ApiBearerAuth()
@Controller('enrollments')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN, UserRole.TEACHER)
export class EnrollmentsController {
  constructor(private readonly enrollmentsService: EnrollmentsService) {}

  @Post()
  @Roles(UserRole.ADMIN)
  create(@Body() dto: CreateEnrollmentDto, @CurrentUser('userId') userId: string) {
    return this.enrollmentsService.create(dto, userId);
  }

  @Get()
  findAll(@Query() query: { studentId?: string; classId?: string; academicYearId?: string; status?: EnrollmentStatus }) {
    return this.enrollmentsService.findAll(query);
  }

  @Get('student/:studentId/history')
  findHistory(@Param('studentId') studentId: string) {
    return this.enrollmentsService.findHistory(studentId);
  }

  @Patch(':id/status')
  @Roles(UserRole.ADMIN)
  transition(@Param('id') id: string, @Body() dto: TransitionEnrollmentDto, @CurrentUser('userId') userId: string) {
    return this.enrollmentsService.transition(id, dto, userId);
  }
}
