import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { UserRole } from '../users/schemas/user.schema.js';
import { CreateGkQuestionDto, QueryGkQuestionsDto, ReviewGkQuestionDto, UpdateGkQuestionDto } from './dto/gk-question.dto.js';
import { GkService } from './gk.service.js';

const gkStaffRoles = [UserRole.ADMIN, UserRole.TEACHER, UserRole.ECA_COORDINATOR, UserRole.QUIZ_CLUB_COACH, UserRole.QUIZ_COORDINATOR, UserRole.QUIZ_ORGANIZER, UserRole.ACADEMIC_COORDINATOR, UserRole.ACADEMIC_HEAD, UserRole.PRINCIPAL];

@ApiTags('Independent GK Bank')
@ApiBearerAuth()
@Controller('gk')
@UseGuards(JwtAuthGuard, RolesGuard)
export class GkController {
  constructor(private readonly gk: GkService) {}

  @Get('categories')
  @Roles(...gkStaffRoles)
  categories(@CurrentUser('schoolId') schoolId: string) {
    return this.gk.categories(schoolId);
  }

  @Get('questions')
  @Roles(...gkStaffRoles)
  findAll(@CurrentUser('schoolId') schoolId: string, @Query() query: QueryGkQuestionsDto) {
    return this.gk.findAll(schoolId, query);
  }

  @Post('questions')
  @Roles(...gkStaffRoles)
  create(@Body() dto: CreateGkQuestionDto, @CurrentUser('userId') userId: string, @CurrentUser('schoolId') schoolId: string, @CurrentUser('role') role: UserRole) {
    return this.gk.create(dto, userId, schoolId, role);
  }

  @Patch('questions/:id')
  @Roles(...gkStaffRoles)
  update(@Param('id') id: string, @Body() dto: UpdateGkQuestionDto, @CurrentUser('userId') userId: string, @CurrentUser('schoolId') schoolId: string, @CurrentUser('role') role: UserRole) {
    return this.gk.update(id, dto, userId, schoolId, role);
  }

  @Patch('questions/:id/review')
  @Roles(UserRole.ADMIN, UserRole.ACADEMIC_COORDINATOR, UserRole.ACADEMIC_HEAD, UserRole.PRINCIPAL)
  review(@Param('id') id: string, @Body() dto: ReviewGkQuestionDto, @CurrentUser('userId') reviewerId: string, @CurrentUser('schoolId') schoolId: string) {
    return this.gk.review(id, dto, reviewerId, schoolId);
  }

  @Delete('questions/:id')
  @Roles(...gkStaffRoles)
  remove(@Param('id') id: string, @CurrentUser('schoolId') schoolId: string, @CurrentUser('userId') userId: string, @CurrentUser('role') role: UserRole) {
    return this.gk.remove(id, schoolId, userId, role);
  }
}
