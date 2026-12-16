import { Body, Controller, Get, Param, Patch, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { ACADEMIC_STAFF_ROLES, UserRole } from '../users/schemas/user.schema.js';
import { WeaknessesService, type WeaknessActor } from './weaknesses.service.js';
import { WeaknessStatus } from './schemas/student-weakness.schema.js';

class UpdateWeaknessStatusDto {
  @IsEnum(WeaknessStatus)
  status: WeaknessStatus;
}

@ApiTags('Student Learning Weaknesses')
@ApiBearerAuth()
@Controller('weaknesses')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(...ACADEMIC_STAFF_ROLES, UserRole.TEACHER)
export class WeaknessesController {
  constructor(private readonly weaknessesService: WeaknessesService) {}

  @Get('students/:studentId')
  @ApiOperation({ summary: 'View a student’s recurring learning weaknesses' })
  findForStudent(
    @Param('studentId') studentId: string,
    @CurrentUser() actor: WeaknessActor,
  ) {
    return this.weaknessesService.findForStudent(studentId, actor);
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Mark a learning weakness active, improving, or resolved' })
  updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateWeaknessStatusDto,
    @CurrentUser() actor: WeaknessActor,
  ) {
    return this.weaknessesService.updateStatus(id, dto.status, actor);
  }
}
