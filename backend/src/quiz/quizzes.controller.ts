import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { ACADEMIC_STAFF_ROLES, TEACHING_STAFF_ROLES, UserRole } from '../users/schemas/user.schema.js';
import { QuizzesService } from './quizzes.service.js';
import { CreateQuizRoundDto, UpdateQuizRoundDto } from './dto/quiz-rounds.dto.js';
import {
  ApproveQuizDto,
  CreateQuizDto,
  FinishAttemptDto,
  GradeAttemptDto,
  JoinQuizDto,
  QueryQuizzesDto,
  SubmitAnswerDto,
  SubmitAudienceAnswerDto,
  UpdateQuizDto,
} from './dto/quizzes.dto.js';

const quizStaffRoles = [
  ...ACADEMIC_STAFF_ROLES,
  ...TEACHING_STAFF_ROLES,
  UserRole.HOUSE_COORDINATOR,
  UserRole.QUIZ_COORDINATOR,
  UserRole.QUIZ_ORGANIZER,
];

const allQuizRoles = [...quizStaffRoles, UserRole.STUDENT, UserRole.PARENT];

@ApiTags('Quizzes & Live Engine')
@ApiBearerAuth()
@Controller('quiz')
@UseGuards(JwtAuthGuard, RolesGuard)
export class QuizzesController {
  constructor(private readonly quizzes: QuizzesService) {}

  @Get('analytics')
  @Roles(...quizStaffRoles)
  getAnalytics(@CurrentUser('schoolId') schoolId: string) {
    return this.quizzes.getAnalytics(schoolId);
  }

  @Get('my-results')
  @Roles(UserRole.STUDENT, UserRole.PARENT)
  getMyResults(
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.quizzes.getMyResults(userId, role);
  }

  @Post('quizzes')
  @Roles(...quizStaffRoles)
  create(
    @Body() dto: CreateQuizDto,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
    @CurrentUser('schoolId') schoolId: string,
  ) {
    return this.quizzes.create(dto, userId, role, schoolId);
  }

  @Get('quizzes')
  @Roles(...allQuizRoles)
  findAll(
    @Query() query: QueryQuizzesDto,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.quizzes.findAll(query, userId, role);
  }

  @Get('quizzes/:id')
  @Roles(...allQuizRoles)
  findOne(
    @Param('id') id: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.quizzes.findOne(id, role);
  }

  @Patch('quizzes/:id')
  @Roles(...quizStaffRoles)
  update(
    @Param('id') id: string,
    @Body() dto: UpdateQuizDto,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
    @CurrentUser('schoolId') schoolId: string,
  ) {
    return this.quizzes.update(id, dto, userId, role, schoolId);
  }

  @Post('migrations/legacy-event-rounds')
  @Roles(UserRole.ADMIN)
  migrateLegacyEventRounds() {
    return this.quizzes.migrateLegacyEventRounds();
  }

  @Get('quizzes/:id/rounds')
  @Roles(...quizStaffRoles)
  findRounds(
    @Param('id') id: string,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.quizzes.findRounds(id, userId, role);
  }

  @Post('quizzes/:id/rounds')
  @Roles(...quizStaffRoles)
  createRound(
    @Param('id') id: string,
    @Body() dto: CreateQuizRoundDto,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.quizzes.createRound(id, dto, userId, role);
  }

  @Post('quizzes/:id/rounds/:roundId/auto-select-questions')
  @Roles(...quizStaffRoles)
  autoSelectRoundQuestions(
    @Param('id') id: string,
    @Param('roundId') roundId: string,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
    @CurrentUser('schoolId') schoolId: string,
  ) {
    return this.quizzes.autoSelectRoundQuestions(id, roundId, userId, role, schoolId);
  }

  @Delete('quizzes/:id/rounds/:roundId')
  @Roles(...quizStaffRoles)
  removeRound(
    @Param('id') id: string,
    @Param('roundId') roundId: string,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.quizzes.removeRound(id, roundId, userId, role);
  }

  @Patch('quizzes/:id/rounds/:roundId')
  @Roles(...quizStaffRoles)
  updateRound(
    @Param('id') id: string,
    @Param('roundId') roundId: string,
    @Body() dto: UpdateQuizRoundDto,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.quizzes.updateRound(id, roundId, dto, userId, role);
  }

  @Patch('quizzes/:id/approve')
  @Roles(...ACADEMIC_STAFF_ROLES)
  approve(
    @Param('id') id: string,
    @Body() dto: ApproveQuizDto,
    @CurrentUser('userId') userId: string,
  ) {
    return this.quizzes.approve(id, dto, userId);
  }

  @Patch('quizzes/:id/archive')
  @Roles(...quizStaffRoles)
  archive(@Param('id') id: string, @CurrentUser('userId') userId: string, @CurrentUser('role') role: UserRole) {
    return this.quizzes.setArchived(id, true, userId, role);
  }

  @Patch('quizzes/:id/restore')
  @Roles(...quizStaffRoles)
  restore(@Param('id') id: string, @CurrentUser('userId') userId: string, @CurrentUser('role') role: UserRole) {
    return this.quizzes.setArchived(id, false, userId, role);
  }

  @Delete('quizzes/:id')
  @Roles(...quizStaffRoles)
  remove(
    @Param('id') id: string,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.quizzes.remove(id, userId, role);
  }

