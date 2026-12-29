import { BadRequestException, Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { ACADEMIC_STAFF_ROLES, UserRole } from '../users/schemas/user.schema.js';
import { CreateCdcStructureDto, UpdateCdcStructureDto } from './dto/cdc-structure.dto.js';
import { CdcCurriculumService } from './cdc-curriculum.service.js';

@ApiTags('CDC curriculum')
@ApiBearerAuth()
@Controller('cdc-curriculum')
export class CdcCurriculumController {
  constructor(private readonly service: CdcCurriculumService) {}

  private filters(query: Record<string, string | undefined>) {
    let grade: number | undefined;
    if (query.grade !== undefined) {
      grade = Number(query.grade);
      if (!Number.isInteger(grade) || grade < 0 || grade > 12) {
        throw new BadRequestException('grade must be an integer between 0 and 12 (0 is reserved for ECED).');
      }
    }

    let limit: number | undefined;
    if (query.limit !== undefined) {
      limit = Number(query.limit);
      if (!Number.isInteger(limit) || limit < 1 || limit > 5000) {
        throw new BadRequestException('limit must be an integer between 1 and 5000.');
      }
    }

    const educationLevel = query.educationLevel?.toUpperCase();
    if (educationLevel && !['ECED', 'BASIC', 'SECONDARY'].includes(educationLevel)) {
      throw new BadRequestException('educationLevel must be ECED, BASIC, or SECONDARY.');
    }
    if (grade === 0 && educationLevel && educationLevel !== 'ECED') {
      throw new BadRequestException('grade 0 can only be queried with educationLevel=ECED.');
    }
    if (grade !== undefined && grade > 0 && educationLevel === 'ECED') {
      throw new BadRequestException('ECED curriculum uses grade 0.');
    }

    return {
      grade,
      subjectCode: query.subjectCode?.trim() || undefined,
      unitCode: query.unitCode?.trim() || undefined,
      lessonCode: query.lessonCode?.trim() || undefined,
      sourceCode: query.sourceCode?.trim() || undefined,
      sourceVersion: query.sourceVersion?.trim() || undefined,
      educationLevel,
      limit,
    };
  }

  @Get('subjects')
  subjects(@Query() query: Record<string, string | undefined>) {
    return this.service.listSubjects(this.filters(query));
  }

  @Get('units')
  units(@Query() query: Record<string, string | undefined>) {
    return this.service.listUnits(this.filters(query));
  }

  @Get('lessons')
  lessons(@Query() query: Record<string, string | undefined>) {
    return this.service.listLessons(this.filters(query));
  }

  @Get('domains')
  domains(@Query() query: Record<string, string | undefined>) {
    return this.service.listDomains(this.filters(query));
  }

  @Get('competencies')
  competencies(@Query() query: Record<string, string | undefined>) {
    return this.service.listCompetencies(this.filters(query));
  }

  @Get('themes')
  themes(@Query() query: Record<string, string | undefined>) {
    return this.service.listThemes(this.filters(query));
  }

  @Post('domains')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(...ACADEMIC_STAFF_ROLES, UserRole.PLATFORM_ADMIN)
  createDomain(@Body() dto: CreateCdcStructureDto) {
    return this.service.createStructure('domain', dto);
  }

  @Patch('domains/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(...ACADEMIC_STAFF_ROLES, UserRole.PLATFORM_ADMIN)
  updateDomain(@Param('id') id: string, @Body() dto: UpdateCdcStructureDto) {
    return this.service.updateStructure('domain', id, dto as unknown as Record<string, unknown>);
  }

  @Delete('domains/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(...ACADEMIC_STAFF_ROLES, UserRole.PLATFORM_ADMIN)
  archiveDomain(@Param('id') id: string) {
    return this.service.archiveStructure('domain', id);
  }

  @Post('competencies')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(...ACADEMIC_STAFF_ROLES, UserRole.PLATFORM_ADMIN)
  createCompetency(@Body() dto: CreateCdcStructureDto) {
    return this.service.createStructure('competency', dto);
  }

  @Patch('competencies/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(...ACADEMIC_STAFF_ROLES, UserRole.PLATFORM_ADMIN)
  updateCompetency(@Param('id') id: string, @Body() dto: UpdateCdcStructureDto) {
    return this.service.updateStructure('competency', id, dto as unknown as Record<string, unknown>);
  }

  @Delete('competencies/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(...ACADEMIC_STAFF_ROLES, UserRole.PLATFORM_ADMIN)
  archiveCompetency(@Param('id') id: string) {
    return this.service.archiveStructure('competency', id);
  }

  @Post('themes')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(...ACADEMIC_STAFF_ROLES, UserRole.PLATFORM_ADMIN)
  createTheme(@Body() dto: CreateCdcStructureDto) {
    return this.service.createStructure('theme', dto);
  }

  @Patch('themes/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(...ACADEMIC_STAFF_ROLES, UserRole.PLATFORM_ADMIN)
  updateTheme(@Param('id') id: string, @Body() dto: UpdateCdcStructureDto) {
    return this.service.updateStructure('theme', id, dto as unknown as Record<string, unknown>);
  }

  @Delete('themes/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(...ACADEMIC_STAFF_ROLES, UserRole.PLATFORM_ADMIN)
  archiveTheme(@Param('id') id: string) {
    return this.service.archiveStructure('theme', id);
  }

  @Get('topics')
  topics(@Query() query: Record<string, string | undefined>) {
    return this.service.listTopics(this.filters(query));
  }
}
