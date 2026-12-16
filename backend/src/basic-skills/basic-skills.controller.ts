import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { ACADEMIC_STAFF_ROLES, UserRole } from '../users/schemas/user.schema.js';
import { BasicSkillsService, type BasicSkillActor } from './basic-skills.service.js';
import { CreateBasicSkillRecordDto } from './dto/create-basic-skill-record.dto.js';

@ApiTags('Basic Learning Skills')
@ApiBearerAuth()
@Controller('basic-skills')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(...ACADEMIC_STAFF_ROLES, UserRole.TEACHER)
export class BasicSkillsController {
  constructor(private readonly basicSkillsService: BasicSkillsService) {}

  @Post()
  @ApiOperation({ summary: 'Record an observed basic learning skill level for a student' })
  create(@Body() dto: CreateBasicSkillRecordDto, @CurrentUser() actor: BasicSkillActor) {
    return this.basicSkillsService.create(dto, actor);
  }

  @Get('students/:studentId')
  @ApiOperation({ summary: 'View a student’s basic learning skill history' })
  findForStudent(
    @Param('studentId') studentId: string,
    @Query('subjectId') subjectId: string | undefined,
    @CurrentUser() actor: BasicSkillActor,
  ) {
    return this.basicSkillsService.findForStudent(studentId, actor, subjectId);
  }
}