  @Post('quizzes/:id/start')
  @Roles(...quizStaffRoles)
  start(
    @Param('id') id: string,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.quizzes.start(id, userId, role);
  }

  @Post('quizzes/:id/next-question')
  @Roles(...quizStaffRoles)
  nextQuestion(
    @Param('id') id: string,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.quizzes.nextQuestion(id, userId, role);
  }

  @Post('quizzes/:id/reveal')
  @Roles(...quizStaffRoles)
  reveal(
    @Param('id') id: string,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.quizzes.revealAnswer(id, userId, role);
  }

  @Post('quizzes/:id/pause')
  @Roles(...quizStaffRoles)
  pause(
    @Param('id') id: string,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.quizzes.pause(id, userId, role);
  }

  @Post('quizzes/:id/complete')
  @Roles(...quizStaffRoles)
  complete(
    @Param('id') id: string,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.quizzes.complete(id, userId, role);
  }

  @Get('quizzes/:id/live')
  @Roles(...allQuizRoles)
  getLiveState(
    @Param('id') id: string,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.quizzes.getLiveState(id, userId, role);
  }

  @Post('quizzes/:id/join')
  @Roles(...quizStaffRoles, UserRole.STUDENT)
  join(
    @Param('id') id: string,
    @Body() dto: JoinQuizDto,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.quizzes.join(id, dto, userId, role);
  }

  @Post('quizzes/:id/buzz')
  @Roles(UserRole.STUDENT)
  buzz(
    @Param('id') id: string,
    @Body('attemptId') attemptId: string,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.quizzes.buzz(id, attemptId, userId, role);
  }

  @Post('quizzes/:id/submit-answer')
  @Roles(...quizStaffRoles, UserRole.STUDENT)
  submitAnswer(
    @Param('id') id: string,
    @Body() dto: SubmitAnswerDto,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.quizzes.submitAnswer(id, dto, userId, role);
  }

  @Post('quizzes/:id/audience-answer')
  @Roles(...quizStaffRoles)
  submitAudienceAnswer(
    @Param('id') id: string,
    @Body() dto: SubmitAudienceAnswerDto,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.quizzes.submitAudienceAnswer(id, dto, userId, role);
  }

  @Post('quizzes/:id/finish')
  @Roles(...quizStaffRoles, UserRole.STUDENT)
  finishAttempt(
    @Param('id') id: string,
    @Body() dto: FinishAttemptDto,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.quizzes.finishAttempt(id, dto, userId, role);
  }

  @Patch('quizzes/:id/attempts/:attemptId/grade')
  @Roles(...quizStaffRoles)
  gradeAttempt(
    @Param('id') id: string,
    @Param('attemptId') attemptId: string,
    @Body() dto: GradeAttemptDto,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.quizzes.gradeAttempt(id, attemptId, dto, userId, role);
  }

  @Post('quizzes/:id/access-pin')
  @Roles(...quizStaffRoles)
  generateAccessPin(
    @Param('id') id: string,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.quizzes.generateAccessPin(id, userId, role);
  }

  @Delete('quizzes/:id/access-pin')
  @Roles(...quizStaffRoles)
  revokeAccessPin(
    @Param('id') id: string,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.quizzes.revokeAccessPin(id, userId, role);
  }

  @Get('quizzes/:id/selection-question-pool')
  @Roles(...quizStaffRoles)
  getSelectionQuestionPool(
    @Param('id') id: string,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
    @CurrentUser('schoolId') schoolId: string,
  ) {
    return this.quizzes.getSelectionQuestionPool(id, userId, role, schoolId);
  }

  @Get('quizzes/:id/curriculum-options')
  @Roles(...quizStaffRoles)
  getCurriculumOptions(
    @Param('id') id: string,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
    @CurrentUser('schoolId') schoolId: string,
  ) {
    return this.quizzes.getCurriculumOptions(id, userId, role, schoolId);
  }

  @Put('quizzes/:id/selection-assessment')
  @Roles(...quizStaffRoles)
  configureSelectionAssessment(
    @Param('id') id: string,
    @Body() body: { mode: 'online' | 'paper'; topics?: string[]; studentIds?: string[]; questionCount?: number; questionIds?: string[] },
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
    @CurrentUser('schoolId') schoolId: string,
  ) {
    return this.quizzes.configureSelectionAssessment(id, body, userId, role, schoolId);
  }

  @Post('quizzes/:id/selection-assessment/paper-marks')
  @Roles(...quizStaffRoles)
  recordPaperSelectionMarks(
    @Param('id') id: string,
    @Body() body: { results: Array<{ studentId: string; marks: number; absent?: boolean; remarks?: string }> },
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.quizzes.recordPaperSelectionMarks(id, body, userId, role);
  }

  @Post('quizzes/:id/selection-assessment/qualify')
  @Roles(...quizStaffRoles)
  qualifyPaperSelection(
    @Param('id') id: string,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.quizzes.qualifyPaperSelection(id, userId, role);
  }

  @Get('quizzes/:id/selection-roster')
  @Roles(...quizStaffRoles)
  getSelectionRoster(@Param('id') id: string, @CurrentUser('userId') userId: string, @CurrentUser('role') role: UserRole) {
    return this.quizzes.getSelectionRoster(id, userId, role);
  }

  @Get('quizzes/:id/results')
  @Roles(...allQuizRoles)
  getResults(
    @Param('id') id: string,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.quizzes.getResults(id, userId, role);
  }
}
