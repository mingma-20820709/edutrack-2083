import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsDateString, IsEnum, IsIn, IsNumber, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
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


class SupportScoreDto {
  @IsNumber()
  @Min(0)
  score: number;

  @IsNumber()
  @Min(0.01)
  maxScore: number;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string;
}

class AddSupportGoalDto {
  @IsString()
  @MaxLength(300)
  description: string;

  @IsNumber()
  @Min(1)
  @Max(100)
  targetPercentage: number;

  @IsOptional()
  @IsDateString()
  dueAt?: string;
}

class RecordSupportProgressDto extends SupportScoreDto {
  @IsIn(['practice', 'reassessment'])
  evidenceType: 'practice' | 'reassessment';

  @IsOptional()
  @IsString()
  @MaxLength(80)
  interventionId?: string;

}

class ConfirmLearningSignalDto {
  @IsString()
  @MaxLength(80)
  category: string;

  @IsString()
  @MaxLength(240)
  focus: string;

  @IsString()
  studentId: string;

  @IsString()
  classId: string;

  @IsString()
  subjectId: string;
}

class CreateInterventionDto {
  @IsString()
  @MaxLength(80)
  signalCategory: string;

  @IsString()
  @MaxLength(240)
  focus: string;

  @IsIn(['reteach', 'guided_practice', 'small_group', 'worked_examples', 'visual_materials', 'scaffolded_tasks', 'diagnostic_check', 'other'])
  strategy: 'reteach' | 'guided_practice' | 'small_group' | 'worked_examples' | 'visual_materials' | 'scaffolded_tasks' | 'diagnostic_check' | 'other';

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(8)
  @IsString({ each: true })
  activities: string[];

  @IsDateString()
  reviewAt: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  teacherNote?: string;
}

class UpdateInterventionDto {
  @IsIn(['planned', 'active', 'completed', 'changed'])
  status: 'planned' | 'active' | 'completed' | 'changed';

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  outcomeNote?: string;

  @IsOptional()
  @IsDateString()
  reviewAt?: string;
}

class SupportPlanDecisionDto {
  @IsIn(['continue', 'change', 'close'])
  action: 'continue' | 'change' | 'close';

  @IsString()
  @MaxLength(1000)
  note: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  closureOutcome?: string;
}

@ApiTags('Student Learning Weaknesses')
@ApiBearerAuth()
@Controller('weaknesses')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(...ACADEMIC_STAFF_ROLES, UserRole.TEACHER)
export class WeaknessesController {
  constructor(private readonly weaknessesService: WeaknessesService) {}

  @Patch(':id/support-plan/baseline')
  @ApiOperation({ summary: 'Record the baseline assessment for a student learning-support plan' })
  recordSupportBaseline(@Param('id') id: string, @Body() dto: SupportScoreDto, @CurrentUser() actor: WeaknessActor) {
    return this.weaknessesService.recordSupportBaseline(id, dto, actor);
  }

  @Post(':id/support-plan/goals')
  @ApiOperation({ summary: 'Add a measurable learning goal to a support plan' })
  addSupportGoal(@Param('id') id: string, @Body() dto: AddSupportGoalDto, @CurrentUser() actor: WeaknessActor) {
    return this.weaknessesService.addSupportGoal(id, dto, actor);
  }

  @Post(':id/support-plan/progress')
  @ApiOperation({ summary: 'Record practice or reassessment evidence for a support plan' })
  recordSupportProgress(@Param('id') id: string, @Body() dto: RecordSupportProgressDto, @CurrentUser() actor: WeaknessActor) {
    return this.weaknessesService.recordSupportProgress(id, dto, actor);
  }

  @Post('confirm-signal')
  @ApiOperation({ summary: 'Confirm a detected learning signal and create a teacher-reviewed support record' })
  confirmLearningSignal(@Body() dto: ConfirmLearningSignalDto, @CurrentUser() actor: WeaknessActor) {
    return this.weaknessesService.confirmLearningSignal(dto, actor);
  }

  @Post(':id/support-plan/interventions')
  @ApiOperation({ summary: 'Create a teacher-confirmed learning-support intervention' })
  createIntervention(@Param('id') id: string, @Body() dto: CreateInterventionDto, @CurrentUser() actor: WeaknessActor) {
    return this.weaknessesService.createIntervention(id, dto, actor);
  }

  @Patch(':id/support-plan/interventions/:interventionId')
  @ApiOperation({ summary: 'Update an intervention and record its review outcome' })
  updateIntervention(
    @Param('id') id: string,
    @Param('interventionId') interventionId: string,
    @Body() dto: UpdateInterventionDto,
    @CurrentUser() actor: WeaknessActor,
  ) {
    return this.weaknessesService.updateIntervention(id, interventionId, dto, actor);
  }

  @Patch(':id/support-plan/decision')
  @ApiOperation({ summary: 'Continue, revise or close a student learning-support plan' })
  decideSupportPlan(@Param('id') id: string, @Body() dto: SupportPlanDecisionDto, @CurrentUser() actor: WeaknessActor) {
    return this.weaknessesService.decideSupportPlan(id, dto, actor);
  }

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
