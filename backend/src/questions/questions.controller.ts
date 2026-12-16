import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { ACADEMIC_STAFF_ROLES, UserRole } from '../users/schemas/user.schema.js';
import { CreateQuestionDto } from './dto/create-question.dto.js';
import { QueryQuestionsDto } from './dto/query-questions.dto.js';
import { UpdateQuestionDto } from './dto/update-question.dto.js';
import { QuestionsService, type QuestionActor } from './questions.service.js';

@ApiTags('Question Bank')
@ApiBearerAuth()
@Controller('questions')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(...ACADEMIC_STAFF_ROLES, UserRole.TEACHER)
export class QuestionsController {
  constructor(private readonly questionsService: QuestionsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a draft curriculum question' })
  create(
    @Body() dto: CreateQuestionDto,
    @CurrentUser() actor: QuestionActor,
  ) {
    return this.questionsService.create(dto, actor);
  }

  @Get()
  @ApiOperation({ summary: 'List questions with filters and pagination' })
  findAll(
    @Query() query: QueryQuestionsDto,
    @CurrentUser() actor: QuestionActor,
  ) {
    return this.questionsService.findAll(query, actor);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get question details, including teacher-only answer key fields' })
  findOne(
    @Param('id') id: string,
    @CurrentUser() actor: QuestionActor,
  ) {
    return this.questionsService.findOne(id, actor);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a question; edits to published questions return them to draft' })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateQuestionDto,
    @CurrentUser() actor: QuestionActor,
  ) {
    return this.questionsService.update(id, dto, actor);
  }

  @Patch(':id/publish')
  @ApiOperation({ summary: 'Publish a validated question to the question bank' })
  publish(
    @Param('id') id: string,
    @CurrentUser() actor: QuestionActor,
  ) {
    return this.questionsService.publish(id, actor);
  }

  @Patch(':id/archive')
  @ApiOperation({ summary: 'Archive a question without deleting its history' })
  archive(
    @Param('id') id: string,
    @CurrentUser() actor: QuestionActor,
  ) {
    return this.questionsService.archive(id, actor);
  }
}
