import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { GkEntity } from './schemas/gk-entity.schema.js';
import { GkEntityRelationship } from './schemas/gk-entity-relationship.schema.js';
import { GkKnowledgeRecord } from './schemas/gk-knowledge-record.schema.js';
import { GkGeographicProfile } from './schemas/gk-geographic-profile.schema.js';
import { GkSource } from './schemas/gk-source.schema.js';
import { GkQuestion } from './schemas/gk-question.schema.js';
import { GkComparisonDefinition, GkComparisonSnapshot } from './schemas/gk-comparison.schema.js';
import { CreateGkComparisonDefinitionDto, CalculateGkComparisonDto, QueryGkComparisonSnapshotsDto, ReviewGkComparisonSnapshotDto } from './dto/gk-comparison.dto.js';

@Injectable()
export class GkComparisonService {
  constructor(
    @InjectModel(GkComparisonDefinition.name) private readonly definitionModel: Model<GkComparisonDefinition>,
    @InjectModel(GkComparisonSnapshot.name) private readonly snapshotModel: Model<GkComparisonSnapshot>,
    @InjectModel(GkKnowledgeRecord.name) private readonly knowledgeModel: Model<GkKnowledgeRecord>,
    @InjectModel(GkEntity.name) private readonly entityModel: Model<GkEntity>,
    @InjectModel(GkEntityRelationship.name) private readonly relationshipModel: Model<GkEntityRelationship>,
    @InjectModel(GkGeographicProfile.name) private readonly geographicProfileModel: Model<GkGeographicProfile>,
    @InjectModel(GkSource.name) private readonly sourceModel: Model<GkSource>,
    @InjectModel(GkQuestion.name) private readonly questionModel: Model<GkQuestion>,
  ) {}

  async listDefinitions() {
    return this.definitionModel.find({ isActive: true }).sort({ comparisonFamily: 1, name: 1 }).lean();
  }

  async createDefinition(dto: CreateGkComparisonDefinitionDto, userId: string) {
    if (dto.applicableEntityTypes.length !== 1) {
      throw new BadRequestException('A comparison definition must compare one entity type at a time');
    }
    if (dto.minimumComparableEntities !== undefined && dto.minimumComparableEntities < 2) {
      throw new BadRequestException('At least two comparable entities are required');
    }
    return new this.definitionModel({
      ...dto,
      comparisonCode: dto.comparisonCode.trim().toUpperCase(),
      metric: dto.metric.trim().toUpperCase(),
      knowledgeScopes: dto.knowledgeScopes?.length ? dto.knowledgeScopes : ['WORLD'],
      allowedScopes: dto.allowedScopes?.length ? dto.allowedScopes : ['WORLD'],
      createdBy: new Types.ObjectId(userId),
      isActive: true,
    }).save();
  }

