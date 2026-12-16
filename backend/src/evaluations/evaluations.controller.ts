import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { ACADEMIC_STAFF_ROLES, UserRole } from '../users/schemas/user.schema.js';
import { EvaluationsService, type EvaluationActor } from './evaluations.service.js';
import { EvaluateResponseDto } from './dto/evaluate-response.dto.js';

@ApiTags('Evaluations')
@ApiBearerAuth()
@Controller('evaluations')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(...ACADEMIC_STAFF_ROLES, UserRole.TEACHER)
export class EvaluationsController {
  constructor(private readonly evaluationsService: EvaluationsService) {}

  @Post(':responseId')
  @ApiOperation({ summary: 'Evaluate the latest submitted attempt for a student response' })
  evaluate(
    @Param('responseId') responseId: string,
    @Body() dto: EvaluateResponseDto,
    @CurrentUser() actor: EvaluationActor,
  ) {
    return this.evaluationsService.evaluate(responseId, dto, actor);
  }

  @Get(':responseId/history')
  @ApiOperation({ summary: 'View evaluation revisions and attempt history' })
  history(@Param('responseId') responseId: string, @CurrentUser() actor: EvaluationActor) {
    return this.evaluationsService.history(responseId, actor);
  }
}
