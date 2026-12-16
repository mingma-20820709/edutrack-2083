import { Body, Controller, Get, Param, Patch, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { UserRole } from '../users/schemas/user.schema.js';
import { CredentialRequestStatus } from './schemas/credential-request.schema.js';
import { ReviewCredentialRequestDto } from './dto/review-credential-request.dto.js';
import { UpdateSchoolStatusDto } from './dto/update-school-status.dto.js';
import { PlatformService } from './platform.service.js';

@ApiTags('Platform administration')
@ApiBearerAuth()
@Controller('platform')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.PLATFORM_ADMIN)
export class PlatformController {
  constructor(private readonly platformService: PlatformService) {}

  @Get('dashboard/summary')
  summary() { return this.platformService.getSummary(); }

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
  schoolDetail(@Param('id') id: string) {
    return this.platformService.getSchoolDetail(id);
  }

  @Patch('schools/:id/status')
  updateSchoolStatus(
    @Param('id') id: string,
    @CurrentUser('userId') actorId: string,
    @Body() dto: UpdateSchoolStatusDto,
  ) {
    return this.platformService.updateSchoolStatus(id, actorId, dto.isActive);
  }

  @Get('credential-requests')
  credentialRequests(@Query('status') status?: CredentialRequestStatus) {
    return this.platformService.listCredentialRequests(status);
  }

  @Patch('credential-requests/:id/approve')
  approveCredentialRequest(
    @Param('id') id: string,
    @CurrentUser('userId') reviewerId: string,
    @Body() dto: ReviewCredentialRequestDto,
  ) {
    return this.platformService.reviewCredentialRequest(id, reviewerId, 'approve', dto.reviewNote);
  }

  @Patch('credential-requests/:id/reject')
  rejectCredentialRequest(
    @Param('id') id: string,
    @CurrentUser('userId') reviewerId: string,
    @Body() dto: ReviewCredentialRequestDto,
  ) {
    return this.platformService.reviewCredentialRequest(id, reviewerId, 'reject', dto.reviewNote);
  }
}
