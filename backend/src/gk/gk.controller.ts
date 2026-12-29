import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { UserRole } from '../users/schemas/user.schema.js';
import { CreateGkQuestionDto, ImportGkQuestionsDto, QueryGkQuestionsDto, ReviewGkQuestionDto, UpdateGkQuestionDto } from './dto/gk-question.dto.js';
import { GkService } from './gk.service.js';
import { CreateGkKnowledgeRecordDto, GenerateGkQuestionFromKnowledgeDto, ImportGkKnowledgeRecordsDto, QueryGkKnowledgeRecordsDto, ReviewGkKnowledgeRecordDto, UpdateGkKnowledgeRecordDto } from './dto/gk-knowledge-record.dto.js';
import { CreateGkQuestionReportDto, QueryGkQuestionReportsDto, ReviewGkQuestionReportDto } from './dto/gk-question-report.dto.js';

const gkReaderRoles = [
  UserRole.PLATFORM_ADMIN, UserRole.ADMIN, UserRole.TEACHER,
  UserRole.ECA_COORDINATOR, UserRole.QUIZ_CLUB_COACH, UserRole.QUIZ_COORDINATOR,
  UserRole.QUIZ_ORGANIZER, UserRole.ACADEMIC_COORDINATOR, UserRole.ACADEMIC_HEAD,
  UserRole.PRINCIPAL, UserRole.EXAM_COORDINATOR,
];

@ApiTags('Global GK Bank')
@ApiBearerAuth()
@Controller('gk')
@UseGuards(JwtAuthGuard, RolesGuard)
export class GkController {
  constructor(private readonly gk: GkService) {}

  @Get('categories')
  @Roles(...gkReaderRoles)
  categories() {
    return this.gk.categories();
  }

  @Get('questions')
  @Roles(...gkReaderRoles)
  findAll(@Query() query: QueryGkQuestionsDto, @CurrentUser('role') role: UserRole) {
    return this.gk.findAll(query, role);
  }

  @Get('knowledge-records')
  @Roles(...gkReaderRoles)
  knowledgeRecords(@Query() query: QueryGkKnowledgeRecordsDto, @CurrentUser('role') role: UserRole) {
    return this.gk.knowledgeRecords(query, role);
  }

  @Post('question-reports')
  @Roles(
    UserRole.ADMIN, UserRole.TEACHER, UserRole.ECA_COORDINATOR,
    UserRole.QUIZ_CLUB_COACH, UserRole.QUIZ_COORDINATOR, UserRole.QUIZ_ORGANIZER,
    UserRole.ACADEMIC_COORDINATOR, UserRole.ACADEMIC_HEAD, UserRole.PRINCIPAL,
    UserRole.EXAM_COORDINATOR,
  )
  createQuestionReport(
    @Body() dto: CreateGkQuestionReportDto,
    @CurrentUser('userId') userId: string,
    @CurrentUser('schoolId') schoolId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.gk.createQuestionReport(dto, userId, schoolId, role);
  }

  @Get('question-reports')
  @Roles(UserRole.PLATFORM_ADMIN)
  questionReports(@Query() query: QueryGkQuestionReportsDto) {
    return this.gk.questionReports(query);
  }

  @Patch('question-reports/:id/review')
  @Roles(UserRole.PLATFORM_ADMIN)
  reviewQuestionReport(
    @Param('id') id: string,
    @Body() dto: ReviewGkQuestionReportDto,
    @CurrentUser('userId') reviewerId: string,
  ) {
    return this.gk.reviewQuestionReport(id, dto, reviewerId);
  }

  @Post('knowledge-records')
  @Roles(UserRole.PLATFORM_ADMIN)
  createKnowledgeRecord(@Body() dto: CreateGkKnowledgeRecordDto, @CurrentUser('userId') userId: string) {
    return this.gk.createKnowledgeRecord(dto, userId);
  }

  @Post('knowledge-records/import')
  @Roles(UserRole.PLATFORM_ADMIN)
  importKnowledgeRecords(@Body() dto: ImportGkKnowledgeRecordsDto, @CurrentUser('userId') userId: string) {
    return this.gk.importKnowledgeRecords(dto.items, dto.mode, userId);
  }

  @Patch('knowledge-records/:id')
  @Roles(UserRole.PLATFORM_ADMIN)
  updateKnowledgeRecord(@Param('id') id: string, @Body() dto: UpdateGkKnowledgeRecordDto) {
    return this.gk.updateKnowledgeRecord(id, dto);
  }

  @Patch('knowledge-records/:id/review')
  @Roles(UserRole.PLATFORM_ADMIN)
  reviewKnowledgeRecord(@Param('id') id: string, @Body() dto: ReviewGkKnowledgeRecordDto, @CurrentUser('userId') reviewerId: string) {
    return this.gk.reviewKnowledgeRecord(id, dto, reviewerId);
  }

  @Post('questions/generate-from-knowledge')
  @Roles(UserRole.PLATFORM_ADMIN)
  generateFromKnowledge(
    @Body() dto: GenerateGkQuestionFromKnowledgeDto,
    @CurrentUser('userId') userId: string,
  ) {
    return this.gk.generateQuestionFromKnowledge(dto, userId);
  }

  @Post('questions/import')
  @Roles(UserRole.PLATFORM_ADMIN)
  importQuestions(@Body() dto: ImportGkQuestionsDto, @CurrentUser('userId') userId: string) {
    return this.gk.importQuestions(dto.items, dto.mode, userId);
  }

  @Post('questions')
  @Roles(UserRole.PLATFORM_ADMIN)
  create(
    @Body() dto: CreateGkQuestionDto,
    @CurrentUser('userId') userId: string,
  ) {
    return this.gk.create(dto, userId);
  }

  @Patch('questions/:id')
  @Roles(UserRole.PLATFORM_ADMIN)
  update(@Param('id') id: string, @Body() dto: UpdateGkQuestionDto) {
    return this.gk.update(id, dto);
  }

  @Patch('questions/:id/review')
  @Roles(UserRole.PLATFORM_ADMIN)
  review(
    @Param('id') id: string,
    @Body() dto: ReviewGkQuestionDto,
    @CurrentUser('userId') reviewerId: string,
  ) {
    return this.gk.review(id, dto, reviewerId);
  }

  @Delete('questions/:id')
  @Roles(UserRole.PLATFORM_ADMIN)
  remove(@Param('id') id: string) {
    return this.gk.remove(id);
  }
}
