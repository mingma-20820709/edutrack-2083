
import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';

import {
  ApiBearerAuth,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';

import { StudentsService } from './students.service.js';

import { CreateStudentDto } from './dto/create-student.dto.js';
import { UpdateStudentDto } from './dto/update-student.dto.js';
import { QueryStudentsDto } from './dto/query-students.dto.js';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { ACADEMIC_STAFF_ROLES, UserRole } from '../users/schemas/user.schema.js';

@ApiTags('Students')
@ApiBearerAuth()
@Controller('students')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(...ACADEMIC_STAFF_ROLES, UserRole.TEACHER, UserRole.ECA_COORDINATOR, UserRole.QUIZ_CLUB_COACH, UserRole.HOUSE_COORDINATOR)
export class StudentsController {
  constructor(
    private readonly studentsService: StudentsService,
  ) {}

  // ----------------------------------
  // CREATE STUDENT
  // ----------------------------------

  @Post()
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Create a student' })
  create(@Body() dto: CreateStudentDto) {
    return this.studentsService.create(dto);
  }

  // ----------------------------------
  // CLASS TEACHER'S OWN CLASS SECTION
  // ----------------------------------

  @Get('my-class')
  @Roles(UserRole.TEACHER)
  @ApiOperation({ summary: 'Get only the active students in the authenticated class teacher section' })
  findMyClassStudents(@CurrentUser('userId') userId: string) {
    return this.studentsService.findMyClassStudents(userId);
  }

  // ----------------------------------
  // GET ALL STUDENTS
  // ----------------------------------

  @Get()
  @ApiOperation({ summary: 'Get all students with filters and pagination' })
  findAll(@Query() query: QueryStudentsDto) {
    return this.studentsService.findAll(query);
  }

  @Get('roster-report')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Get latest two-year class 3 to 5 student roster' })
  getRosterReport() {
    return this.studentsService.getRosterReport();
  }

  // ----------------------------------
  // GET STUDENT BY ID
  // ----------------------------------

  @Get(':id')
  @ApiOperation({ summary: 'Get student by ID' })
  findOne(@Param('id') id: string) {
    return this.studentsService.findOne(id);
  }

  // ----------------------------------
  // UPDATE STUDENT
  // ----------------------------------

  @Patch(':id')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Update student details' })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateStudentDto,
  ) {
    return this.studentsService.update(id, dto);
  }

  // ----------------------------------
  // ACTIVATE STUDENT
  // ----------------------------------

  @Patch(':id/activate')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Activate a student' })
  activate(@Param('id') id: string) {
    return this.studentsService.activate(id);
  }

  // ----------------------------------
  // DEACTIVATE STUDENT
  // ----------------------------------

  @Patch(':id/deactivate')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Deactivate a student' })
  deactivate(@Param('id') id: string) {
    return this.studentsService.deactivate(id);
  }

  // ----------------------------------
  // TRANSFER STUDENT
  // ----------------------------------

  @Patch(':id/transfer')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Mark student as transferred' })
  transfer(@Param('id') id: string) {
    return this.studentsService.transfer(id);
  }

  // ----------------------------------
  // GRADUATE STUDENT
  // ----------------------------------

  @Patch(':id/graduate')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Mark student as graduated' })
  graduate(@Param('id') id: string) {
    return this.studentsService.graduate(id);
  }
}
