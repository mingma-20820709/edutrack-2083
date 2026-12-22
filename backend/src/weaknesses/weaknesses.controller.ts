import { Body, Controller, Get, Param, Patch, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { IsDateString, IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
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

class ScheduleWeaknessFollowUpDto {
  @IsDateString()
  followUpAt: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  followUpNote?: string;
}

@ApiTags('Student Learning Weaknesses')
@ApiBearerAuth()
@Controller('weaknesses')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(...ACADEMIC_STAFF_ROLES, UserRole.TEACHER)
export class WeaknessesController {
  constructor(private readonly weaknessesService: WeaknessesService) {}

  @Get('follow-ups')
  @ApiOperation({ summary: 'List scheduled learning-support reviews visible to the current staff member' })
  findFollowUps(@CurrentUser() actor: WeaknessActor) {
    return this.weaknessesService.findFollowUps(actor);
  }

  @Patch(':id/follow-up/complete')
  @ApiOperation({ summary: 'Record completion of a scheduled learning-support review' })
  completeFollowUp(@Param('id') id: string, @CurrentUser() actor: WeaknessActor) {
    return this.weaknessesService.completeFollowUp(id, actor);
  }

  @Get('students/:studentId')
  @ApiOperation({ summary: 'View a student’s recurring learning weaknesses' })
  findForStudent(
    @Param('studentId') studentId: string,
    @CurrentUser() actor: WeaknessActor,
  ) {
    return this.weaknessesService.findForStudent(studentId, actor);
  }

  @Patch(':id/follow-up')
  @ApiOperation({ summary: 'Schedule a teacher review or follow-up assessment for a learning difficulty' })
  scheduleFollowUp(
    @Param('id') id: string,
    @Body() dto: ScheduleWeaknessFollowUpDto,
    @CurrentUser() actor: WeaknessActor,
  ) {
    return this.weaknessesService.scheduleFollowUp(id, dto.followUpAt, dto.followUpNote, actor);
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
