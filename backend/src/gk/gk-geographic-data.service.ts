import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { GkEntity } from './schemas/gk-entity.schema.js';
import { GkSource } from './schemas/gk-source.schema.js';
import { GkAdministrativeAreaProfile } from './schemas/gk-administrative-area-profile.schema.js';
import { GkGeographicProfile } from './schemas/gk-geographic-profile.schema.js';
import { CreateGkGeographicProfileDto, QueryGkGeographicProfilesDto } from './dto/gk-geographic-profile.dto.js';
import { ReviewGkMasterRecordDto } from './dto/gk-master-data.dto.js';

@Injectable()
export class GkGeographicDataService {
  constructor(
    @InjectModel(GkEntity.name) private readonly entityModel: Model<GkEntity>,
    @InjectModel(GkSource.name) private readonly sourceModel: Model<GkSource>,
    @InjectModel(GkAdministrativeAreaProfile.name) private readonly areaModel: Model<GkAdministrativeAreaProfile>,
    @InjectModel(GkGeographicProfile.name) private readonly profileModel: Model<GkGeographicProfile>,
  ) {}

  async listProfiles(query: QueryGkGeographicProfilesDto, includeUnpublished = false) {
    const filter: Record<string, unknown> = {};
    if (query.featureType) filter.featureType = query.featureType;
    if (query.countryEntityId) filter.countryEntityIds = new Types.ObjectId(query.countryEntityId);
    if (query.administrativeAreaEntityId) filter.administrativeAreaEntityIds = new Types.ObjectId(query.administrativeAreaEntityId);
    if (!includeUnpublished) Object.assign(filter, { verificationStatus: 'verified', publicationStatus: 'published' });
    return this.profileModel.find(filter).sort({ featureType: 1, createdAt: -1 }).lean();
  }

  async createProfile(dto: CreateGkGeographicProfileDto, userId: string) {
    await this.assertEntityType(dto.featureEntityId, dto.featureType);
    const countryIds = this.uniqueIds(dto.countryEntityIds || []);
    const areaIds = this.uniqueIds(dto.administrativeAreaEntityIds || []);
    const sourceIds = this.uniqueIds(dto.sourceIds || []);
    await Promise.all([
      ...countryIds.map((id) => this.assertEntityType(String(id), 'COUNTRY')),
      ...areaIds.map((id) => this.assertEntityType(String(id), 'ADMINISTRATIVE_AREA')),
      ...(dto.sourceWaterEntityId ? [this.assertEntityType(dto.sourceWaterEntityId, ['RIVER', 'LAKE', 'SEA', 'OCEAN'])] : []),
      ...(dto.mouthWaterEntityId ? [this.assertEntityType(dto.mouthWaterEntityId, ['RIVER', 'LAKE', 'SEA', 'OCEAN'])] : []),
      this.assertSources(sourceIds),
    ]);
    this.assertMeasurements(dto.measurements || []);
    this.assertDates(dto.establishedDate, dto.dissolvedDate);
    await this.assertAreaCountryConsistency(areaIds, countryIds, false);
    return new this.profileModel({
      ...dto,
      featureEntityId: new Types.ObjectId(dto.featureEntityId),
      countryEntityIds: countryIds,
      administrativeAreaEntityIds: areaIds,
      sourceIds,
      ...(dto.sourceWaterEntityId ? { sourceWaterEntityId: new Types.ObjectId(dto.sourceWaterEntityId) } : {}),
      ...(dto.mouthWaterEntityId ? { mouthWaterEntityId: new Types.ObjectId(dto.mouthWaterEntityId) } : {}),
      verificationStatus: 'unverified',
      publicationStatus: 'pending',
      createdBy: new Types.ObjectId(userId),
    }).save();
  }

