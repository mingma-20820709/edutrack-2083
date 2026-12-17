import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { ACADEMIC_STAFF_ROLES, UserRole } from '../users/schemas/user.schema.js';
import { CreateDisciplineObservationDto } from './dto/create-discipline-observation.dto.js';
import { UpdateDisciplineFollowUpDto } from './dto/update-discipline-follow-up.dto.js';
import { DisciplineService } from './discipline.service.js';

@ApiTags('Discipline')
@ApiBearerAuth()
@Controller('discipline')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(...ACADEMIC_STAFF_ROLES, UserRole.TEACHER)
export class DisciplineController {
  constructor(private readonly disciplineService: DisciplineService) {}

  @Post()
  create(
    @Body() dto: CreateDisciplineObservationDto,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.disciplineService.create(dto, { userId, role });
  }

  @Get('students/:studentId')
  findForStudent(
    @Param('studentId') studentId: string,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
    @Query('classId') classId?: string,
  ) {
    return this.disciplineService.findForStudent(studentId, { userId, role }, classId);
  }

  @Get('classes/:classId')
  findForClassDate(
    @Param('classId') classId: string,
    @Query('date') date: string,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.disciplineService.findForClassDate(classId, date, { userId, role });
  }

  @Patch(':id/follow-up')
  updateFollowUp(
    @Param('id') id: string,
    @Body() dto: UpdateDisciplineFollowUpDto,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.disciplineService.updateFollowUp(id, dto, { userId, role });
  }
}
