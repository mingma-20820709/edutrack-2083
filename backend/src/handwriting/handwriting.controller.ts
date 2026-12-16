import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { ACADEMIC_STAFF_ROLES, UserRole } from '../users/schemas/user.schema.js';
import { CreateHandwritingAssessmentDto } from './dto/create-handwriting-assessment.dto.js';
import { type HandwritingActor, HandwritingService } from './handwriting.service.js';

@ApiTags('Handwriting Assessments')
@ApiBearerAuth()
@Controller('handwriting')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(...ACADEMIC_STAFF_ROLES, UserRole.TEACHER)
export class HandwritingController {
  constructor(private readonly handwritingService: HandwritingService) {}

  @Post()
  @ApiOperation({ summary: 'Record a student handwriting assessment' })
  create(@Body() dto: CreateHandwritingAssessmentDto, @CurrentUser() actor: HandwritingActor) {
    return this.handwritingService.create(dto, actor);
  }

  @Get('students/:studentId')
  @ApiOperation({ summary: 'View a student handwriting assessment history' })
  findForStudent(
    @Param('studentId') studentId: string,
    @Query('classId') classId: string | undefined,
    @CurrentUser() actor: HandwritingActor,
  ) {
    return this.handwritingService.findForStudent(studentId, actor, classId);
  }
}
