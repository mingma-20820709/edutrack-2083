import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { UserRole } from '../users/schemas/user.schema.js';
import { ParentStudentsService } from './parent-students.service.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { ParentStudentWorkflowDto, UpdateParentStudentLinkDto } from './dto/parent-student-workflow.dto.js';
import { QueryParentsDto } from './dto/query-parents.dto.js';

@ApiTags('Parent Students')
@ApiBearerAuth()
@Controller('parent-students')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN, UserRole.TEACHER, UserRole.ACADEMIC_HEAD, UserRole.PRINCIPAL)
export class ParentStudentsController {
  constructor(private readonly parentService: ParentStudentsService) {}

  @Get('me/profile')
  @Roles(UserRole.PARENT)
  getMyProfile(@CurrentUser('userId') userId: string) {
    return this.parentService.getMyChildren(userId);
  }

  @Get('parents')
  findAllParents(@Query() query: QueryParentsDto) {
    return this.parentService.findAllParents(query);
  }

  @Get('parent/:parentId/profile')
  @Roles(UserRole.ADMIN, UserRole.TEACHER, UserRole.ACADEMIC_HEAD, UserRole.PRINCIPAL)
  getProfile(@Param('parentId') parentId: string) {
    return this.parentService.getProfile(parentId);
  }

  @Get('student/:studentId')
  findForStudent(@Param('studentId') studentId: string) {
    return this.parentService.findForStudent(studentId);
  }

  @Post('parent/:parentId/students')
  @Roles(UserRole.ADMIN)
  addStudent(
    @Param('parentId') parentId: string,
    @Body() dto: ParentStudentWorkflowDto,
    @CurrentUser('userId') userId: string,
  ) {
    return this.parentService.addStudent(parentId, dto, userId);
  }

  @Patch('links/:linkId')
  @Roles(UserRole.ADMIN)
  updateLink(@Param('linkId') linkId: string, @Body() dto: UpdateParentStudentLinkDto) {
    return this.parentService.updateLink(linkId, dto);
  }
}