  async calculateSnapshot(dto: CalculateGkComparisonDto) {
    const definition = await this.definitionModel.findById(dto.comparisonDefinitionId).lean();
    if (!definition || !definition.isActive) throw new NotFoundException('Active GK comparison definition not found');
    if (!definition.allowedScopes.includes(dto.scope)) {
      throw new BadRequestException('This comparison definition is not available for the requested scope');
    }

    const expectedScopeEntityType = {
      CONTINENT: 'CONTINENT',
      COUNTRY: 'COUNTRY',
      ADMINISTRATIVE_AREA: 'ADMINISTRATIVE_AREA',
      SOLAR_SYSTEM: 'STAR',
    } as const;
    const expectedType = expectedScopeEntityType[dto.scope as keyof typeof expectedScopeEntityType];
    if (expectedType && !dto.scopeEntityId) {
      throw new BadRequestException('The selected comparison scope requires a scope entity');
    }
    if (!expectedType && dto.scopeEntityId) {
      throw new BadRequestException('A scope entity is not used for this comparison scope');
    }

    let scopeEntity: any;
    if (dto.scopeEntityId) {
      scopeEntity = await this.entityModel.findOne({
        _id: new Types.ObjectId(dto.scopeEntityId),
        entityType: expectedType,
        lifecycleStatus: 'active',
        verificationStatus: 'verified',
        publicationStatus: 'published',
      }).select('_id').lean();
      if (!scopeEntity) throw new BadRequestException('The selected scope entity must be active, verified and published');
    }

    const entityFilter: Record<string, unknown> = {
      entityType: definition.applicableEntityTypes[0],
      lifecycleStatus: 'active',
      verificationStatus: 'verified',
      publicationStatus: 'published',
    };
    let eligibleEntityIds: Types.ObjectId[] = (await this.entityModel.find(entityFilter).select('_id').lean())
      .map((entity: any) => entity._id as Types.ObjectId);

    if (dto.scope === 'SOLAR_SYSTEM' && scopeEntity) {
      const orbitalRelationships = await this.relationshipModel.find({
        relationshipType: 'ORBITS',
        toEntityId: scopeEntity._id,
        verificationStatus: 'verified',
        publicationStatus: 'published',
      }).select('fromEntityId').lean();
      const orbitingIds = new Set(orbitalRelationships.map((relationship: any) => String(relationship.fromEntityId)));
      eligibleEntityIds = eligibleEntityIds.filter((id) => orbitingIds.has(String(id)));
    }

    const referenceDate = dto.referenceDate ? new Date(dto.referenceDate) : new Date();
    const filter: Record<string, unknown> = {
      scope: 'global',
      knowledgeScope: { $in: definition.knowledgeScopes },
      subjectEntityId: { $in: eligibleEntityIds },
      'measurement.metric': definition.metric,
      status: 'approved',
      verificationStatus: 'verified',
      sources: { $elemMatch: { $or: [{ url: { $regex: '^https?://' } }, { locator: { $exists: true, $ne: '' } }] } },
      $and: [
        { $or: [{ validFrom: { $exists: false } }, { validFrom: null }, { validFrom: { $lte: referenceDate } }] },
        { $or: [{ validUntil: { $exists: false } }, { validUntil: null }, { validUntil: { $gte: referenceDate } }] },
        { $or: [{ 'measurement.measuredAt': { $exists: false } }, { 'measurement.measuredAt': null }, { 'measurement.measuredAt': { $lte: referenceDate } }] },
      ],
    };

    if (dto.scope === 'CONTINENT') filter['geographicScope.continentEntityId'] = scopeEntity._id;
    if (dto.scope === 'COUNTRY') filter['geographicScope.countryEntityId'] = scopeEntity._id;
    if (dto.scope === 'ADMINISTRATIVE_AREA') filter['geographicScope.administrativeAreaEntityId'] = scopeEntity._id;

    const records = await this.knowledgeModel.find(filter)
      .select('_id subjectEntityId measurement sources')
      .lean();

    const profileFilter: Record<string, unknown> = {
      featureType: ['RIVER', 'LAKE', 'MOUNTAIN', 'DESERT', 'ISLAND', 'OCEAN', 'SEA', 'WATERFALL', 'GLACIER', 'NATIONAL_PARK', 'TEMPLE', 'HERITAGE_SITE'].includes(definition.applicableEntityTypes[0])
        ? definition.applicableEntityTypes[0] : { $in: [] },
      featureEntityId: { $in: eligibleEntityIds },
      verificationStatus: 'verified',
      publicationStatus: 'published',
      'measurements.metric': definition.metric,
      sourceIds: { $exists: true, $not: { $size: 0 } },
    };
    if (dto.scope === 'COUNTRY') profileFilter.countryEntityIds = scopeEntity._id;
    if (dto.scope === 'ADMINISTRATIVE_AREA') profileFilter.administrativeAreaEntityIds = scopeEntity._id;
    if (dto.scope === 'CONTINENT') {
      const countryMemberships = await this.relationshipModel.find({
        relationshipType: 'PART_OF',
        toEntityId: scopeEntity._id,
        verificationStatus: 'verified',
        publicationStatus: 'published',
        $and: [
          { $or: [{ validFrom: { $exists: false } }, { validFrom: null }, { validFrom: { $lte: referenceDate } }] },
          { $or: [{ validUntil: { $exists: false } }, { validUntil: null }, { validUntil: { $gte: referenceDate } }] },
        ],
      }).select('fromEntityId').lean();
      const countryEntityIds = countryMemberships.map((item: any) => item.fromEntityId);
      profileFilter.countryEntityIds = { $in: countryEntityIds };
    }
    const geographicProfiles = await this.geographicProfileModel.find(profileFilter)
      .select('_id featureEntityId measurements sourceIds')
      .lean();
    const profileSourceIds = [...new Set(geographicProfiles.flatMap((profile: any) => (profile.sourceIds || []).map(String)))];
    const activeProfileSources = profileSourceIds.length ? await this.sourceModel.find({
      _id: { $in: profileSourceIds }, status: 'active', url: { $regex: '^https?://' },
    }).select('_id').lean() : [];
    const activeProfileSourceSet = new Set(activeProfileSources.map((source: any) => String(source._id)));
    const sourceVerifiedProfiles = geographicProfiles.filter((profile: any) =>
      profile.sourceIds?.length && profile.sourceIds.every((id: any) => activeProfileSourceSet.has(String(id))),
    );
    const profileFacts = sourceVerifiedProfiles.flatMap((profile: any) =>
      (profile.measurements || [])
        .filter((measurement: any) => measurement.metric === definition.metric &&
          Number.isFinite(measurement.normalizedValue ?? measurement.value) &&
          (!measurement.measuredAt || new Date(measurement.measuredAt) <= referenceDate))
        .map((measurement: any) => ({
          _id: profile._id,
          subjectEntityId: profile.featureEntityId,
          measurement,
          geographicProfileIds: [profile._id],
          sourceIds: profile.sourceIds || [],
        })),
    );

    const validRecords = records.filter((record: any) =>
      record.measurement && Number.isFinite(record.measurement.normalizedValue ?? record.measurement.value),
    );
    const recordsByEntity = new Map<string, any[]>();
    for (const record of [...validRecords, ...profileFacts]) {
      const key = String(record.subjectEntityId);
      recordsByEntity.set(key, [...(recordsByEntity.get(key) || []), record]);
    }
    const comparable: any[] = [];
    for (const [entityId, entityRecords] of recordsByEntity) {
      const measurementKey = (record: any) => JSON.stringify({
        value: record.measurement.normalizedValue ?? record.measurement.value,
        unit: record.measurement.normalizedUnit || record.measurement.unit,
        context: record.measurement.measurementContext || '',
      });
      const distinctMeasurements = new Set(entityRecords.map(measurementKey));
      if (distinctMeasurements.size === 1) {
        comparable.push({
          ...entityRecords[0],
          knowledgeRecordIds: entityRecords.filter((record: any) => !record.geographicProfileIds).map((record: any) => record._id),
          geographicProfileIds: entityRecords.flatMap((record: any) => record.geographicProfileIds || []),
          sourceIds: entityRecords.flatMap((record: any) => record.sourceIds || []),
        });
        continue;
      }
      if (entityRecords.some((record: any) => !record.measurement.measuredAt)) {
        throw new BadRequestException(
          `Conflicting measurements for entity ${entityId} need measuredAt dates before a comparison can select the current fact`,
        );
      }
      const latestTimestamp = Math.max(...entityRecords.map((record: any) => new Date(record.measurement.measuredAt).getTime()));
      const latestRecords = entityRecords.filter((record: any) =>
        new Date(record.measurement.measuredAt).getTime() === latestTimestamp,
      );
      if (new Set(latestRecords.map(measurementKey)).size !== 1) {
        throw new BadRequestException(
          `Conflicting measurements for entity ${entityId} share the latest measuredAt date; resolve the source facts before ranking`,
        );
      }
      comparable.push({
        ...latestRecords[0],
        knowledgeRecordIds: latestRecords.filter((record: any) => !record.geographicProfileIds).map((record: any) => record._id),
        geographicProfileIds: latestRecords.flatMap((record: any) => record.geographicProfileIds || []),
        sourceIds: latestRecords.flatMap((record: any) => record.sourceIds || []),
      });
    }
    if (comparable.length < definition.minimumComparableEntities) {
      throw new BadRequestException(
        `Not enough verified comparable entities: need ${definition.minimumComparableEntities}, found ${comparable.length}`,
      );
    }

    const effectiveUnits = new Set(comparable.map((record: any) =>
      record.measurement.normalizedUnit || record.measurement.unit,
    ));
    if (effectiveUnits.size !== 1) {
      throw new BadRequestException('Comparable measurements use incompatible units; normalize them to one unit before ranking');
    }
    if (definition.requireSameMeasurementContext) {
      const contexts = new Set(comparable.map((record: any) => record.measurement.measurementContext || ''));
      if (contexts.size !== 1 || contexts.has('')) {
        throw new BadRequestException('Comparable measurements have different or missing measurement contexts');
      }
    }

    const ordered = [...comparable].sort((a: any, b: any) => {
      const av = a.measurement.normalizedValue ?? a.measurement.value;
      const bv = b.measurement.normalizedValue ?? b.measurement.value;
      return definition.direction === 'DESCENDING' ? bv - av : av - bv;
    });

    const rankedEntities: any[] = [];
    for (let index = 0; index < ordered.length; index += 1) {
      const record: any = ordered[index];
      const measurement = record.measurement;
      const value = measurement.normalizedValue ?? measurement.value;
      const previousRecord: any = index > 0 ? ordered[index - 1] : undefined;
      const previousValue = previousRecord
        ? previousRecord.measurement.normalizedValue ?? previousRecord.measurement.value
        : undefined;
      const rank = index > 0 && value === previousValue
        ? Number(rankedEntities[index - 1].rank)
        : index + 1;
      rankedEntities.push({
        entityId: record.subjectEntityId,
        measuredValue: measurement.value,
        unit: measurement.unit,
        normalizedValue: measurement.normalizedValue,
        normalizedUnit: measurement.normalizedUnit,
        measurementContext: measurement.measurementContext,
        rank,
        sourceIds: record.sourceIds || [],
        knowledgeRecordIds: record.knowledgeRecordIds || (record.geographicProfileIds ? [] : [record._id]),
        geographicProfileIds: record.geographicProfileIds || [],
      });
    }

    const snapshot = new this.snapshotModel({
      comparisonDefinitionId: definition._id,
      comparisonCode: definition.comparisonCode,
      scope: dto.scope,
      ...(scopeEntity ? { scopeEntityId: scopeEntity._id } : {}),
      entityType: definition.applicableEntityTypes[0],
      metric: definition.metric,
      direction: definition.direction,
      rankedEntities,
      referenceDate,
      verificationStatus: 'unverified',
      publicationStatus: 'pending',
    });
    return snapshot.save();
  }

