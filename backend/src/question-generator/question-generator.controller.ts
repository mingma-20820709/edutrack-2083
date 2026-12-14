import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { ACADEMIC_STAFF_ROLES, UserRole } from '../users/schemas/user.schema.js';
import { GenerateQuestionSetDto, ReplaceGeneratedQuestionDto } from './dto/generate-question-set.dto.js';
import { GenerateForStudentsDto } from './dto/generate-for-students.dto.js';
import { QuestionGeneratorService } from './question-generator.service.js';

@ApiTags('Question Generator')
@ApiBearerAuth()
@Controller('question-generator')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(...ACADEMIC_STAFF_ROLES, UserRole.TEACHER)
export class QuestionGeneratorController {
  constructor(private readonly generator: QuestionGeneratorService) {}

  @Post('generate')
  @ApiOperation({ summary: 'Generate a draft question set by difficulty' })
  generate(
    @Body() dto: GenerateQuestionSetDto,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.generator.generate(dto, userId, role);
  }

  @Post('generate-for-students')
  @ApiOperation({ summary: 'Generate a different question set for each selected student' })
  generateForStudents(
    @Body() dto: GenerateForStudentsDto,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.generator.generateForStudents(dto, userId, role);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a generated question set' })
  findOne(
    @Param('id') id: string,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.generator.findOne(id, userId, role);
  }

  @Post(':id/replace')
  @ApiOperation({ summary: 'Replace a question with an unused question of the same difficulty' })
  replace(
    @Param('id') id: string,
    @Body() dto: ReplaceGeneratedQuestionDto,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.generator.replaceQuestion(id, dto.questionId, userId, role);
  }

  @Patch(':id/save')
  @ApiOperation({ summary: 'Save and lock a generated question set' })
  save(
    @Param('id') id: string,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.generator.save(id, userId, role);
  }
}
