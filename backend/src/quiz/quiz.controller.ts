import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { UserRole } from '../users/schemas/user.schema.js';
import { QuizService } from './quiz.service.js';
import {
  ApproveQuestionDto,
  CreateQuestionDto,
  QueryQuestionsDto,
  UpdateQuestionDto,
} from './dto/index.js';

const questionRoles = [
  UserRole.ADMIN,
  UserRole.TEACHER,
  UserRole.ECA_COORDINATOR,
  UserRole.QUIZ_CLUB_COACH,
  UserRole.ACADEMIC_COORDINATOR,
  UserRole.ACADEMIC_HEAD,
  UserRole.PRINCIPAL,
  UserRole.EXAM_COORDINATOR,
];
const sharedLibraryReaderRoles = [...questionRoles, UserRole.PLATFORM_ADMIN];

@ApiTags('Question Bank')
@ApiBearerAuth()
@Controller('quiz/questions')
@UseGuards(JwtAuthGuard, RolesGuard)
export class QuizController {
  constructor(private readonly quiz: QuizService) {}

  @Roles(...questionRoles)
  @Post()
  create(
    @Body() dto: CreateQuestionDto,
    @CurrentUser('userId') userId: string,
    @CurrentUser('schoolId') schoolId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.quiz.create(dto, userId, schoolId, role);
  }

  @Roles(...questionRoles)
  @Get()
  findAll(
    @CurrentUser('schoolId') schoolId: string,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
    @Query() query: QueryQuestionsDto,
  ) {
    return this.quiz.findAll(schoolId, query, userId, role);
  }

  @Roles(...sharedLibraryReaderRoles)
  @Get('shared-library')
  findSharedQuestions(@Query() query: QueryQuestionsDto, @CurrentUser('role') role: UserRole) {
    return this.quiz.findSharedQuestions(query, role);
  }

  @Roles(...questionRoles)
  @Post(':id/share')
  submitForSharing(
    @Param('id') id: string,
    @CurrentUser('schoolId') schoolId: string,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.quiz.submitForSharing(id, schoolId, userId, role);
  }

  @Roles(UserRole.PLATFORM_ADMIN)
  @Patch('shared-library/:id/review')
  reviewSharedQuestion(
    @Param('id') id: string,
    @Body() dto: ApproveQuestionDto,
    @CurrentUser('userId') reviewerId: string,
  ) {
    return this.quiz.reviewSharedQuestion(id, dto, reviewerId);
  }

  @Roles(...questionRoles)
  @Get(':id')
  findOne(
    @Param('id') id: string,
    @CurrentUser('schoolId') schoolId: string,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.quiz.findOne(id, schoolId, userId, role);
  }

  @Roles(...questionRoles)
  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateQuestionDto,
    @CurrentUser('userId') userId: string,
    @CurrentUser('schoolId') schoolId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.quiz.update(id, dto, userId, schoolId, role);
  }

  @Roles(UserRole.ADMIN, UserRole.ACADEMIC_COORDINATOR, UserRole.ACADEMIC_HEAD, UserRole.PRINCIPAL)
  @Patch(':id/approve')
  approve(
    @Param('id') id: string,
    @Body() dto: ApproveQuestionDto,
    @CurrentUser('userId') userId: string,
    @CurrentUser('schoolId') schoolId: string,
  ) {
    return this.quiz.approve(id, dto, userId, schoolId);
  }

  @Roles(UserRole.ADMIN)
  @Delete(':id')
  remove(
    @Param('id') id: string,
    @CurrentUser('schoolId') schoolId: string,
  ) {
    return this.quiz.remove(id, schoolId);
  }
}
