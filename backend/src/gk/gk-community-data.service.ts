import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { GkEntity } from './schemas/gk-entity.schema.js';
import { GkSource } from './schemas/gk-source.schema.js';
import { GkAdministrativeAreaProfile } from './schemas/gk-administrative-area-profile.schema.js';
import { GkCommunityProfile } from './schemas/gk-community-profile.schema.js';
import { CreateGkCommunityProfileDto, QueryGkCommunityProfilesDto } from './dto/gk-community-profile.dto.js';
import { ReviewGkMasterRecordDto } from './dto/gk-master-data.dto.js';

@Injectable()
export class GkCommunityDataService {
  constructor(
    @InjectModel(GkEntity.name) private readonly entityModel: Model<GkEntity>,
    @InjectModel(GkSource.name) private readonly sourceModel: Model<GkSource>,
    @InjectModel(GkAdministrativeAreaProfile.name) private readonly areaModel: Model<GkAdministrativeAreaProfile>,
    @InjectModel(GkCommunityProfile.name) private readonly profileModel: Model<GkCommunityProfile>,
  ) {}

  async listProfiles(query: QueryGkCommunityProfilesDto, includeUnpublished = false) {
    const filter: Record<string, unknown> = {};
    if (query.countryEntityId) filter.countryEntityIds = new Types.ObjectId(query.countryEntityId);
    if (query.languageEntityId) filter.languageEntityIds = new Types.ObjectId(query.languageEntityId);
    if (query.administrativeAreaEntityId) filter.administrativeAreaEntityIds = new Types.ObjectId(query.administrativeAreaEntityId);
    if (!includeUnpublished) Object.assign(filter, { verificationStatus: 'verified', publicationStatus: 'published' });
    return this.profileModel.find(filter).sort({ createdAt: -1 }).lean();
  }

  async createProfile(dto: CreateGkCommunityProfileDto, userId: string) {
    await this.assertEntityType(dto.communityEntityId, 'COMMUNITY');
    const countryIds = this.uniqueIds(dto.countryEntityIds || []);
    const areaIds = this.uniqueIds(dto.administrativeAreaEntityIds || []);
    const languageIds = this.uniqueIds(dto.languageEntityIds || []);
    const sourceIds = this.uniqueIds(dto.sourceIds || []);
    await Promise.all([
      ...countryIds.map((id) => this.assertEntityType(String(id), 'COUNTRY')),
      ...areaIds.map((id) => this.assertEntityType(String(id), 'ADMINISTRATIVE_AREA')),
      ...languageIds.map((id) => this.assertEntityType(String(id), 'LANGUAGE')),
      this.assertSources(sourceIds),
    ]);
    await this.assertAreaCountryConsistency(areaIds, countryIds, false);
    await this.validateClaims(dto.classificationClaims || [], dto.populationClaims || [], countryIds, areaIds, false);
    return new this.profileModel({
      ...dto,
      communityEntityId: new Types.ObjectId(dto.communityEntityId),
      countryEntityIds: countryIds,
      administrativeAreaEntityIds: areaIds,
      languageEntityIds: languageIds,
      classificationClaims: (dto.classificationClaims || []).map((claim) => ({
        ...claim,
        ...(claim.geographicScopeEntityId ? { geographicScopeEntityId: new Types.ObjectId(claim.geographicScopeEntityId) } : {}),
        sourceIds: this.uniqueIds(claim.sourceIds),
      })),
      populationClaims: (dto.populationClaims || []).map((claim) => ({
        ...claim,
        geographicScopeEntityId: new Types.ObjectId(claim.geographicScopeEntityId),
        sourceIds: this.uniqueIds(claim.sourceIds),
      })),
      sourceIds,
      verificationStatus: 'unverified',
      publicationStatus: 'pending',
      createdBy: new Types.ObjectId(userId),
    }).save();
  }

  async reviewProfile(id: string, dto: ReviewGkMasterRecordDto, reviewerId: string) {
    const profile = await this.profileModel.findById(id);
    if (!profile) throw new NotFoundException('GK community profile not found');
    if (dto.status === 'approved') {
      await Promise.all([
        this.assertEntityType(String(profile.communityEntityId), 'COMMUNITY', true),
        ...profile.countryEntityIds.map((id) => this.assertEntityType(String(id), 'COUNTRY', true)),
        ...profile.administrativeAreaEntityIds.map((id) => this.assertEntityType(String(id), 'ADMINISTRATIVE_AREA', true)),
        ...profile.languageEntityIds.map((id) => this.assertEntityType(String(id), 'LANGUAGE', true)),
      ]);
      if (!profile.sourceIds?.length) throw new BadRequestException('Attach at least one source before approving a community profile');
      await this.assertSources(profile.sourceIds.map(String));
      await this.assertAreaCountryConsistency(profile.administrativeAreaEntityIds.map(String), profile.countryEntityIds.map(String), true);
      await this.validateClaims(profile.classificationClaims || [], profile.populationClaims || [], profile.countryEntityIds, profile.administrativeAreaEntityIds, true);
      profile.verificationStatus = 'verified';
      profile.publicationStatus = 'published';
    } else {
      profile.verificationStatus = 'needs_review';
      profile.publicationStatus = 'rejected';
    }
    profile.reviewedBy = new Types.ObjectId(reviewerId);
    profile.reviewedAt = new Date();
    return profile.save();
  }

