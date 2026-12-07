
import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';

import {
  ApiBearerAuth,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';

import { AcademicYearsService } from './academic-years.service.js';

import { CreateAcademicYearDto } from './dto/create-academic-year.dto.js';
import { UpdateAcademicYearDto } from './dto/update-academic-year.dto.js';
import { QueryAcademicYearsDto } from './dto/query-academic-years.dto.js';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { UserRole } from '../users/schemas/user.schema.js';

@ApiTags('Academic Years')
@ApiBearerAuth()
@Controller('academic-years')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN, UserRole.ACADEMIC_COORDINATOR)
export class AcademicYearsController {
  constructor(
    private readonly academicYearsService: AcademicYearsService,
  ) {}

  @Post()
  @Roles(UserRole.ADMIN, UserRole.ACADEMIC_COORDINATOR)
  @ApiOperation({ summary: 'Create an academic year' })
  create(@Body() dto: CreateAcademicYearDto) {
    return this.academicYearsService.create(dto);
  }

  @Get()
  @Roles(UserRole.ADMIN, UserRole.ACADEMIC_COORDINATOR, UserRole.MANAGER)
  @ApiOperation({ summary: 'Get academic years with filters and pagination' })
  findAll(@Query() query: QueryAcademicYearsDto) {
    return this.academicYearsService.findAll(query);
  }

  @Get('current')
  @ApiOperation({ summary: 'Get the current academic year' })
  findCurrent() {
    return this.academicYearsService.findCurrent();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get an academic year by ID' })
  findOne(@Param('id') id: string) {
    return this.academicYearsService.findOne(id);
  }

  @Patch(':id')
  @Roles(UserRole.ADMIN, UserRole.ACADEMIC_COORDINATOR)
  @ApiOperation({ summary: 'Update an academic year' })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateAcademicYearDto,
  ) {
    return this.academicYearsService.update(id, dto);
  }

  @Patch(':id/set-current')
  @Roles(UserRole.ADMIN, UserRole.ACADEMIC_COORDINATOR)
  @ApiOperation({ summary: 'Set an academic year as current' })
  setCurrent(@Param('id') id: string) {
    return this.academicYearsService.setCurrent(id);
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN, UserRole.ACADEMIC_COORDINATOR)
  @ApiOperation({ summary: 'Delete an academic year without enrollments' })
  remove(@Param('id') id: string) {
    return this.academicYearsService.remove(id);
  }
}