  /** Revalidates published snapshots against their live source facts, profiles and entities. */
  async auditPublishedDependencies() {
    const snapshots = await this.snapshotModel.find({
      verificationStatus: 'verified',
      publicationStatus: 'published',
    }).lean();
    let checked = 0;
    let invalidated = 0;
    let invalidatedQuestions = 0;
    const issues: Array<{ snapshotId: string; reason: string }> = [];

    for (const snapshot of snapshots as any[]) {
      checked += 1;
      let reason: string | undefined;
      const ranked = snapshot.rankedEntities || [];
      const entityIds = [...new Set([
        ...ranked.map((item: any) => String(item.entityId)),
        ...(snapshot.scopeEntityId ? [String(snapshot.scopeEntityId)] : []),
      ])];
      const recordIds = [...new Set(ranked.flatMap((item: any) => (item.knowledgeRecordIds || []).map(String)))];
      const profileIds = [...new Set(ranked.flatMap((item: any) => (item.geographicProfileIds || []).map(String)))];
      if (!ranked.length || ranked.some((item: any) => !item.knowledgeRecordIds?.length && !item.geographicProfileIds?.length)) {
        reason = 'A ranked result has no linked source evidence';
      }

      if (!reason) {
        const [entities, records, profiles] = await Promise.all([
          this.entityModel.find({
            _id: { $in: entityIds }, lifecycleStatus: 'active',
            verificationStatus: 'verified', publicationStatus: 'published',
          }).select('_id entityType').lean(),
          recordIds.length ? this.knowledgeModel.find({
            _id: { $in: recordIds }, scope: 'global', status: 'approved',
            verificationStatus: 'verified', 'measurement.metric': snapshot.metric,
            $and: [
              { $or: [{ validFrom: { $exists: false } }, { validFrom: null }, { validFrom: { $lte: snapshot.referenceDate } }] },
              { $or: [{ validUntil: { $exists: false } }, { validUntil: null }, { validUntil: { $gte: snapshot.referenceDate } }] },
              { $or: [{ 'measurement.measuredAt': { $exists: false } }, { 'measurement.measuredAt': null }, { 'measurement.measuredAt': { $lte: snapshot.referenceDate } }] },
            ],
          }).select('_id subjectEntityId measurement sources').lean() : Promise.resolve([]),
          profileIds.length ? this.geographicProfileModel.find({
            _id: { $in: profileIds }, verificationStatus: 'verified',
            publicationStatus: 'published', 'measurements.metric': snapshot.metric,
            sourceIds: { $exists: true, $not: { $size: 0 } },
          }).select('_id featureEntityId measurements sourceIds').lean() : Promise.resolve([]),
        ]);
        if (entities.length !== entityIds.length) reason = 'A ranked or scope entity is no longer active, verified and published';
        else if (entities.some((entity: any) => entity.entityType !== snapshot.entityType && String(entity._id) !== String(snapshot.scopeEntityId))) {
          reason = 'A ranked entity no longer matches the comparison entity type';
        } else if (records.length !== recordIds.length) reason = 'A source fact is no longer approved, verified, metric-compatible and date-valid';
        else if (records.some((record: any) => !record.sources?.some((source: any) =>
          (source.url && /^https?:\/\//i.test(source.url)) || source.locator?.trim(),
        ))) reason = 'A source fact no longer has traceable provenance';
        else if (profiles.length !== profileIds.length) reason = 'A geographic profile is no longer verified, published or metric-compatible';

        if (!reason) {
          for (const item of ranked) {
            const entityId = String(item.entityId);
            const linkedRecords = records.filter((record: any) =>
              (item.knowledgeRecordIds || []).some((id: any) => String(id) === String(record._id)),
            );
            if (linkedRecords.some((record: any) => String(record.subjectEntityId) !== entityId)) {
              reason = 'A source fact no longer belongs to its ranked entity';
              break;
            }
            const expectedValue = item.normalizedValue ?? item.measuredValue;
            const expectedUnit = item.normalizedUnit || item.unit;
            if (linkedRecords.some((record: any) => {
              const measurement = record.measurement || {};
              return (measurement.normalizedValue ?? measurement.value) !== expectedValue ||
                (measurement.normalizedUnit || measurement.unit) !== expectedUnit ||
                (item.measurementContext && measurement.measurementContext !== item.measurementContext);
            })) {
              reason = 'A source fact measurement changed after the comparison snapshot was published';
              break;
            }
            for (const profileId of item.geographicProfileIds || []) {
              const profile: any = profiles.find((candidate: any) => String(candidate._id) === String(profileId));
              if (!profile || String(profile.featureEntityId) !== entityId ||
                  !profile.measurements?.some((measurement: any) =>
                    measurement.metric === snapshot.metric &&
                    Number.isFinite(measurement.normalizedValue ?? measurement.value) &&
                    (measurement.normalizedValue ?? measurement.value) === (item.normalizedValue ?? item.measuredValue) &&
                    (measurement.normalizedUnit || measurement.unit) === (item.normalizedUnit || item.unit) &&
                    (!item.measurementContext || measurement.measurementContext === item.measurementContext) &&
                    (!measurement.measuredAt || new Date(measurement.measuredAt) <= new Date(snapshot.referenceDate)),
                  )) {
                reason = 'A geographic profile no longer supports its ranked entity and metric';
                break;
              }
            }
            if (reason) break;
          }
        }

        if (!reason && profileIds.length) {
          const sourceIds = [...new Set(profiles.flatMap((profile: any) => (profile.sourceIds || []).map(String)))];
          const activeSources = sourceIds.length ? await this.sourceModel.find({
            _id: { $in: sourceIds }, status: 'active', url: { $regex: '^https?://' },
          }).select('_id').lean() : [];
          const activeSet = new Set(activeSources.map((source: any) => String(source._id)));
          if (profiles.some((profile: any) => !profile.sourceIds?.length ||
              profile.sourceIds.some((id: any) => !activeSet.has(String(id))))) {
            reason = 'A geographic profile has inactive or untraceable source records';
          }
        }
      }

      if (!reason) continue;
      const update = await this.snapshotModel.updateOne(
        { _id: snapshot._id, verificationStatus: 'verified', publicationStatus: 'published' },
        {
          $set: {
            verificationStatus: 'needs_review',
            publicationStatus: 'draft',
          },
          $unset: { reviewedBy: 1, reviewedAt: 1 },
        },
      );
      if (update.modifiedCount) {
        invalidated += 1;
        const questions = await this.questionModel.updateMany(
          {
            $or: [
              { comparisonSnapshotId: snapshot._id },
              { generationKey: { $regex: `^comparison:${String(snapshot._id)}:` } },
            ],
            status: { $in: ['approved', 'pending', 'draft'] },
          },
          {
            $set: { status: 'rejected', verificationStatus: 'needs_review' },
            $unset: { reviewedBy: 1, reviewedAt: 1, verifiedAt: 1, generationKey: 1 },
          },
        );
        invalidatedQuestions += questions.modifiedCount || 0;
        issues.push({ snapshotId: String(snapshot._id), reason });
      }
    }
    return { checked, invalidated, invalidatedQuestions, unchanged: checked - invalidated, issues };
  }

  async listSnapshots(query: QueryGkComparisonSnapshotsDto, includeUnpublished = false) {
    const filter: Record<string, unknown> = {};
    if (query.comparisonCode) filter.comparisonCode = query.comparisonCode.trim().toUpperCase();
    if (query.scope) filter.scope = query.scope;
    if (query.entityType) filter.entityType = query.entityType;
    if (includeUnpublished && query.publicationStatus) filter.publicationStatus = query.publicationStatus;
    if (includeUnpublished && query.verificationStatus) filter.verificationStatus = query.verificationStatus;
    if (!includeUnpublished) {
      filter.verificationStatus = 'verified';
      filter.publicationStatus = 'published';
    }
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
    const [items, total] = await Promise.all([
      this.snapshotModel.find(filter).sort({ referenceDate: -1, createdAt: -1 })
        .skip((page - 1) * limit).limit(limit).lean(),
      this.snapshotModel.countDocuments(filter),
    ]);
    return { items, page, limit, total, pages: Math.ceil(total / limit) };
  }

  async reviewSnapshot(id: string, dto: ReviewGkComparisonSnapshotDto, reviewerId: string) {
    const snapshot = await this.snapshotModel.findById(id);
    if (!snapshot) throw new NotFoundException('GK comparison snapshot not found');
    if (dto.status === 'approved') {
      const ranked = snapshot.rankedEntities || [];
      if (!ranked.length) throw new BadRequestException('An empty comparison snapshot cannot be published');
      if (ranked.some((item: any) => !item.knowledgeRecordIds?.length && !item.geographicProfileIds?.length)) {
        throw new BadRequestException('Every ranked result must reference at least one knowledge record or geographic profile');
      }
      const recordIds = ranked.flatMap((item: any) => (item.knowledgeRecordIds || []).map(String));
      const profileIds = [...new Set(ranked.flatMap((item: any) => (item.geographicProfileIds || []).map(String)))];
      const rawProfileIds = ranked.flatMap((item: any) => (item.geographicProfileIds || []).map(String));
      if (profileIds.length !== rawProfileIds.length) {
        throw new BadRequestException('A geographic profile cannot be reused for multiple ranked entities');
      }
      const uniqueRecordIds = [...new Set(recordIds)];
      if (uniqueRecordIds.length !== recordIds.length) {
        throw new BadRequestException('A source fact cannot be reused for multiple ranked entities');
      }
      const entityIds = [...new Set(ranked.map((item: any) => String(item.entityId)))];
      const [verifiedEntities, verifiedRecords, verifiedProfiles] = await Promise.all([
        this.entityModel.find({
          _id: { $in: entityIds },
          entityType: snapshot.entityType,
          lifecycleStatus: 'active',
          verificationStatus: 'verified',
          publicationStatus: 'published',
        }).select('_id').lean(),
        this.knowledgeModel.find({
          _id: { $in: uniqueRecordIds },
          scope: 'global',
          status: 'approved',
          verificationStatus: 'verified',
          'measurement.metric': snapshot.metric,
          $and: [
            { $or: [{ validFrom: { $exists: false } }, { validFrom: null }, { validFrom: { $lte: snapshot.referenceDate } }] },
            { $or: [{ validUntil: { $exists: false } }, { validUntil: null }, { validUntil: { $gte: snapshot.referenceDate } }] },
            { $or: [{ 'measurement.measuredAt': { $exists: false } }, { 'measurement.measuredAt': null }, { 'measurement.measuredAt': { $lte: snapshot.referenceDate } }] },
          ],
        }).select('_id sources').lean(),
        profileIds.length ? this.geographicProfileModel.find({
          _id: { $in: profileIds },
          verificationStatus: 'verified',
          publicationStatus: 'published',
          'measurements.metric': snapshot.metric,
          sourceIds: { $exists: true, $not: { $size: 0 } },
        }).select('_id featureEntityId measurements sourceIds').lean() : Promise.resolve([]),
      ]);
      if (verifiedEntities.length !== entityIds.length) {
        throw new BadRequestException('Every ranked entity must still be active, verified and published');
      }
      if (verifiedRecords.length !== uniqueRecordIds.length) {
        throw new BadRequestException('Every ranked result must still have an approved, verified and date-valid fact matching the comparison metric');
      }
      if (verifiedRecords.some((record: any) => !record.sources?.some((source: any) =>
        (source.url && /^https?:\/\//i.test(source.url)) || source.locator?.trim(),
      ))) {
        throw new BadRequestException('Every ranked fact must retain a traceable source before publication');
      }
      if (verifiedProfiles.length !== profileIds.length) {
        throw new BadRequestException('Every geographic profile must still be verified, published and contain the comparison metric with source references');
      }
      const currentProfileSourceIds = [...new Set(verifiedProfiles.flatMap((profile: any) => (profile.sourceIds || []).map(String)))];
      const activeSources = currentProfileSourceIds.length ? await this.sourceModel.find({
        _id: { $in: currentProfileSourceIds }, status: 'active', url: { $regex: '^https?://' },
      }).select('_id').lean() : [];
      const activeSourceSet = new Set(activeSources.map((source: any) => String(source._id)));
      if (verifiedProfiles.some((profile: any) => !profile.sourceIds?.length || profile.sourceIds.some((sourceId: any) => !activeSourceSet.has(String(sourceId))))) {
        throw new BadRequestException('Every geographic profile must retain active, traceable source records before publication');
      }
      for (const item of ranked) {
        for (const profileId of item.geographicProfileIds || []) {
          const profile: any = verifiedProfiles.find((candidate: any) => String(candidate._id) === String(profileId));
          if (!profile || String(profile.featureEntityId) !== String(item.entityId) ||
              !profile.measurements?.some((measurement: any) => measurement.metric === snapshot.metric &&
                Number.isFinite(measurement.normalizedValue ?? measurement.value) &&
                (!measurement.measuredAt || new Date(measurement.measuredAt) <= new Date(snapshot.referenceDate)))) {
            throw new BadRequestException('A geographic profile no longer supports its ranked entity and metric');
          }
        }
      }
      snapshot.verificationStatus = 'verified';
      snapshot.publicationStatus = 'published';
    } else {
      snapshot.verificationStatus = 'needs_review';
      snapshot.publicationStatus = 'rejected';
    }
    snapshot.reviewedBy = new Types.ObjectId(reviewerId);
    snapshot.reviewedAt = new Date();
    return snapshot.save();
  }}
