import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { GkController } from './gk.controller.js';
import { GkService } from './gk.service.js';
import { GkCategory, GkCategorySchema } from './schemas/gk-category.schema.js';
import { GkQuestion, GkQuestionSchema } from './schemas/gk-question.schema.js';
import { GkKnowledgeRecord, GkKnowledgeRecordSchema } from './schemas/gk-knowledge-record.schema.js';
import { GkQuestionReport, GkQuestionReportSchema } from './schemas/gk-question-report.schema.js';
import { GkEntity, GkEntitySchema } from './schemas/gk-entity.schema.js';
import { GkSource, GkSourceSchema } from './schemas/gk-source.schema.js';
import { GkEntityRelationship, GkEntityRelationshipSchema } from './schemas/gk-entity-relationship.schema.js';
import { GkMasterDataService } from './gk-master-data.service.js';
import { GkComparisonDefinition, GkComparisonDefinitionSchema, GkComparisonSnapshot, GkComparisonSnapshotSchema } from './schemas/gk-comparison.schema.js';
import { GkQuestionTemplate, GkQuestionTemplateSchema } from './schemas/gk-question-template.schema.js';
import { GkQuestionGenerationJob, GkQuestionGenerationJobSchema } from './schemas/gk-question-generation-job.schema.js';
import { GkComparisonService } from './gk-comparison.service.js';
import { GkQuestionGenerationService } from './gk-question-generation.service.js';
import { GkCountryProfile, GkCountryProfileSchema } from './schemas/gk-country-profile.schema.js';
import { GkCountryLanguageRelation, GkCountryLanguageRelationSchema } from './schemas/gk-country-language.schema.js';
import { GkCountryCurrencyRelation, GkCountryCurrencyRelationSchema } from './schemas/gk-country-currency.schema.js';
import { GkOrganizationMembership, GkOrganizationMembershipSchema } from './schemas/gk-organization-membership.schema.js';
import { GkCountryDataService } from './gk-country-data.service.js';
import { GkAdministrativeAreaProfile, GkAdministrativeAreaProfileSchema } from './schemas/gk-administrative-area-profile.schema.js';
import { GkGeographicProfile, GkGeographicProfileSchema } from './schemas/gk-geographic-profile.schema.js';
import { GkGeographicDataService } from './gk-geographic-data.service.js';
import { GkCommunityProfile, GkCommunityProfileSchema } from './schemas/gk-community-profile.schema.js';
import { GkCommunityDataService } from './gk-community-data.service.js';
import { GkNote, GkNoteSchema } from './schemas/gk-note.schema.js';
import { GkNoteRevision, GkNoteRevisionSchema } from './schemas/gk-note-revision.schema.js';
import { GkNotesService } from './gk-notes.service.js';

@Module({
  imports: [MongooseModule.forFeature([
    { name: GkCategory.name, schema: GkCategorySchema },
    { name: GkQuestion.name, schema: GkQuestionSchema },
    { name: GkKnowledgeRecord.name, schema: GkKnowledgeRecordSchema },
    { name: GkQuestionReport.name, schema: GkQuestionReportSchema },
    { name: GkEntity.name, schema: GkEntitySchema },
    { name: GkSource.name, schema: GkSourceSchema },
    { name: GkEntityRelationship.name, schema: GkEntityRelationshipSchema },
    { name: GkComparisonDefinition.name, schema: GkComparisonDefinitionSchema },
    { name: GkComparisonSnapshot.name, schema: GkComparisonSnapshotSchema },
    { name: GkQuestionTemplate.name, schema: GkQuestionTemplateSchema },
    { name: GkQuestionGenerationJob.name, schema: GkQuestionGenerationJobSchema },
    { name: GkCountryProfile.name, schema: GkCountryProfileSchema },
    { name: GkCountryLanguageRelation.name, schema: GkCountryLanguageRelationSchema },
    { name: GkCountryCurrencyRelation.name, schema: GkCountryCurrencyRelationSchema },
    { name: GkOrganizationMembership.name, schema: GkOrganizationMembershipSchema },
    { name: GkAdministrativeAreaProfile.name, schema: GkAdministrativeAreaProfileSchema },
    { name: GkGeographicProfile.name, schema: GkGeographicProfileSchema },
    { name: GkCommunityProfile.name, schema: GkCommunityProfileSchema },
    { name: GkNote.name, schema: GkNoteSchema },
    { name: GkNoteRevision.name, schema: GkNoteRevisionSchema },
  ])],
  controllers: [GkController],
  providers: [GkService, GkMasterDataService, GkComparisonService, GkQuestionGenerationService, GkCountryDataService, GkGeographicDataService, GkCommunityDataService, GkNotesService],
  exports: [GkService],
})
export class GkModule {}
