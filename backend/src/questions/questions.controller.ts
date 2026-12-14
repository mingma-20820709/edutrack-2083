import {
  Body, Controller, Get, Param, Patch, Post, Query, UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { ACADEMIC_STAFF_ROLES, UserRole } from '../users/schemas/user.schema.js';
import { CreateQuestionDto } from './dto/create-question.dto.js';
import { QueryQuestionsDto } from './dto/query-questions.dto.js';
import { UpdateQuestionDto } from './dto/update-question.dto.js';
import { QuestionsService } from './questions.service.js';

@ApiTags('Learning Question Bank')
@ApiBearerAuth()
@Controller('questions')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(...ACADEMIC_STAFF_ROLES, UserRole.TEACHER)
export class QuestionsController {
  constructor(private readonly questionsService: QuestionsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a draft learning question' })
  create(
    @Body() dto: CreateQuestionDto,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.questionsService.create(dto, userId, role);
  }

  @Get()
  @ApiOperation({ summary: 'Search the learning question bank' })
  findAll(
    @Query() query: QueryQuestionsDto,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.questionsService.findAll(query, userId, role);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a question with teacher-only answer information' })
  findOne(
    @Param('id') id: string,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.questionsService.findOne(id, userId, role);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a question and preserve its previous version' })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateQuestionDto,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.questionsService.update(id, dto, userId, role);
  }

  @Patch(':id/publish')
  @Roles(...ACADEMIC_STAFF_ROLES)
  @ApiOperation({ summary: 'Publish a validated learning question' })
  publish(
    @Param('id') id: string,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.questionsService.publish(id, userId, role);
  }

  @Patch(':id/archive')
  @ApiOperation({ summary: 'Archive a question without deleting its history' })
  archive(
    @Param('id') id: string,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.questionsService.archive(id, userId, role);
  }
}
