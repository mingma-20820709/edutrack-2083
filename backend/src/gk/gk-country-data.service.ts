import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { GkEntity } from './schemas/gk-entity.schema.js';
import { GkSource } from './schemas/gk-source.schema.js';
import { GkCountryProfile } from './schemas/gk-country-profile.schema.js';
import { GkCountryLanguageRelation } from './schemas/gk-country-language.schema.js';
import { GkCountryCurrencyRelation } from './schemas/gk-country-currency.schema.js';
import { GkOrganizationMembership } from './schemas/gk-organization-membership.schema.js';
import { GkAdministrativeAreaProfile } from './schemas/gk-administrative-area-profile.schema.js';
import {
  CreateGkCountryProfileDto, CreateGkCountryLanguageRelationDto,
  CreateGkCountryCurrencyRelationDto, CreateGkOrganizationMembershipDto, CreateGkAdministrativeAreaProfileDto,
} from './dto/gk-country-data.dto.js';
import { ReviewGkMasterRecordDto } from './dto/gk-master-data.dto.js';

@Injectable()
export class GkCountryDataService {
  constructor(
    @InjectModel(GkEntity.name) private readonly entityModel: Model<GkEntity>,
    @InjectModel(GkSource.name) private readonly sourceModel: Model<GkSource>,
    @InjectModel(GkCountryProfile.name) private readonly profileModel: Model<GkCountryProfile>,
    @InjectModel(GkCountryLanguageRelation.name) private readonly languageModel: Model<GkCountryLanguageRelation>,
    @InjectModel(GkCountryCurrencyRelation.name) private readonly currencyModel: Model<GkCountryCurrencyRelation>,
    @InjectModel(GkOrganizationMembership.name) private readonly membershipModel: Model<GkOrganizationMembership>,
    @InjectModel(GkAdministrativeAreaProfile.name) private readonly administrativeAreaModel: Model<GkAdministrativeAreaProfile>,
  ) {}

  async listAdministrativeAreaProfiles(includeUnpublished = false, countryEntityId?: string, administrativeLevel?: string) {
    const filter: Record<string, unknown> = {};
    if (countryEntityId) filter.countryEntityId = new Types.ObjectId(countryEntityId);
    if (administrativeLevel) filter.administrativeLevel = administrativeLevel;
    if (!includeUnpublished) Object.assign(filter, { verificationStatus: 'verified', publicationStatus: 'published' });
    return this.administrativeAreaModel.find(filter)
      .sort({ administrativeLevel: 1, officialCode: 1 }).lean();
  }

  async createAdministrativeAreaProfile(dto: CreateGkAdministrativeAreaProfileDto, userId: string) {
    await Promise.all([
      this.assertEntityType(dto.administrativeAreaEntityId, 'ADMINISTRATIVE_AREA'),
      this.assertEntityType(dto.countryEntityId, 'COUNTRY'),
      ...(dto.parentAreaEntityId ? [this.assertEntityType(dto.parentAreaEntityId, 'ADMINISTRATIVE_AREA')] : []),
      ...(dto.administrativeCenterEntityId ? [this.assertEntityType(dto.administrativeCenterEntityId, 'CITY')] : []),
    ]);
    if (dto.administrativeAreaEntityId === dto.parentAreaEntityId) {
      throw new BadRequestException('An administrative area cannot be its own parent');
    }
    if (dto.parentAreaEntityId) {
      const parent = await this.administrativeAreaModel.findOne({
        administrativeAreaEntityId: new Types.ObjectId(dto.parentAreaEntityId),
        countryEntityId: new Types.ObjectId(dto.countryEntityId),
      }).select('_id').lean();
      if (!parent) throw new BadRequestException('The parent administrative area must have a profile in the same country');
    }
    const sourceIds = this.uniqueIds(dto.sourceIds || []);
    await this.assertSources(sourceIds);
    return new this.administrativeAreaModel({
      ...dto,
      administrativeAreaEntityId: new Types.ObjectId(dto.administrativeAreaEntityId),
      countryEntityId: new Types.ObjectId(dto.countryEntityId),
      ...(dto.parentAreaEntityId ? { parentAreaEntityId: new Types.ObjectId(dto.parentAreaEntityId) } : {}),
      ...(dto.administrativeCenterEntityId ? { administrativeCenterEntityId: new Types.ObjectId(dto.administrativeCenterEntityId) } : {}),
      sourceIds,
      verificationStatus: 'unverified',
      publicationStatus: 'pending',
      createdBy: new Types.ObjectId(userId),
    }).save();
  }

