import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { ACADEMIC_STAFF_ROLES, UserRole } from '../users/schemas/user.schema.js';
import { CdcMasterCurriculumService } from './cdc-master-curriculum.service.js';

@ApiTags('CDC curriculum')
@ApiBearerAuth()
@Controller('cdc-curriculum')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(...ACADEMIC_STAFF_ROLES)
export class CdcMasterCurriculumController {
  constructor(private readonly service: CdcMasterCurriculumService) {}

  @Get('overview')
  overview(@Query('datasetCode') datasetCode?: string) { return this.service.overview(datasetCode); }

  @Get('catalogue')
  catalogue(@Query() query: Record<string, string>) { return this.service.catalogue(query); }

  @Get('tree')
  tree(@Query() query: Record<string, string>) { return this.service.contentTree(query); }

  @Post('records/:collection')
  @Roles(UserRole.ADMIN, UserRole.ACADEMIC_COORDINATOR, UserRole.ACADEMIC_HEAD, UserRole.PRINCIPAL)
  createDraft(
    @Param('collection') collection: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.service.createDraft(collection, body);
  }

  @Patch('records/:collection/:id')
  @Roles(UserRole.ADMIN, UserRole.ACADEMIC_COORDINATOR, UserRole.ACADEMIC_HEAD, UserRole.PRINCIPAL)
  updateDraft(
    @Param('collection') collection: string,
    @Param('id') id: string,
    @Body() body: Record<string, unknown>,
  ) {
    return this.service.updateDraft(collection, id, body);
  }

  @Get('records/:collection')
  records(@Param('collection') collection: string, @Query() query: Record<string, string>) {
    return this.service.list(collection, query);
  }
}
