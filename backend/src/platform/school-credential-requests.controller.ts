import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { UserRole } from '../users/schemas/user.schema.js';
import { CreateCredentialRequestDto } from './dto/create-credential-request.dto.js';
import { PlatformService } from './platform.service.js';

interface RequestUser { userId: string; schoolId: string; role: UserRole; }

@ApiTags('School credential requests')
@ApiBearerAuth()
@Controller('school-admin/credential-requests')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
export class SchoolCredentialRequestsController {
  constructor(private readonly platformService: PlatformService) {}

  @Get()
  list(@CurrentUser() user: RequestUser) {
    return this.platformService.listMyCredentialRequests(user.schoolId, user.userId);
  }

  @Post()
  create(@CurrentUser() user: RequestUser, @Body() dto: CreateCredentialRequestDto) {
    return this.platformService.createCredentialRequest(user.schoolId, user.userId, dto);
  }
}
