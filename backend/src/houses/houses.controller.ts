import { Body, Controller, Get, Param, Patch, Post, Put, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ArrayMaxSize, ArrayUnique, IsArray, IsEnum, IsMongoId, IsNumber, IsOptional, Min } from 'class-validator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { ACADEMIC_STAFF_ROLES, TEACHING_STAFF_ROLES, UserRole } from '../users/schemas/user.schema.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { HousesService } from './houses.service.js';
import {
  CreateCompetitionGroupDto,
  CreateHouseRecommendationDto,
  DecideGroupApplicantDto,
  GroupApplyDto,
  ReviewHouseRecommendationDto,
  ScoreGroupApplicantsDto,
  UpdateCompetitionGroupDto,
  UpdateHouseSettingsDto,
} from './dto/houses-groups.dto.js';

class AssignHouseStudentsDto {
  @IsArray() @ArrayUnique() @ArrayMaxSize(100) @IsMongoId({ each: true }) studentIds: string[];
}

class AssignHouseCoordinatorDto {
  @IsOptional() @IsMongoId() coordinatorId?: string;
}

class AutoAllocateStudentsDto {
  @IsNumber() @Min(1) membersPerHouse: number;
  @IsOptional() @IsArray() @ArrayUnique() @ArrayMaxSize(500) @IsMongoId({ each: true }) studentIds?: string[];
  @IsOptional() @IsMongoId() classId?: string;
  @IsOptional() @IsEnum(['male', 'female']) gender?: 'male' | 'female';
}

const staffAndCoordinators = [
  ...ACADEMIC_STAFF_ROLES,
  ...TEACHING_STAFF_ROLES,
  UserRole.HOUSE_COORDINATOR,
  UserRole.QUIZ_COORDINATOR,
  UserRole.QUIZ_ORGANIZER,
];

@ApiTags('Houses & Groups')
@ApiBearerAuth()
@Controller('houses')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(...staffAndCoordinators)
export class HousesController {
  constructor(private readonly housesService: HousesService) {}

  @Get()
  @Roles(...staffAndCoordinators, UserRole.STUDENT, UserRole.PARENT)
  findAll() {
    return this.housesService.findAll();
  }

  @Get('coordinators')
  findCoordinators() {
    return this.housesService.findCoordinators();
  }

  // ---------------------------------------------------------------------------
  // House Recommendations (placed before :id routes so paths don't collide)
  // ---------------------------------------------------------------------------

  @Get('recommendations')
  findRecommendations(@CurrentUser('userId') userId: string, @CurrentUser('role') role: UserRole) {
    return this.housesService.findRecommendations(userId, role);
  }

  @Post('recommendations')
  @Roles(...ACADEMIC_STAFF_ROLES, UserRole.TEACHER, UserRole.ECA_COORDINATOR, UserRole.QUIZ_CLUB_COACH, UserRole.QUIZ_COORDINATOR, UserRole.QUIZ_ORGANIZER)
  recommendForHouse(
    @Body() dto: CreateHouseRecommendationDto,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.housesService.recommendForHouse(dto, userId, role);
  }

  @Patch('recommendations/:id/review')
  @Roles(...ACADEMIC_STAFF_ROLES, UserRole.HOUSE_COORDINATOR)
  reviewRecommendation(
    @Param('id') id: string,
    @Body() dto: ReviewHouseRecommendationDto,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.housesService.reviewRecommendation(id, dto, userId, role);
  }

  // ---------------------------------------------------------------------------
  // Competition Groups (separate temporary groups for events/selection tests)
  // ---------------------------------------------------------------------------

  @Get('groups')
  @Roles(...staffAndCoordinators, UserRole.STUDENT, UserRole.PARENT)
  findGroups(@Query('eventId') eventId?: string) {
    return this.housesService.findGroups(eventId);
  }