  private async validateClaims(classifications: Array<any>, populations: Array<any>, countryIds: Array<string | Types.ObjectId>, areaIds: Array<string | Types.ObjectId>, requirePublished: boolean) {
    const classificationSourceIds = classifications.flatMap((claim) => claim.sourceIds || []);
    const populationSourceIds = populations.flatMap((claim) => claim.sourceIds || []);
    await this.assertSources([...classificationSourceIds, ...populationSourceIds]);
    for (const claim of classifications) {
      this.assertDateWindow(claim.validFrom, claim.validUntil);
      if (claim.geographicScopeEntityId) {
        const scopeId = String(claim.geographicScopeEntityId);
        const isCountry = countryIds.some((id) => String(id) === scopeId);
        const isArea = areaIds.some((id) => String(id) === scopeId);
        if (!isCountry && !isArea) throw new BadRequestException('Classification claim scope must be one of the profile country or administrative-area references');
        await this.assertEntityType(scopeId, isCountry ? 'COUNTRY' : 'ADMINISTRATIVE_AREA', requirePublished);
      }
      if (!claim.sourceIds?.length) throw new BadRequestException('Every community classification claim must cite at least one source');
    }
    for (const claim of populations) {
      const scopeId = String(claim.geographicScopeEntityId);
      const isCountry = countryIds.some((id) => String(id) === scopeId);
      const isArea = areaIds.some((id) => String(id) === scopeId);
      if (!isCountry && !isArea) throw new BadRequestException('Population claim scope must be one of the profile country or administrative-area references');
      await this.assertEntityType(scopeId, isCountry ? 'COUNTRY' : 'ADMINISTRATIVE_AREA', requirePublished);
      if (!claim.sourceIds?.length) throw new BadRequestException('Every community population claim must cite at least one source');
      await this.assertSources(claim.sourceIds);
    }
  }

  private async assertEntityType(id: string, expected: string, requirePublished = false) {
    const filter: Record<string, unknown> = { _id: new Types.ObjectId(id), entityType: expected, lifecycleStatus: 'active' };
    if (requirePublished) Object.assign(filter, { verificationStatus: 'verified', publicationStatus: 'published' });
    const entity = await this.entityModel.findOne(filter).select('_id').lean();
    if (!entity) throw new BadRequestException(requirePublished
      ? `Expected a published and verified ${expected.toLowerCase()} entity`
      : `Expected an active ${expected.toLowerCase()} entity`);
  }

  private async assertSources(sourceIds: Array<string | Types.ObjectId>) {
    const unique = new Set(sourceIds.map(String));
    if (unique.size !== sourceIds.length) throw new BadRequestException('Duplicate source references are not allowed in a community claim');
    if (!sourceIds.length) return;
    const sources = await this.sourceModel.find({ _id: { $in: sourceIds }, status: 'active' }).select('_id').lean();
    if (sources.length !== sourceIds.length) throw new BadRequestException('One or more GK source references do not exist');
  }

  private async assertAreaCountryConsistency(areaIds: Array<string | Types.ObjectId>, countryIds: Array<string | Types.ObjectId>, requirePublished: boolean) {
    if (!areaIds.length) return;
    if (!countryIds.length) throw new BadRequestException('Administrative areas require at least one associated country');
    const filter: Record<string, unknown> = {
      administrativeAreaEntityId: { $in: areaIds }, countryEntityId: { $in: countryIds },
    };
    if (requirePublished) Object.assign(filter, { verificationStatus: 'verified', publicationStatus: 'published' });
    const profiles = await this.areaModel.find(filter).select('administrativeAreaEntityId').lean();
    if (new Set(profiles.map((row: any) => String(row.administrativeAreaEntityId))).size !== new Set(areaIds.map(String)).size) {
      throw new BadRequestException('Every community administrative area must belong to one of its associated countries');
    }
  }

  private assertDateWindow(validFrom?: Date, validUntil?: Date) {
    if (validFrom && validUntil && new Date(validUntil).getTime() < new Date(validFrom).getTime()) {
      throw new BadRequestException('validUntil must be on or after validFrom');
    }
  }

  private uniqueIds(values: string[]) {
    const unique = [...new Set(values)];
    if (unique.length !== values.length) throw new BadRequestException('Duplicate community entity references are not allowed');
    return unique.map((value) => new Types.ObjectId(value));
  }
}