  async reviewProfile(id: string, dto: ReviewGkMasterRecordDto, reviewerId: string) {
    const profile = await this.profileModel.findById(id);
    if (!profile) throw new NotFoundException('GK geographic profile not found');
    if (dto.status === 'approved') {
      await Promise.all([
        this.assertEntityType(String(profile.featureEntityId), profile.featureType, true),
        ...profile.countryEntityIds.map((id) => this.assertEntityType(String(id), 'COUNTRY', true)),
        ...profile.administrativeAreaEntityIds.map((id) => this.assertEntityType(String(id), 'ADMINISTRATIVE_AREA', true)),
        ...(profile.sourceWaterEntityId ? [this.assertEntityType(String(profile.sourceWaterEntityId), ['RIVER', 'LAKE', 'SEA', 'OCEAN'], true)] : []),
        ...(profile.mouthWaterEntityId ? [this.assertEntityType(String(profile.mouthWaterEntityId), ['RIVER', 'LAKE', 'SEA', 'OCEAN'], true)] : []),
      ]);
      if (!profile.sourceIds?.length) throw new BadRequestException('Attach at least one source before approving a geographic profile');
      await this.assertSources(profile.sourceIds.map(String));
      this.assertMeasurements(profile.measurements || []);
      this.assertDates(profile.establishedDate, profile.dissolvedDate);
      await this.assertAreaCountryConsistency(profile.administrativeAreaEntityIds.map(String), profile.countryEntityIds.map(String), true);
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

  private async assertEntityType(id: string, expected: string | string[], requirePublished = false) {
    const types = Array.isArray(expected) ? expected : [expected];
    const filter: Record<string, unknown> = {
      _id: new Types.ObjectId(id), entityType: { $in: types }, lifecycleStatus: 'active',
    };
    if (requirePublished) Object.assign(filter, { verificationStatus: 'verified', publicationStatus: 'published' });
    const entity = await this.entityModel.findOne(filter).select('_id').lean();
    if (!entity) throw new BadRequestException(requirePublished
      ? `Expected a published and verified ${types.join('/').toLowerCase()} entity`
      : `Expected an active ${types.join('/').toLowerCase()} entity`);
  }

  private async assertSources(sourceIds: Array<string | Types.ObjectId>) {
    if (!sourceIds.length) return;
    const sources = await this.sourceModel.find({ _id: { $in: sourceIds }, status: 'active' }).select('_id').lean();
    if (sources.length !== sourceIds.length) throw new BadRequestException('One or more GK source references do not exist');
  }

  private async assertAreaCountryConsistency(areaIds: Array<string | Types.ObjectId>, countryIds: Array<string | Types.ObjectId>, requirePublished: boolean) {
    if (!areaIds.length) return;
    if (!countryIds.length) throw new BadRequestException('Administrative areas require at least one associated country');
    const filter: Record<string, unknown> = {
      administrativeAreaEntityId: { $in: areaIds },
      countryEntityId: { $in: countryIds },
    };
    if (requirePublished) Object.assign(filter, { verificationStatus: 'verified', publicationStatus: 'published' });
    const profiles = await this.areaModel.find(filter).select('administrativeAreaEntityId countryEntityId').lean();
    const matched = new Set(profiles.map((profile: any) => String(profile.administrativeAreaEntityId)));
    if (matched.size !== new Set(areaIds.map(String)).size) {
      throw new BadRequestException(requirePublished
        ? 'Every geographic administrative area must be published under one of the associated countries'
        : 'Every geographic administrative area must belong to one of the associated countries');
    }
  }

  private assertMeasurements(measurements: Array<any>) {
    const metrics = new Set<string>();
    for (const item of measurements) {
      const metric = String(item.metric).trim().toUpperCase();
      if (metrics.has(metric)) throw new BadRequestException(`Duplicate geographic measurement metric: ${metric}`);
      metrics.add(metric);
      if (!Number.isFinite(Number(item.value)) || Number(item.value) < 0 || !item.unit?.trim()) {
        throw new BadRequestException('Geographic measurements require a non-negative finite value and a unit');
      }
      if ((item.normalizedValue == null) !== (item.normalizedUnit == null)) {
        throw new BadRequestException('Normalized measurement value and unit must be provided together');
      }
      if (item.normalizedValue != null && (!Number.isFinite(Number(item.normalizedValue)) || Number(item.normalizedValue) < 0)) {
        throw new BadRequestException('Normalized measurement values must be non-negative finite numbers');
      }
    }
  }

  private assertDates(establishedDate?: Date, dissolvedDate?: Date) {
    if (establishedDate && dissolvedDate && new Date(dissolvedDate).getTime() < new Date(establishedDate).getTime()) {
      throw new BadRequestException('dissolvedDate must be on or after establishedDate');
    }
  }

  private uniqueIds(values: string[]) {
    const unique = [...new Set(values)];
    if (unique.length !== values.length) throw new BadRequestException('Duplicate geographic entity references are not allowed');
    return unique.map((value) => new Types.ObjectId(value));
  }
}
