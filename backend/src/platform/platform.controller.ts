import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { UserRole } from '../users/schemas/user.schema.js';
import { PlatformService } from './platform.service.js';

@ApiTags('Platform administration')
@ApiBearerAuth()
@Controller('platform')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.PLATFORM_ADMIN)
export class PlatformController {
  constructor(private readonly platformService: PlatformService) {}

  @Get('dashboard/summary')
  summary() {
    return this.platformService.getSummary();
  }

  @Get('schools')
  schools(
    @Query('search') search?: string,
    @Query('status') status?: 'active' | 'inactive',
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.platformService.listSchools({ search, status, page, limit });
  }

  @Get('schools/:id')
  schoolDetail() {
    // Detail endpoint will be added with the school profile and audit workflow.
    return { message: 'School detail endpoint is not available yet.' };
  }
}
