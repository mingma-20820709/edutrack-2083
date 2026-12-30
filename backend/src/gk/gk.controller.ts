import { Body, Controller, Delete, Get, Logger, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { UserRole } from '../users/schemas/user.schema.js';
import { CreateGkQuestionDto, ImportGkQuestionsDto, QueryGkQuestionsDto, ReviewGkQuestionDto, UpdateGkQuestionDto } from './dto/gk-question.dto.js';
import { GkService } from './gk.service.js';
import { CreateGkKnowledgeRecordDto, GenerateGkQuestionFromKnowledgeDto, ImportGkKnowledgeRecordsDto, QueryGkKnowledgeRecordsDto, ReviewGkKnowledgeRecordDto, UpdateGkKnowledgeRecordDto } from './dto/gk-knowledge-record.dto.js';
import { CreateGkQuestionReportDto, QueryGkQuestionReportsDto, ReviewGkQuestionReportDto } from './dto/gk-question-report.dto.js';
import { GkMasterDataService } from './gk-master-data.service.js';
import { CreateGkEntityDto, CreateGkEntityRelationshipDto, CreateGkSourceDto, QueryGkEntitiesDto, QueryGkEntityRelationshipsDto, ReviewGkMasterRecordDto } from './dto/gk-master-data.dto.js';
import { GkComparisonService } from './gk-comparison.service.js';
import { CalculateGkComparisonDto, CreateGkComparisonDefinitionDto, QueryGkComparisonSnapshotsDto, ReviewGkComparisonSnapshotDto } from './dto/gk-comparison.dto.js';
import { GkQuestionGenerationService } from './gk-question-generation.service.js';
import { GenerateQuestionsFromComparisonDto } from './dto/gk-question-generation.dto.js';
import { CreateGkQuestionTemplateDto } from './dto/gk-question-template.dto.js';
import { GkCountryDataService } from './gk-country-data.service.js';
import { GkGeographicDataService } from './gk-geographic-data.service.js';
import { CreateGkGeographicProfileDto, QueryGkGeographicProfilesDto } from './dto/gk-geographic-profile.dto.js';
import { GkCommunityDataService } from './gk-community-data.service.js';
import { CreateGkCommunityProfileDto, QueryGkCommunityProfilesDto } from './dto/gk-community-profile.dto.js';
import { CreateGkCountryProfileDto, CreateGkCountryLanguageRelationDto, CreateGkCountryCurrencyRelationDto, CreateGkOrganizationMembershipDto, CreateGkAdministrativeAreaProfileDto } from './dto/gk-country-data.dto.js';
import { GkNotesService } from './gk-notes.service.js';
import { CreateGkNoteDto, QueryGkNotesDto, ReviewGkNoteDto, UpdateGkNoteDto } from './dto/gk-note.dto.js';

const gkReaderRoles = [
  UserRole.PLATFORM_ADMIN, UserRole.ADMIN, UserRole.TEACHER,
  UserRole.ECA_COORDINATOR, UserRole.QUIZ_CLUB_COACH, UserRole.QUIZ_COORDINATOR,
  UserRole.QUIZ_ORGANIZER, UserRole.ACADEMIC_COORDINATOR, UserRole.ACADEMIC_HEAD,
  UserRole.PRINCIPAL, UserRole.EXAM_COORDINATOR, UserRole.STUDENT, UserRole.PARENT,
];

@ApiTags('Global GK Bank')
@ApiBearerAuth()
@Controller('gk')
@UseGuards(JwtAuthGuard, RolesGuard)
export class GkController {
  private readonly logger = new Logger(GkController.name);

  constructor(private readonly gk: GkService, private readonly masterData: GkMasterDataService, private readonly comparisons: GkComparisonService, private readonly questionGeneration: GkQuestionGenerationService, private readonly countryData: GkCountryDataService, private readonly geographicData: GkGeographicDataService, private readonly communityData: GkCommunityDataService, private readonly notes: GkNotesService) {}

  private async auditNotesAfterMutation<T>(operation: Promise<T>): Promise<T> {
    const result = await operation;
    try {
      const comparisonAudit = await this.comparisons.auditPublishedDependencies();
      if (comparisonAudit.invalidated || comparisonAudit.invalidatedQuestions) {
        this.logger.warn(`Comparison dependency audit invalidated ${comparisonAudit.invalidated} snapshots and ${comparisonAudit.invalidatedQuestions} questions`);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(`GK mutation succeeded but comparison dependency audit failed: ${message}`);
    }
    try {
      await this.notes.auditPublishedDependencies();
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(`GK mutation succeeded but published-note dependency audit failed: ${message}`);
    }
    return result;
  }

  @Get('notes')
  @Roles(...gkReaderRoles)
  notesList(@Query() query: QueryGkNotesDto, @CurrentUser('role') role: UserRole) {
    return this.notes.list(query, role === UserRole.PLATFORM_ADMIN);
  }

  @Post('notes/audit-dependencies')
  @Roles(UserRole.PLATFORM_ADMIN)
  auditNoteDependencies() {
    return this.notes.auditPublishedDependencies();
  }

  @Post('notes')
  @Roles(UserRole.PLATFORM_ADMIN)
  createNote(@Body() dto: CreateGkNoteDto, @CurrentUser('userId') userId: string) {
    return this.notes.create(dto, userId);
  }

  @Patch('notes/:id')
  @Roles(UserRole.PLATFORM_ADMIN)
  updateNote(@Param('id') id: string, @Body() dto: UpdateGkNoteDto, @CurrentUser('userId') userId: string) {
    return this.notes.update(id, dto, userId);
  }

  @Get('notes/:id/revisions')
  @Roles(UserRole.PLATFORM_ADMIN)
  noteRevisions(@Param('id') id: string) {
    return this.notes.listRevisions(id);
  }

  @Patch('notes/:id/review')
  @Roles(UserRole.PLATFORM_ADMIN)
  reviewNote(@Param('id') id: string, @Body() dto: ReviewGkNoteDto, @CurrentUser('userId') reviewerId: string) {
    return this.notes.review(id, dto, reviewerId);
  }

  @Get('categories')
  @Roles(...gkReaderRoles)
  categories() {
    return this.gk.categories();
  }

  @Get('entities')
  @Roles(...gkReaderRoles)
  entities(@Query() query: QueryGkEntitiesDto, @CurrentUser('role') role: UserRole) {
    return this.masterData.listEntities(query, role === UserRole.PLATFORM_ADMIN);
  }

  @Post('entities')
  @Roles(UserRole.PLATFORM_ADMIN)
  createEntity(@Body() dto: CreateGkEntityDto, @CurrentUser('userId') userId: string) {
    return this.masterData.createEntity(dto, userId);
  }

  @Patch('entities/:id/review')
  @Roles(UserRole.PLATFORM_ADMIN)
  reviewEntity(@Param('id') id: string, @Body() dto: ReviewGkMasterRecordDto, @CurrentUser('userId') reviewerId: string) {
    return this.auditNotesAfterMutation(this.masterData.reviewEntity(id, dto, reviewerId));
  }

  @Get('entity-relationships')
  @Roles(...gkReaderRoles)
  entityRelationships(@Query() query: QueryGkEntityRelationshipsDto, @CurrentUser('role') role: UserRole) {
    return this.masterData.listRelationships(query, role === UserRole.PLATFORM_ADMIN);
  }

  @Post('entity-relationships')
  @Roles(UserRole.PLATFORM_ADMIN)
  createEntityRelationship(@Body() dto: CreateGkEntityRelationshipDto, @CurrentUser('userId') userId: string) {
    return this.masterData.createRelationship(dto, userId);
  }

  @Patch('entity-relationships/:id/review')
  @Roles(UserRole.PLATFORM_ADMIN)
  reviewEntityRelationship(@Param('id') id: string, @Body() dto: ReviewGkMasterRecordDto, @CurrentUser('userId') reviewerId: string) {
    return this.auditNotesAfterMutation(this.masterData.reviewRelationship(id, dto, reviewerId));
  }

  @Get('sources')
  @Roles(UserRole.PLATFORM_ADMIN)
  sources(@Query('page') page = 1, @Query('limit') limit = 20) {
    return this.masterData.listSources(Number(page), Number(limit));
  }

  @Post('sources')
  @Roles(UserRole.PLATFORM_ADMIN)
  createSource(@Body() dto: CreateGkSourceDto, @CurrentUser('userId') userId: string) {
    return this.masterData.createSource(dto, userId);
  }

  @Get('comparisons/definitions')
  @Roles(...gkReaderRoles)
  comparisonDefinitions() {
    return this.comparisons.listDefinitions();
  }

  @Post('comparisons/definitions')
  @Roles(UserRole.PLATFORM_ADMIN)
  createComparisonDefinition(@Body() dto: CreateGkComparisonDefinitionDto, @CurrentUser('userId') userId: string) {
    return this.comparisons.createDefinition(dto, userId);
  }

  @Post('comparisons/snapshots/calculate')
  @Roles(UserRole.PLATFORM_ADMIN)
  calculateComparison(@Body() dto: CalculateGkComparisonDto) {
    return this.comparisons.calculateSnapshot(dto);
  }

  @Post('comparisons/audit-dependencies')
  @Roles(UserRole.PLATFORM_ADMIN)
  async auditComparisonDependencies() {
    const comparisons = await this.comparisons.auditPublishedDependencies();
    const notes = await this.notes.auditPublishedDependencies();
    return { comparisons, notes };
  }

  @Get('comparisons/snapshots')
  @Roles(...gkReaderRoles)
  comparisonSnapshots(@Query() query: QueryGkComparisonSnapshotsDto, @CurrentUser('role') role: UserRole) {
    return this.comparisons.listSnapshots(query, role === UserRole.PLATFORM_ADMIN);
  }

  @Get('community-profiles')
  @Roles(...gkReaderRoles)
  communityProfiles(@Query() query: QueryGkCommunityProfilesDto, @CurrentUser('role') role: UserRole) {
    return this.communityData.listProfiles(query, role === UserRole.PLATFORM_ADMIN);
  }

  @Post('community-profiles')
  @Roles(UserRole.PLATFORM_ADMIN)
  createCommunityProfile(@Body() dto: CreateGkCommunityProfileDto, @CurrentUser('userId') userId: string) {
    return this.communityData.createProfile(dto, userId);
  }

  @Patch('community-profiles/:id/review')
  @Roles(UserRole.PLATFORM_ADMIN)
  reviewCommunityProfile(@Param('id') id: string, @Body() dto: ReviewGkMasterRecordDto, @CurrentUser('userId') reviewerId: string) {
    return this.auditNotesAfterMutation(this.communityData.reviewProfile(id, dto, reviewerId));
  }

  @Get('geographic-profiles')
  @Roles(...gkReaderRoles)
  geographicProfiles(@Query() query: QueryGkGeographicProfilesDto, @CurrentUser('role') role: UserRole) {
    return this.geographicData.listProfiles(query, role === UserRole.PLATFORM_ADMIN);
  }

  @Post('geographic-profiles')
  @Roles(UserRole.PLATFORM_ADMIN)
  createGeographicProfile(@Body() dto: CreateGkGeographicProfileDto, @CurrentUser('userId') userId: string) {
    return this.geographicData.createProfile(dto, userId);
  }

  @Patch('geographic-profiles/:id/review')
  @Roles(UserRole.PLATFORM_ADMIN)
  reviewGeographicProfile(@Param('id') id: string, @Body() dto: ReviewGkMasterRecordDto, @CurrentUser('userId') reviewerId: string) {
    return this.auditNotesAfterMutation(this.geographicData.reviewProfile(id, dto, reviewerId));
  }

  @Get('administrative-area-profiles')
  @Roles(...gkReaderRoles)
  administrativeAreaProfiles(
    @Query('countryEntityId') countryEntityId: string,
    @Query('administrativeLevel') administrativeLevel: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.countryData.listAdministrativeAreaProfiles(role === UserRole.PLATFORM_ADMIN, countryEntityId, administrativeLevel);
  }

  @Post('administrative-area-profiles')
  @Roles(UserRole.PLATFORM_ADMIN)
  createAdministrativeAreaProfile(@Body() dto: CreateGkAdministrativeAreaProfileDto, @CurrentUser('userId') userId: string) {
    return this.countryData.createAdministrativeAreaProfile(dto, userId);
  }

  @Patch('administrative-area-profiles/:id/review')
  @Roles(UserRole.PLATFORM_ADMIN)
  reviewAdministrativeAreaProfile(@Param('id') id: string, @Body() dto: ReviewGkMasterRecordDto, @CurrentUser('userId') reviewerId: string) {
    return this.countryData.reviewAdministrativeAreaProfile(id, dto, reviewerId);
  }

  @Get('country-profiles')
  @Roles(...gkReaderRoles)
  countryProfiles(@Query('countryEntityId') countryEntityId: string, @CurrentUser('role') role: UserRole) {
    return this.countryData.listCountryProfiles(role === UserRole.PLATFORM_ADMIN, countryEntityId);
  }

  @Post('country-profiles')
  @Roles(UserRole.PLATFORM_ADMIN)
  createCountryProfile(@Body() dto: CreateGkCountryProfileDto, @CurrentUser('userId') userId: string) {
    return this.countryData.createCountryProfile(dto, userId);
  }

  @Patch('country-profiles/:id/review')
  @Roles(UserRole.PLATFORM_ADMIN)
  reviewCountryProfile(@Param('id') id: string, @Body() dto: ReviewGkMasterRecordDto, @CurrentUser('userId') reviewerId: string) {
    return this.countryData.reviewCountryProfile(id, dto, reviewerId);
  }

  @Get('country-language-relations')
  @Roles(...gkReaderRoles)
  countryLanguageRelations(@Query('countryEntityId') countryEntityId: string, @CurrentUser('role') role: UserRole) {
    return this.countryData.listCountryLanguageRelations(role === UserRole.PLATFORM_ADMIN, countryEntityId);
  }

  @Post('country-language-relations')
  @Roles(UserRole.PLATFORM_ADMIN)
  createCountryLanguageRelation(@Body() dto: CreateGkCountryLanguageRelationDto, @CurrentUser('userId') userId: string) {
    return this.countryData.createCountryLanguageRelation(dto, userId);
  }

  @Patch('country-language-relations/:id/review')
  @Roles(UserRole.PLATFORM_ADMIN)
  reviewCountryLanguageRelation(@Param('id') id: string, @Body() dto: ReviewGkMasterRecordDto, @CurrentUser('userId') reviewerId: string) {
    return this.countryData.reviewCountryLanguageRelation(id, dto, reviewerId);
  }

  @Get('country-currency-relations')
  @Roles(...gkReaderRoles)
  countryCurrencyRelations(@Query('countryEntityId') countryEntityId: string, @CurrentUser('role') role: UserRole) {
    return this.countryData.listCountryCurrencyRelations(role === UserRole.PLATFORM_ADMIN, countryEntityId);
  }

  @Post('country-currency-relations')
  @Roles(UserRole.PLATFORM_ADMIN)
  createCountryCurrencyRelation(@Body() dto: CreateGkCountryCurrencyRelationDto, @CurrentUser('userId') userId: string) {
    return this.countryData.createCountryCurrencyRelation(dto, userId);
  }

  @Patch('country-currency-relations/:id/review')
  @Roles(UserRole.PLATFORM_ADMIN)
  reviewCountryCurrencyRelation(@Param('id') id: string, @Body() dto: ReviewGkMasterRecordDto, @CurrentUser('userId') reviewerId: string) {
    return this.countryData.reviewCountryCurrencyRelation(id, dto, reviewerId);
  }

  @Get('organization-memberships')
  @Roles(...gkReaderRoles)
  organizationMemberships(
    @Query('organizationEntityId') organizationEntityId: string,
    @Query('memberEntityId') memberEntityId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.countryData.listOrganizationMemberships(role === UserRole.PLATFORM_ADMIN, organizationEntityId, memberEntityId);
  }

  @Post('organization-memberships')
  @Roles(UserRole.PLATFORM_ADMIN)
  createOrganizationMembership(@Body() dto: CreateGkOrganizationMembershipDto, @CurrentUser('userId') userId: string) {
    return this.countryData.createOrganizationMembership(dto, userId);
  }

  @Patch('organization-memberships/:id/review')
  @Roles(UserRole.PLATFORM_ADMIN)
  reviewOrganizationMembership(@Param('id') id: string, @Body() dto: ReviewGkMasterRecordDto, @CurrentUser('userId') reviewerId: string) {
    return this.countryData.reviewOrganizationMembership(id, dto, reviewerId);
  }

  @Get('question-templates')
  @Roles(...gkReaderRoles)
  questionTemplates(@Query('knowledgeScope') knowledgeScope?: string, @Query('entityType') entityType?: string) {
    return this.questionGeneration.listTemplates(knowledgeScope, entityType);
  }

  @Post('question-templates')
  @Roles(UserRole.PLATFORM_ADMIN)
  createQuestionTemplate(@Body() dto: CreateGkQuestionTemplateDto, @CurrentUser('userId') userId: string) {
    return this.questionGeneration.createTemplate(dto, userId);
  }

  @Get('question-generation-jobs')
  @Roles(UserRole.PLATFORM_ADMIN)
  questionGenerationJobs(@Query('page') page = 1, @Query('limit') limit = 20) {
    return this.questionGeneration.listJobs(Number(page), Number(limit));
  }

  @Post('questions/generate-from-comparison')
  @Roles(UserRole.PLATFORM_ADMIN)
  generateFromComparison(@Body() dto: GenerateQuestionsFromComparisonDto, @CurrentUser('userId') userId: string) {
    return this.questionGeneration.generateFromComparison(dto, userId);
  }

  @Patch('comparisons/snapshots/:id/review')
  @Roles(UserRole.PLATFORM_ADMIN)
  reviewComparisonSnapshot(@Param('id') id: string, @Body() dto: ReviewGkComparisonSnapshotDto, @CurrentUser('userId') reviewerId: string) {
    return this.auditNotesAfterMutation(this.comparisons.reviewSnapshot(id, dto, reviewerId));
  }

  @Get('questions')
  @Roles(...gkReaderRoles)
  findAll(@Query() query: QueryGkQuestionsDto, @CurrentUser('role') role: UserRole) {
    return this.gk.findAll(query, role);
  }

  @Get('knowledge-records')
  @Roles(...gkReaderRoles)
  knowledgeRecords(@Query() query: QueryGkKnowledgeRecordsDto, @CurrentUser('role') role: UserRole) {
    return this.gk.knowledgeRecords(query, role);
  }

  @Post('question-reports')
  @Roles(
    UserRole.ADMIN, UserRole.TEACHER, UserRole.ECA_COORDINATOR,
    UserRole.QUIZ_CLUB_COACH, UserRole.QUIZ_COORDINATOR, UserRole.QUIZ_ORGANIZER,
    UserRole.ACADEMIC_COORDINATOR, UserRole.ACADEMIC_HEAD, UserRole.PRINCIPAL,
    UserRole.EXAM_COORDINATOR,
  )
  createQuestionReport(
    @Body() dto: CreateGkQuestionReportDto,
    @CurrentUser('userId') userId: string,
    @CurrentUser('schoolId') schoolId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.gk.createQuestionReport(dto, userId, schoolId, role);
  }

  @Get('question-reports')
  @Roles(UserRole.PLATFORM_ADMIN)
  questionReports(@Query() query: QueryGkQuestionReportsDto) {
    return this.gk.questionReports(query);
  }

  @Patch('question-reports/:id/review')
  @Roles(UserRole.PLATFORM_ADMIN)
  reviewQuestionReport(
    @Param('id') id: string,
    @Body() dto: ReviewGkQuestionReportDto,
    @CurrentUser('userId') reviewerId: string,
  ) {
    return this.gk.reviewQuestionReport(id, dto, reviewerId);
  }

  @Post('knowledge-records')
  @Roles(UserRole.PLATFORM_ADMIN)
  createKnowledgeRecord(@Body() dto: CreateGkKnowledgeRecordDto, @CurrentUser('userId') userId: string) {
    return this.gk.createKnowledgeRecord(dto, userId);
  }

  @Post('knowledge-records/import')
  @Roles(UserRole.PLATFORM_ADMIN)
  importKnowledgeRecords(@Body() dto: ImportGkKnowledgeRecordsDto, @CurrentUser('userId') userId: string) {
    return this.gk.importKnowledgeRecords(dto.items, dto.mode, userId);
  }

  @Patch('knowledge-records/:id')
  @Roles(UserRole.PLATFORM_ADMIN)
  updateKnowledgeRecord(@Param('id') id: string, @Body() dto: UpdateGkKnowledgeRecordDto) {
    return this.auditNotesAfterMutation(this.gk.updateKnowledgeRecord(id, dto));
  }

  @Patch('knowledge-records/:id/review')
  @Roles(UserRole.PLATFORM_ADMIN)
  reviewKnowledgeRecord(@Param('id') id: string, @Body() dto: ReviewGkKnowledgeRecordDto, @CurrentUser('userId') reviewerId: string) {
    return this.auditNotesAfterMutation(this.gk.reviewKnowledgeRecord(id, dto, reviewerId));
  }

  @Post('questions/generate-from-knowledge')
  @Roles(UserRole.PLATFORM_ADMIN)
  generateFromKnowledge(
    @Body() dto: GenerateGkQuestionFromKnowledgeDto,
    @CurrentUser('userId') userId: string,
  ) {
    return this.gk.generateQuestionFromKnowledge(dto, userId);
  }

  @Post('questions/import')
  @Roles(UserRole.PLATFORM_ADMIN)
  importQuestions(@Body() dto: ImportGkQuestionsDto, @CurrentUser('userId') userId: string) {
    return this.gk.importQuestions(dto.items, dto.mode, userId);
  }

  @Post('questions')
  @Roles(UserRole.PLATFORM_ADMIN)
  create(
    @Body() dto: CreateGkQuestionDto,
    @CurrentUser('userId') userId: string,
  ) {
    return this.gk.create(dto, userId);
  }

  @Patch('questions/:id')
  @Roles(UserRole.PLATFORM_ADMIN)
  update(@Param('id') id: string, @Body() dto: UpdateGkQuestionDto) {
    return this.auditNotesAfterMutation(this.gk.update(id, dto));
  }

  @Patch('questions/:id/review')
  @Roles(UserRole.PLATFORM_ADMIN)
  review(
    @Param('id') id: string,
    @Body() dto: ReviewGkQuestionDto,
    @CurrentUser('userId') reviewerId: string,
  ) {
    return this.auditNotesAfterMutation(this.gk.review(id, dto, reviewerId));
  }

  @Delete('questions/:id')
  @Roles(UserRole.PLATFORM_ADMIN)
  remove(@Param('id') id: string) {
    return this.auditNotesAfterMutation(this.gk.remove(id));
  }
}
