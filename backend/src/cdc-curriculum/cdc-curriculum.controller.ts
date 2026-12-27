import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { ACADEMIC_STAFF_ROLES } from '../users/schemas/user.schema.js';
import { CdcCurriculumService } from './cdc-curriculum.service.js';

@ApiTags('CDC curriculum')
@ApiBearerAuth()
@Controller('cdc-curriculum')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(...ACADEMIC_STAFF_ROLES)
export class CdcCurriculumController {
  constructor(private readonly service: CdcCurriculumService) {}

  @Get('overview')
  overview(@Query('datasetCode') datasetCode?: string) { return this.service.overview(datasetCode); }

  @Get('tree')
  tree(@Query() query: { datasetCode?: string; datasetVersion?: string; gradeCode?: string; subjectCode?: string; textbookCode?: string }) {
    return this.service.contentTree(query);
  }

  @Get('records/:collection')
  records(@Param('collection') collection: string, @Query() query: { datasetCode?: string; datasetVersion?: string; gradeCode?: string; subjectCode?: string; parentCode?: string; search?: string; limit?: number }) {
    return this.service.list(collection, query);
  }
}