  @Post('groups')
  @Roles(...ACADEMIC_STAFF_ROLES, UserRole.TEACHER, UserRole.ECA_COORDINATOR, UserRole.QUIZ_CLUB_COACH, UserRole.QUIZ_COORDINATOR, UserRole.QUIZ_ORGANIZER)
  createGroup(
    @Body() dto: CreateCompetitionGroupDto,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.housesService.createGroup(dto, userId, role);
  }

  @Patch('groups/:id')
  @Roles(...ACADEMIC_STAFF_ROLES, UserRole.TEACHER, UserRole.ECA_COORDINATOR, UserRole.QUIZ_CLUB_COACH, UserRole.QUIZ_COORDINATOR, UserRole.QUIZ_ORGANIZER)
  updateGroup(
    @Param('id') id: string,
    @Body() dto: UpdateCompetitionGroupDto,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.housesService.updateGroup(id, dto, userId, role);
  }

  @Post('groups/:id/apply')
  @Roles(...staffAndCoordinators, UserRole.STUDENT)
  applyToGroup(
    @Param('id') id: string,
    @Body() dto: GroupApplyDto,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.housesService.applyToGroup(id, dto.studentId, userId, role);
  }

  @Post('groups/:id/score')
  @Roles(...ACADEMIC_STAFF_ROLES, UserRole.TEACHER, UserRole.ECA_COORDINATOR, UserRole.QUIZ_CLUB_COACH, UserRole.QUIZ_COORDINATOR, UserRole.QUIZ_ORGANIZER)
  scoreGroupApplicants(
    @Param('id') id: string,
    @Body() dto: ScoreGroupApplicantsDto,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.housesService.scoreGroupApplicants(id, dto, userId, role);
  }

  @Post('groups/:id/finalize-selection')
  @Roles(...ACADEMIC_STAFF_ROLES, UserRole.TEACHER, UserRole.ECA_COORDINATOR, UserRole.QUIZ_CLUB_COACH, UserRole.QUIZ_COORDINATOR, UserRole.QUIZ_ORGANIZER)
  finalizeGroupSelection(
    @Param('id') id: string,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.housesService.finalizeGroupSelection(id, userId, role);
  }

  @Patch('groups/:id/applicants/:studentId')
  @Roles(...ACADEMIC_STAFF_ROLES, UserRole.TEACHER, UserRole.ECA_COORDINATOR, UserRole.QUIZ_CLUB_COACH, UserRole.QUIZ_COORDINATOR, UserRole.QUIZ_ORGANIZER)
  decideGroupApplicant(
    @Param('id') id: string,
    @Param('studentId') studentId: string,
    @Body() dto: DecideGroupApplicantDto,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.housesService.decideGroupApplicant(id, studentId, dto, userId, role);
  }

  // ---------------------------------------------------------------------------
  // Permanent Houses Endpoints
  // ---------------------------------------------------------------------------

  @Get(':id/members')
  findMembers(@Param('id') id: string, @CurrentUser('userId') userId: string, @CurrentUser('role') role: UserRole) {
    return this.housesService.findMembers(id, userId, role);
  }

  @Patch(':id/settings')
  @Roles(...ACADEMIC_STAFF_ROLES)
  updateHouseSettings(@Param('id') id: string, @Body() dto: UpdateHouseSettingsDto) {
    return this.housesService.updateHouseSettings(id, dto);
  }

  @Put(':id/members')
  @Roles(...ACADEMIC_STAFF_ROLES)
  assignStudents(
    @Param('id') id: string,
    @Body() dto: AssignHouseStudentsDto,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.housesService.assignStudents(id, dto.studentIds, userId, role);
  }

  @Post('auto-allocate')
  @Roles(...ACADEMIC_STAFF_ROLES)
  async autoAllocate(
    @Body() dto: AutoAllocateStudentsDto,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.housesService.autoAllocateStudents(dto, userId, role);
  }

  @Patch(':id/coordinator')
  @Roles(...ACADEMIC_STAFF_ROLES)
  assignCoordinator(@Param('id') id: string, @Body() dto: AssignHouseCoordinatorDto) {
    return this.housesService.assignCoordinator(id, dto.coordinatorId || null);
  }
}
