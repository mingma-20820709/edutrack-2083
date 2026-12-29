import { Body, Controller, Delete, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { ACADEMIC_STAFF_ROLES, UserRole } from '../users/schemas/user.schema.js';
import {
  CreateLearningIndicatorDto, CreateLearningOutcomeDto, UpdateLearningIndicatorDto, UpdateLearningOutcomeDto,
} from './dto/learning-curriculum-admin.dto.js';
import { LearningCurriculumAdminService } from './learning-curriculum-admin.service.js';

@ApiTags('Learning curriculum administration')
@ApiBearerAuth()
@Controller('learning-activities/admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(...ACADEMIC_STAFF_ROLES, UserRole.PLATFORM_ADMIN)
export class LearningCurriculumAdminController {
  constructor(private readonly service: LearningCurriculumAdminService) {}

  @Post('learning-outcomes')
  createOutcome(@Body() dto: CreateLearningOutcomeDto) { return this.service.createOutcome(dto); }

  @Patch('learning-outcomes/:id')
  updateOutcome(@Param('id') id: string, @Body() dto: UpdateLearningOutcomeDto) { return this.service.updateOutcome(id, dto); }

  @Delete('learning-outcomes/:id')
  archiveOutcome(@Param('id') id: string) { return this.service.archiveOutcome(id); }

  @Post('learning-indicators')
  createIndicator(@Body() dto: CreateLearningIndicatorDto) { return this.service.createIndicator(dto); }

  @Patch('learning-indicators/:id')
  updateIndicator(@Param('id') id: string, @Body() dto: UpdateLearningIndicatorDto) { return this.service.updateIndicator(id, dto); }

  @Delete('learning-indicators/:id')
  archiveIndicator(@Param('id') id: string) { return this.service.archiveIndicator(id); }
}