  async reviewAdministrativeAreaProfile(id: string, dto: ReviewGkMasterRecordDto, reviewerId: string) {
    const profile = await this.administrativeAreaModel.findById(id);
    if (!profile) throw new NotFoundException('GK administrative area profile not found');
    if (dto.status === 'approved') {
      await Promise.all([
        this.assertEntityType(String(profile.administrativeAreaEntityId), 'ADMINISTRATIVE_AREA', true),
        this.assertEntityType(String(profile.countryEntityId), 'COUNTRY', true),
        ...(profile.parentAreaEntityId ? [this.assertEntityType(String(profile.parentAreaEntityId), 'ADMINISTRATIVE_AREA', true)] : []),
        ...(profile.administrativeCenterEntityId ? [this.assertEntityType(String(profile.administrativeCenterEntityId), 'CITY', true)] : []),
      ]);
      if (profile.parentAreaEntityId) {
        const parent = await this.administrativeAreaModel.findOne({
          administrativeAreaEntityId: profile.parentAreaEntityId,
          countryEntityId: profile.countryEntityId,
          verificationStatus: 'verified',
          publicationStatus: 'published',
        }).select('administrativeLevel').lean();
        if (!parent) throw new BadRequestException('The parent administrative area must be published in the same country first');
        this.assertAdministrativeHierarchy(profile.administrativeLevel, parent.administrativeLevel);
      }
      if (!profile.sourceIds?.length) throw new BadRequestException('Attach at least one source before approving an administrative area profile');
      await this.assertSources(profile.sourceIds.map(String));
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

  private assertLanguageScopeArea(scopeLevel: string, administrativeLevel: string) {
    const allowedLevels: Record<string, string[]> = {
      PROVINCE: ['PROVINCE'],
      STATE: ['STATE'],
      REGIONAL: ['REGION', 'PROVINCE', 'STATE'],
      LOCAL: ['METROPOLITAN_CITY', 'SUB_METROPOLITAN_CITY', 'MUNICIPALITY', 'RURAL_MUNICIPALITY', 'WARD'],
    };
    const allowed = allowedLevels[scopeLevel];
    if (allowed && !allowed.includes(administrativeLevel)) {
      throw new BadRequestException(`${scopeLevel} language recognition must reference an appropriate administrative area level`);
    }
  }

  private assertAdministrativeHierarchy(childLevel: string, parentLevel: string) {
    if (['CONTINENTAL_REGION', 'PROVINCE', 'STATE', 'REGION'].includes(childLevel)) {
      throw new BadRequestException(`${childLevel} is a top-level administrative area and cannot have a parent area`);
    }
    const allowedParents: Record<string, string[]> = {
      DISTRICT: ['PROVINCE', 'STATE', 'REGION'],
      COUNTY: ['STATE', 'REGION', 'PROVINCE'],
      MUNICIPALITY: ['DISTRICT', 'COUNTY'],
      RURAL_MUNICIPALITY: ['DISTRICT', 'COUNTY'],
      METROPOLITAN_CITY: ['DISTRICT', 'COUNTY'],
      SUB_METROPOLITAN_CITY: ['DISTRICT', 'COUNTY'],
      WARD: ['MUNICIPALITY', 'RURAL_MUNICIPALITY', 'METROPOLITAN_CITY', 'SUB_METROPOLITAN_CITY'],
    };
    const expected = allowedParents[childLevel];
    if (expected && !expected.includes(parentLevel)) {
      throw new BadRequestException(`${childLevel} must be nested under ${expected.join(' or ')}, not ${parentLevel}`);
    }
  }

  async listCountryProfiles(includeUnpublished = false, countryEntityId?: string) {
    const filter: Record<string, unknown> = {};
    if (countryEntityId) filter.countryEntityId = new Types.ObjectId(countryEntityId);
    if (!includeUnpublished) Object.assign(filter, { verificationStatus: 'verified', publicationStatus: 'published' });
    return this.profileModel.find(filter).sort({ iso3166Alpha2: 1 }).lean();
  }

  async createCountryProfile(dto: CreateGkCountryProfileDto, userId: string) {
    await this.assertEntityType(dto.countryEntityId, 'COUNTRY');
    const sourceIds = this.uniqueIds(dto.sourceIds || []);
    await this.assertSources(sourceIds);
    return new this.profileModel({
      ...dto,
      countryEntityId: new Types.ObjectId(dto.countryEntityId),
      iso3166Alpha2: dto.iso3166Alpha2?.trim().toUpperCase(),
      iso3166Alpha3: dto.iso3166Alpha3?.trim().toUpperCase(),
      iso3166NumericCode: dto.iso3166NumericCode?.trim(),
      sourceIds,
      verificationStatus: 'unverified',
      publicationStatus: 'pending',
      createdBy: new Types.ObjectId(userId),
    }).save();
  }

  async reviewCountryProfile(id: string, dto: ReviewGkMasterRecordDto, reviewerId: string) {
    const profile = await this.profileModel.findById(id);
    if (!profile) throw new NotFoundException('GK country profile not found');
    if (dto.status === 'approved') {
      await this.assertEntityType(String(profile.countryEntityId), 'COUNTRY', true);
      if (!profile.sourceIds?.length) throw new BadRequestException('Attach at least one source before approving a country profile');
      await this.assertSources(profile.sourceIds.map(String));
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

  async listCountryLanguageRelations(includeUnpublished = false, countryEntityId?: string) {
    const filter: Record<string, unknown> = {};
    if (countryEntityId) filter.countryEntityId = new Types.ObjectId(countryEntityId);
    if (!includeUnpublished) Object.assign(filter, { verificationStatus: 'verified', publicationStatus: 'published' });
    return this.languageModel.find(filter).sort({ countryEntityId: 1, languageEntityId: 1, validFrom: -1 }).lean();
  }

  async createCountryLanguageRelation(dto: CreateGkCountryLanguageRelationDto, userId: string) {
    await this.assertEntityType(dto.countryEntityId, 'COUNTRY');
    await this.assertEntityType(dto.languageEntityId, 'LANGUAGE');
    this.assertDateWindow(dto.validFrom, dto.validUntil);
    const scopeLevel = dto.scopeLevel || 'NATIONAL';
    if (dto.administrativeAreaEntityId) {
      if (scopeLevel === 'NATIONAL') throw new BadRequestException('A national language relation cannot target a specific administrative area');
      await this.assertEntityType(dto.administrativeAreaEntityId, 'ADMINISTRATIVE_AREA');
      const areaProfile = await this.administrativeAreaModel.findOne({
        administrativeAreaEntityId: new Types.ObjectId(dto.administrativeAreaEntityId),
        countryEntityId: new Types.ObjectId(dto.countryEntityId),
      }).select('administrativeLevel').lean();
      if (!areaProfile) throw new BadRequestException('The language relation administrative area must belong to the selected country');
      this.assertLanguageScopeArea(scopeLevel, areaProfile.administrativeLevel);
    } else if (scopeLevel !== 'NATIONAL') {
      throw new BadRequestException('A non-national language relation must identify its administrative area');
    }
    const sourceIds = this.uniqueIds(dto.sourceIds || []);
    await this.assertSources(sourceIds);
    return new this.languageModel({
      ...dto,
      countryEntityId: new Types.ObjectId(dto.countryEntityId),
      languageEntityId: new Types.ObjectId(dto.languageEntityId),
      ...(dto.administrativeAreaEntityId ? { administrativeAreaEntityId: new Types.ObjectId(dto.administrativeAreaEntityId) } : {}),
      scopeLevel,
      sourceIds,
      verificationStatus: 'unverified',
      publicationStatus: 'pending',
      createdBy: new Types.ObjectId(userId),
    }).save();
  }

  async reviewCountryLanguageRelation(id: string, dto: ReviewGkMasterRecordDto, reviewerId: string) {
    const relation = await this.languageModel.findById(id);
    if (!relation) throw new NotFoundException('GK country-language relation not found');
    if (dto.status === 'approved') {
      await Promise.all([
        this.assertEntityType(String(relation.countryEntityId), 'COUNTRY', true),
        this.assertEntityType(String(relation.languageEntityId), 'LANGUAGE', true),
        ...(relation.administrativeAreaEntityId ? [this.assertEntityType(String(relation.administrativeAreaEntityId), 'ADMINISTRATIVE_AREA', true)] : []),
      ]);
      if (relation.administrativeAreaEntityId) {
        const areaProfile = await this.administrativeAreaModel.findOne({
          administrativeAreaEntityId: relation.administrativeAreaEntityId,
          countryEntityId: relation.countryEntityId,
          verificationStatus: 'verified', publicationStatus: 'published',
        }).select('administrativeLevel').lean();
        if (!areaProfile) throw new BadRequestException('The language relation administrative area must be published in the selected country');
        this.assertLanguageScopeArea(relation.scopeLevel, areaProfile.administrativeLevel);
      }
      if (!relation.sourceIds?.length) throw new BadRequestException('Attach at least one source before approving a language relation');
      await this.assertSources(relation.sourceIds.map(String));
      this.assertDateWindow(relation.validFrom, relation.validUntil);
      relation.verificationStatus = 'verified';
      relation.publicationStatus = 'published';
    } else {
      relation.verificationStatus = 'needs_review';
      relation.publicationStatus = 'rejected';
    }
    relation.reviewedBy = new Types.ObjectId(reviewerId);
    relation.reviewedAt = new Date();
    return relation.save();
  }

  async listCountryCurrencyRelations(includeUnpublished = false, countryEntityId?: string) {
    const filter: Record<string, unknown> = {};
    if (countryEntityId) filter.countryEntityId = new Types.ObjectId(countryEntityId);
    if (!includeUnpublished) Object.assign(filter, { verificationStatus: 'verified', publicationStatus: 'published' });
    return this.currencyModel.find(filter).sort({ countryEntityId: 1, validFrom: -1 }).lean();
  }

  async createCountryCurrencyRelation(dto: CreateGkCountryCurrencyRelationDto, userId: string) {
    await this.assertEntityType(dto.countryEntityId, 'COUNTRY');
    await this.assertEntityType(dto.currencyEntityId, 'CURRENCY');
    if (dto.usageType === 'FORMER' && !dto.validUntil) {
      throw new BadRequestException('Former currency relations must include the date they ceased to be used');
    }
    this.assertDateWindow(dto.validFrom, dto.validUntil);
    const sourceIds = this.uniqueIds(dto.sourceIds || []);
    await this.assertSources(sourceIds);
    return new this.currencyModel({
      ...dto,
      countryEntityId: new Types.ObjectId(dto.countryEntityId),
      currencyEntityId: new Types.ObjectId(dto.currencyEntityId),
      sourceIds,
      verificationStatus: 'unverified',
      publicationStatus: 'pending',
      createdBy: new Types.ObjectId(userId),
    }).save();
  }

  async reviewCountryCurrencyRelation(id: string, dto: ReviewGkMasterRecordDto, reviewerId: string) {
    const relation = await this.currencyModel.findById(id);
    if (!relation) throw new NotFoundException('GK country-currency relation not found');
    if (dto.status === 'approved') {
      await Promise.all([
        this.assertEntityType(String(relation.countryEntityId), 'COUNTRY', true),
        this.assertEntityType(String(relation.currencyEntityId), 'CURRENCY', true),
      ]);
      if (!relation.sourceIds?.length) throw new BadRequestException('Attach at least one source before approving a currency relation');
      await this.assertSources(relation.sourceIds.map(String));
      this.assertDateWindow(relation.validFrom, relation.validUntil);
      relation.verificationStatus = 'verified';
      relation.publicationStatus = 'published';
    } else {
      relation.verificationStatus = 'needs_review';
      relation.publicationStatus = 'rejected';
    }
    relation.reviewedBy = new Types.ObjectId(reviewerId);
    relation.reviewedAt = new Date();
    return relation.save();
  }

  async listOrganizationMemberships(includeUnpublished = false, organizationEntityId?: string, memberEntityId?: string) {
    const filter: Record<string, unknown> = {};
    if (organizationEntityId) filter.organizationEntityId = new Types.ObjectId(organizationEntityId);
    if (memberEntityId) filter.memberEntityId = new Types.ObjectId(memberEntityId);
    if (!includeUnpublished) Object.assign(filter, { verificationStatus: 'verified', publicationStatus: 'published' });
    return this.membershipModel.find(filter).sort({ organizationEntityId: 1, validFrom: -1 }).lean();
  }

  async createOrganizationMembership(dto: CreateGkOrganizationMembershipDto, userId: string) {
    await this.assertEntityType(dto.organizationEntityId, 'ORGANIZATION');
    await this.assertEntityType(dto.memberEntityId, 'COUNTRY');
    this.assertDateWindow(dto.validFrom, dto.validUntil);
    const sourceIds = this.uniqueIds(dto.sourceIds || []);
    await this.assertSources(sourceIds);
    return new this.membershipModel({
      ...dto,
      organizationEntityId: new Types.ObjectId(dto.organizationEntityId),
      memberEntityId: new Types.ObjectId(dto.memberEntityId),
      sourceIds,
      verificationStatus: 'unverified',
      publicationStatus: 'pending',
      createdBy: new Types.ObjectId(userId),
    }).save();
  }

  async reviewOrganizationMembership(id: string, dto: ReviewGkMasterRecordDto, reviewerId: string) {
    const membership = await this.membershipModel.findById(id);
    if (!membership) throw new NotFoundException('GK organization membership not found');
    if (dto.status === 'approved') {
      await Promise.all([
        this.assertEntityType(String(membership.organizationEntityId), 'ORGANIZATION', true),
        this.assertEntityType(String(membership.memberEntityId), 'COUNTRY', true),
      ]);
      if (!membership.sourceIds?.length) throw new BadRequestException('Attach at least one source before approving an organization membership');
      await this.assertSources(membership.sourceIds.map(String));
      this.assertDateWindow(membership.validFrom, membership.validUntil);
      membership.verificationStatus = 'verified';
      membership.publicationStatus = 'published';
    } else {
      membership.verificationStatus = 'needs_review';
      membership.publicationStatus = 'rejected';
    }
    membership.reviewedBy = new Types.ObjectId(reviewerId);
    membership.reviewedAt = new Date();
    return membership.save();
  }

  private async assertEntityType(id: string, entityType: string, requirePublished = false) {
    const filter: Record<string, unknown> = { _id: new Types.ObjectId(id), entityType, lifecycleStatus: 'active' };
    if (requirePublished) Object.assign(filter, { verificationStatus: 'verified', publicationStatus: 'published' });
    const entity = await this.entityModel.findOne(filter).select('_id').lean();
    if (!entity) throw new BadRequestException(requirePublished
      ? `Expected a published and verified ${entityType.toLowerCase()} entity`
      : `Expected an active ${entityType.toLowerCase()} entity`);
  }

  private async assertSources(sourceIds: Array<string | Types.ObjectId>) {
    if (!sourceIds.length) return;
    const sources = await this.sourceModel.find({ _id: { $in: sourceIds }, status: 'active' }).select('_id').lean();
    if (sources.length !== sourceIds.length) throw new BadRequestException('One or more GK source references do not exist');
  }

  private uniqueIds(values: string[]) {
    const unique = [...new Set(values)];
    if (unique.length !== values.length) throw new BadRequestException('Duplicate GK source references are not allowed');
    return unique.map((value) => new Types.ObjectId(value));
  }

  private assertDateWindow(validFrom?: Date, validUntil?: Date) {
    if (validFrom && validUntil && new Date(validUntil).getTime() < new Date(validFrom).getTime()) {
      throw new BadRequestException('validUntil must be on or after validFrom');
    }
  }
}
