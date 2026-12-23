import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { ACADEMIC_STAFF_ROLES, TEACHING_STAFF_ROLES } from '../users/schemas/user.schema.js';
import { AssignmentsService, type AssignmentActor } from './assignments.service.js';
import { QueryAssignmentsDto } from './dto/query-assignments.dto.js';
import { UpdateAssignmentDto } from './dto/update-assignment.dto.js';
import { CreateClassworkDto } from './dto/create-classwork.dto.js';
import { CreateHomeworkDto } from './dto/create-homework.dto.js';
import { AssignmentKind, AssignmentStatus } from './schemas/assignment.schema.js';
import { AssessmentObservationValue, QuestionAssessmentCriterion } from '../questions/schemas/question.schema.js';

@ApiTags('Assignments')
@ApiBearerAuth()
@Controller('assignments')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(...ACADEMIC_STAFF_ROLES, ...TEACHING_STAFF_ROLES)
export class AssignmentsController {
  constructor(private readonly assignmentsService: AssignmentsService) {}

  @Post('classwork')
  @ApiOperation({ summary: 'Create a classwork draft for a class session' })
  createClasswork(@Body() dto: CreateClassworkDto, @CurrentUser() actor: AssignmentActor) {
    return this.assignmentsService.createClasswork(dto, actor);
  }

  @Post('homework')
  @ApiOperation({ summary: 'Create a homework draft with a due date' })
  createHomework(@Body() dto: CreateHomeworkDto, @CurrentUser() actor: AssignmentActor) {
    return this.assignmentsService.createHomework(dto, actor);
  }

  @Patch(':id/student-records')
  @ApiOperation({ summary: 'Save period-wise classwork performance observations for enrolled students' })
  saveStudentRecords(@Param('id') id: string, @Body() body: { records: Array<{
    studentId: string; completion?: string; timeliness?: string; participation?: string;
    handwriting?: string; bookStatus?: string; remarks?: string;
    questionObservations?: Array<{ questionId: string; criterionResults?: Array<{ criterion: QuestionAssessmentCriterion; value: AssessmentObservationValue; remark?: string }>; remark?: string }>;
  }> }, @CurrentUser() actor: AssignmentActor) {
    return this.assignmentsService.saveClassworkStudentRecords(id, body.records ?? [], actor);
  }

  @Get()
  @ApiOperation({ summary: 'List classwork and homework assignments' })
  findAll(@Query() query: QueryAssignmentsDto, @CurrentUser() actor: AssignmentActor) {
    return this.assignmentsService.findAll(query, actor);
  }

  @Get('homework-check-queue')
  @ApiOperation({ summary: 'List published homework due within a selected review window' })
  homeworkCheckQueue(@Query() query: QueryAssignmentsDto, @CurrentUser() actor: AssignmentActor) {
    return this.assignmentsService.findAll({
      ...query,
      kind: AssignmentKind.HOMEWORK,
      status: AssignmentStatus.PUBLISHED,
    }, actor);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get assignment details without private answer keys' })
  findOne(@Param('id') id: string, @CurrentUser() actor: AssignmentActor) {
    return this.assignmentsService.findOne(id, actor);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Edit draft assignment metadata and dates' })
  update(@Param('id') id: string, @Body() dto: UpdateAssignmentDto, @CurrentUser() actor: AssignmentActor) {
    return this.assignmentsService.updateDraft(id, dto, actor);
  }

  @Patch(':id/publish')
  @ApiOperation({ summary: 'Publish a draft assignment to its selected students' })
  publish(@Param('id') id: string, @CurrentUser() actor: AssignmentActor) {
    return this.assignmentsService.publish(id, actor);
  }

  @Patch(':id/close')
  @ApiOperation({ summary: 'Close a published assignment' })
  close(@Param('id') id: string, @CurrentUser() actor: AssignmentActor) {
    return this.assignmentsService.close(id, actor);
  }
}
