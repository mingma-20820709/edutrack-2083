import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { ACADEMIC_STAFF_ROLES, UserRole } from '../users/schemas/user.schema.js';
import { EvaluateResponseDto } from './dto/evaluate-response.dto.js';
import { EvaluationsService } from './evaluations.service.js';

@ApiTags('Evaluations')
@ApiBearerAuth()
@Controller('evaluations')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(...ACADEMIC_STAFF_ROLES, UserRole.TEACHER)
export class EvaluationsController {
  constructor(private readonly evaluations: EvaluationsService) {}

  @Post(':responseId')
  @ApiOperation({ summary: 'Evaluate every answer in a student submission' })
  evaluate(
    @Param('responseId') responseId: string,
    @Body() dto: EvaluateResponseDto,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.evaluations.evaluate(responseId, dto, userId, role);
  }

  @Get(':responseId/history')
  history(
    @Param('responseId') responseId: string,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.evaluations.history(responseId, userId, role);
  }
}
