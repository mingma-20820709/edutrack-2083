import { BadRequestException } from '@nestjs/common';
import { Types } from 'mongoose';
import { GkComparisonService } from './gk-comparison.service.js';

describe('GkComparisonService', () => {
  const definitionModel: any = { find: vi.fn(), findById: vi.fn() };
  const snapshotModel: any = Object.assign(
    vi.fn().mockImplementation(function (this: any, payload: any) {
      Object.assign(this, payload);
      this.save = vi.fn().mockResolvedValue(this);
    }),
    { find: vi.fn(), countDocuments: vi.fn(), findById: vi.fn(), updateOne: vi.fn() },
  );
  const knowledgeModel: any = { find: vi.fn() };
  const entityModel: any = { find: vi.fn(), findOne: vi.fn() };
  const relationshipModel: any = { find: vi.fn() };
  const geographicProfileModel: any = { find: vi.fn() };
  const sourceModel: any = { find: vi.fn() };
  const questionModel: any = { updateMany: vi.fn() };
  let service: GkComparisonService;

  beforeEach(() => {
    vi.clearAllMocks();
    geographicProfileModel.find.mockReturnValue({
      select: vi.fn().mockReturnValue({ lean: vi.fn().mockResolvedValue([]) }),
    });
    service = new GkComparisonService(definitionModel, snapshotModel, knowledgeModel, entityModel, relationshipModel, geographicProfileModel, sourceModel, questionModel);
  });

  it('filters platform comparison queues by requested review statuses', async () => {
    snapshotModel.find.mockReturnValue({
      sort: vi.fn().mockReturnThis(), skip: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(), lean: vi.fn().mockResolvedValue([]),
    });
    snapshotModel.countDocuments.mockResolvedValue(4);

    const result = await service.listSnapshots({
      publicationStatus: 'pending', verificationStatus: 'needs_review', page: 1, limit: 1,
    } as any, true);

    expect(snapshotModel.find).toHaveBeenCalledWith({
      publicationStatus: 'pending', verificationStatus: 'needs_review',
    });
    expect(result.total).toBe(4);
  });

  it('requires a comparison definition to compare one entity type at a time', async () => {
    await expect(service.createDefinition({
      comparisonCode: 'LARGEST_BY_AREA',
      name: 'Largest by area',
      comparisonFamily: 'SIZE',
      metric: 'AREA',
      direction: 'DESCENDING',
      applicableEntityTypes: ['COUNTRY', 'LAKE'],
    } as any, String(new Types.ObjectId()))).rejects.toBeInstanceOf(BadRequestException);
  });

  it('creates a tie-aware ranking snapshot from approved, verified, source-backed facts', async () => {
    const firstEntity = new Types.ObjectId();
    const secondEntity = new Types.ObjectId();
    const firstRecord = new Types.ObjectId();
    const secondRecord = new Types.ObjectId();
    const definitionId = new Types.ObjectId();
    const definition = {
      _id: definitionId,
      isActive: true,
      allowedScopes: ['WORLD'],
      knowledgeScopes: ['WORLD'],
      applicableEntityTypes: ['COUNTRY'],
      minimumComparableEntities: 2,
      metric: 'AREA',
      direction: 'DESCENDING',
      requireSameMeasurementContext: true,
    };
    definitionModel.findById.mockReturnValue({ lean: vi.fn().mockResolvedValue(definition) });
    entityModel.find.mockReturnValue({
      select: vi.fn().mockReturnValue({
        lean: vi.fn().mockResolvedValue([{ _id: firstEntity }, { _id: secondEntity }]),
      }),
    });
    knowledgeModel.find.mockReturnValue({
      select: vi.fn().mockReturnValue({
        lean: vi.fn().mockResolvedValue([
          { _id: firstRecord, subjectEntityId: firstEntity, measurement: { value: 100, unit: 'km2', metric: 'AREA', measurementContext: 'land area' }, sources: [{ url: 'https://example.org/a' }] },
          { _id: secondRecord, subjectEntityId: secondEntity, measurement: { value: 100, unit: 'km2', metric: 'AREA', measurementContext: 'land area' }, sources: [{ url: 'https://example.org/b' }] },
        ]),
      }),
    });

    const snapshot = await service.calculateSnapshot({
      comparisonDefinitionId: String(definitionId),
      scope: 'WORLD',
    });

    expect(snapshot.status).toBeUndefined();
    expect(snapshot.publicationStatus).toBe('pending');
    expect(snapshot.verificationStatus).toBe('unverified');
    expect(snapshot.rankedEntities).toHaveLength(2);
    expect(snapshot.rankedEntities.map((item: any) => item.rank)).toEqual([1, 1]);
    expect(snapshot.rankedEntities.every((item: any) => item.knowledgeRecordIds.length === 1)).toBe(true);
    const measurementDateGuard = knowledgeModel.find.mock.calls[0][0].$and.find((clause: any) =>
      clause.$or?.some((condition: any) => Object.prototype.hasOwnProperty.call(condition, 'measurement.measuredAt')),
    );
    expect(measurementDateGuard).toBeDefined();
  });

  it('deduplicates corroborating measurements for the same entity while retaining all fact references', async () => {
    const firstEntity = new Types.ObjectId();
    const secondEntity = new Types.ObjectId();
    const definitionId = new Types.ObjectId();
    definitionModel.findById.mockReturnValue({ lean: vi.fn().mockResolvedValue({
      _id: definitionId, isActive: true, allowedScopes: ['WORLD'], knowledgeScopes: ['WORLD'],
      applicableEntityTypes: ['COUNTRY'], minimumComparableEntities: 2, metric: 'AREA',
      direction: 'DESCENDING', requireSameMeasurementContext: true,
    }) });
    entityModel.find.mockReturnValue({
      select: vi.fn().mockReturnValue({ lean: vi.fn().mockResolvedValue([{ _id: firstEntity }, { _id: secondEntity }]) }),
    });
    const firstRecord = new Types.ObjectId();
    const corroboratingRecord = new Types.ObjectId();
    knowledgeModel.find.mockReturnValue({
      select: vi.fn().mockReturnValue({ lean: vi.fn().mockResolvedValue([
        { _id: firstRecord, subjectEntityId: firstEntity, measurement: { value: 100, unit: 'km2', measurementContext: 'land area' }, sources: [{ url: 'https://example.org/1' }] },
        { _id: corroboratingRecord, subjectEntityId: firstEntity, measurement: { value: 100, unit: 'km2', measurementContext: 'land area' }, sources: [{ url: 'https://example.org/2' }] },
        { _id: new Types.ObjectId(), subjectEntityId: secondEntity, measurement: { value: 50, unit: 'km2', measurementContext: 'land area' }, sources: [{ url: 'https://example.org/3' }] },
      ]) }),
    });

    const snapshot = await service.calculateSnapshot({ comparisonDefinitionId: String(definitionId), scope: 'WORLD' });

    expect(snapshot.rankedEntities).toHaveLength(2);
    expect(snapshot.rankedEntities[0].knowledgeRecordIds).toHaveLength(2);
  });

  it('rejects conflicting measurements for one entity when measuredAt cannot resolve them', async () => {
    const firstEntity = new Types.ObjectId();
    const secondEntity = new Types.ObjectId();
    const definitionId = new Types.ObjectId();
    definitionModel.findById.mockReturnValue({ lean: vi.fn().mockResolvedValue({
      _id: definitionId, isActive: true, allowedScopes: ['WORLD'], knowledgeScopes: ['WORLD'],
      applicableEntityTypes: ['COUNTRY'], minimumComparableEntities: 2, metric: 'AREA',
      direction: 'DESCENDING', requireSameMeasurementContext: true,
    }) });
    entityModel.find.mockReturnValue({
      select: vi.fn().mockReturnValue({ lean: vi.fn().mockResolvedValue([{ _id: firstEntity }, { _id: secondEntity }]) }),
    });
    knowledgeModel.find.mockReturnValue({
      select: vi.fn().mockReturnValue({ lean: vi.fn().mockResolvedValue([
        { _id: new Types.ObjectId(), subjectEntityId: firstEntity, measurement: { value: 100, unit: 'km2', measurementContext: 'land area' }, sources: [{ url: 'https://example.org/1' }] },
        { _id: new Types.ObjectId(), subjectEntityId: firstEntity, measurement: { value: 90, unit: 'km2', measurementContext: 'land area' }, sources: [{ url: 'https://example.org/2' }] },
        { _id: new Types.ObjectId(), subjectEntityId: secondEntity, measurement: { value: 50, unit: 'km2', measurementContext: 'land area' }, sources: [{ url: 'https://example.org/3' }] },
      ]) }),
    });

    await expect(service.calculateSnapshot({ comparisonDefinitionId: String(definitionId), scope: 'WORLD' }))
      .rejects.toThrow(/need measuredAt dates/);
  });

  it('refuses to publish a snapshot when any ranked entity is no longer verified and published', async () => {
    const entityId = new Types.ObjectId();
    const recordId = new Types.ObjectId();
    const snapshot: any = {
      rankedEntities: [{ entityId, knowledgeRecordIds: [recordId] }],
      entityType: 'COUNTRY',
      metric: 'AREA',
      referenceDate: new Date('2026-01-01T00:00:00.000Z'),
      save: vi.fn(),
    };
    snapshotModel.findById.mockResolvedValue(snapshot);
    entityModel.find.mockReturnValue({
      select: vi.fn().mockReturnValue({ lean: vi.fn().mockResolvedValue([]) }),
    });
    knowledgeModel.find.mockReturnValue({
      select: vi.fn().mockReturnValue({ lean: vi.fn().mockResolvedValue([{ _id: recordId, sources: [{ url: 'https://example.org/fact' }] }]) }),
    });

    await expect(service.reviewSnapshot(String(new Types.ObjectId()), { status: 'approved' }, String(new Types.ObjectId())))
      .rejects.toThrow(/entity must still be active, verified and published/);
    expect(snapshot.save).not.toHaveBeenCalled();
  });

  it('rejects comparisons when every measurement context is missing', async () => {
    const entityIds = [new Types.ObjectId(), new Types.ObjectId()];
    const definitionId = new Types.ObjectId();
    definitionModel.findById.mockReturnValue({ lean: vi.fn().mockResolvedValue({
      _id: definitionId, isActive: true, allowedScopes: ['WORLD'], knowledgeScopes: ['WORLD'],
      applicableEntityTypes: ['COUNTRY'], minimumComparableEntities: 2, metric: 'AREA',
      direction: 'DESCENDING', requireSameMeasurementContext: true,
    }) });
    entityModel.find.mockReturnValue({
      select: vi.fn().mockReturnValue({ lean: vi.fn().mockResolvedValue(entityIds.map((_id) => ({ _id }))) }),
    });
    knowledgeModel.find.mockReturnValue({
      select: vi.fn().mockReturnValue({ lean: vi.fn().mockResolvedValue(entityIds.map((subjectEntityId) => ({
        _id: new Types.ObjectId(), subjectEntityId,
        measurement: { value: 100, unit: 'km2' }, sources: [{ url: 'https://example.org/source' }],
      }))) }),
    });

    await expect(service.calculateSnapshot({ comparisonDefinitionId: String(definitionId), scope: 'WORLD' }))
      .rejects.toThrow(/different or missing measurement contexts/);
  });

  it('rejects mixed measurement units instead of comparing incompatible values', async () => {
    const entityIds = [new Types.ObjectId(), new Types.ObjectId()];
    const definitionId = new Types.ObjectId();
    definitionModel.findById.mockReturnValue({
      lean: vi.fn().mockResolvedValue({
        _id: definitionId, isActive: true, allowedScopes: ['WORLD'], knowledgeScopes: ['WORLD'],
        applicableEntityTypes: ['COUNTRY'], minimumComparableEntities: 2, metric: 'AREA',
        direction: 'DESCENDING', requireSameMeasurementContext: true,
      }),
    });
    entityModel.find.mockReturnValue({
      select: vi.fn().mockReturnValue({ lean: vi.fn().mockResolvedValue(entityIds.map((_id) => ({ _id }))) }),
    });
    knowledgeModel.find.mockReturnValue({
      select: vi.fn().mockReturnValue({
        lean: vi.fn().mockResolvedValue(entityIds.map((subjectEntityId, index) => ({
          _id: new Types.ObjectId(), subjectEntityId,
          measurement: { value: 100, unit: index ? 'm2' : 'km2', measurementContext: 'area' },
          sources: [{ url: 'https://example.org/source' }],
        }))),
      }),
    });

    await expect(service.calculateSnapshot({
      comparisonDefinitionId: String(definitionId),
      scope: 'WORLD',
    })).rejects.toThrow(/incompatible units/);
  });

  it('uses only matching geographic feature profiles with active source records', async () => {
    const entityIds = [new Types.ObjectId(), new Types.ObjectId()];
    const definitionId = new Types.ObjectId();
    const sourceIds = [new Types.ObjectId(), new Types.ObjectId()];
    const profiles = entityIds.map((featureEntityId, index) => ({
      _id: new Types.ObjectId(), featureEntityId, sourceIds: [sourceIds[index]],
      measurements: [{ metric: 'LENGTH', value: index ? 80 : 120, normalizedValue: index ? 80 : 120,
        unit: 'km', normalizedUnit: 'km', measurementContext: 'main channel length' }],
    }));
    definitionModel.findById.mockReturnValue({ lean: vi.fn().mockResolvedValue({
      _id: definitionId, isActive: true, allowedScopes: ['WORLD'], knowledgeScopes: ['WORLD'],
      applicableEntityTypes: ['RIVER'], minimumComparableEntities: 2, metric: 'LENGTH',
      direction: 'DESCENDING', requireSameMeasurementContext: true,
    }) });
    entityModel.find.mockReturnValue({
      select: vi.fn().mockReturnValue({ lean: vi.fn().mockResolvedValue(entityIds.map((_id) => ({ _id }))) }),
    });
    knowledgeModel.find.mockReturnValue({
      select: vi.fn().mockReturnValue({ lean: vi.fn().mockResolvedValue([]) }),
    });
    geographicProfileModel.find.mockReturnValue({
      select: vi.fn().mockReturnValue({ lean: vi.fn().mockResolvedValue(profiles) }),
    });
    sourceModel.find.mockReturnValue({
      select: vi.fn().mockReturnValue({ lean: vi.fn().mockResolvedValue(sourceIds.map((_id) => ({ _id }))) }),
    });

    const snapshot = await service.calculateSnapshot({ comparisonDefinitionId: String(definitionId), scope: 'WORLD' });

    expect(geographicProfileModel.find.mock.calls[0][0].featureType).toBe('RIVER');
    expect(snapshot.rankedEntities.map((item: any) => item.rank)).toEqual([1, 2]);
    expect(snapshot.rankedEntities.every((item: any) => item.knowledgeRecordIds.length === 0 && item.geographicProfileIds.length === 1)).toBe(true);
  });

  it('limits continent geographic profiles to countries linked to that continent', async () => {
    const continentId = new Types.ObjectId();
    const countryIds = [new Types.ObjectId(), new Types.ObjectId()];
    const riverIds = [new Types.ObjectId(), new Types.ObjectId()];
    const sourceIds = [new Types.ObjectId(), new Types.ObjectId()];
    const definitionId = new Types.ObjectId();
    definitionModel.findById.mockReturnValue({ lean: vi.fn().mockResolvedValue({
      _id: definitionId, isActive: true, allowedScopes: ['CONTINENT'], knowledgeScopes: ['WORLD'],
      applicableEntityTypes: ['RIVER'], minimumComparableEntities: 2, metric: 'LENGTH',
      direction: 'DESCENDING', requireSameMeasurementContext: true,
    }) });
    entityModel.findOne.mockReturnValue({
      select: vi.fn().mockReturnValue({ lean: vi.fn().mockResolvedValue({ _id: continentId }) }),
    });
    entityModel.find.mockReturnValue({
      select: vi.fn().mockReturnValue({ lean: vi.fn().mockResolvedValue(riverIds.map((_id) => ({ _id }))) }),
    });
    relationshipModel.find.mockReturnValue({
      select: vi.fn().mockReturnValue({ lean: vi.fn().mockResolvedValue(countryIds.map((fromEntityId) => ({ fromEntityId }))) }),
    });
    knowledgeModel.find.mockReturnValue({
      select: vi.fn().mockReturnValue({ lean: vi.fn().mockResolvedValue([]) }),
    });
    geographicProfileModel.find.mockReturnValue({
      select: vi.fn().mockReturnValue({ lean: vi.fn().mockResolvedValue(riverIds.map((featureEntityId, index) => ({
        _id: new Types.ObjectId(), featureEntityId, countryEntityIds: [countryIds[index]], sourceIds: [sourceIds[index]],
        measurements: [{ metric: 'LENGTH', value: 100 - index * 10, unit: 'km', normalizedValue: 100 - index * 10,
          normalizedUnit: 'km', measurementContext: 'main channel length' }],
      }))) }),
    });
    sourceModel.find.mockReturnValue({
      select: vi.fn().mockReturnValue({ lean: vi.fn().mockResolvedValue(sourceIds.map((_id) => ({ _id }))) }),
    });

    await service.calculateSnapshot({
      comparisonDefinitionId: String(definitionId), scope: 'CONTINENT', scopeEntityId: String(continentId),
    });

    expect(relationshipModel.find).toHaveBeenCalledWith(expect.objectContaining({
      relationshipType: 'PART_OF', toEntityId: continentId, verificationStatus: 'verified', publicationStatus: 'published',
    }));
    expect(geographicProfileModel.find.mock.calls[0][0].countryEntityIds).toEqual({ $in: countryIds });
  });

  it('does not use geographic profiles for non-geographic entity types', async () => {
    const definitionId = new Types.ObjectId();
    definitionModel.findById.mockReturnValue({ lean: vi.fn().mockResolvedValue({
      _id: definitionId, isActive: true, allowedScopes: ['WORLD'], knowledgeScopes: ['WORLD'],
      applicableEntityTypes: ['COUNTRY'], minimumComparableEntities: 2, metric: 'AREA',
      direction: 'DESCENDING', requireSameMeasurementContext: false,
    }) });
    entityModel.find.mockReturnValue({
      select: vi.fn().mockReturnValue({ lean: vi.fn().mockResolvedValue([]) }),
    });
    knowledgeModel.find.mockReturnValue({
      select: vi.fn().mockReturnValue({ lean: vi.fn().mockResolvedValue([]) }),
    });
    geographicProfileModel.find.mockReturnValue({
      select: vi.fn().mockReturnValue({ lean: vi.fn().mockResolvedValue([]) }),
    });

    await expect(service.calculateSnapshot({ comparisonDefinitionId: String(definitionId), scope: 'WORLD' }))
      .rejects.toThrow(/Not enough verified comparable entities/);
    expect(geographicProfileModel.find.mock.calls[0][0].featureType).toEqual({ $in: [] });
  });

  it('invalidates published snapshots and their generated questions when a linked fact is no longer valid', async () => {
    const entityId = new Types.ObjectId();
    const recordId = new Types.ObjectId();
    const snapshotId = new Types.ObjectId();
    snapshotModel.find.mockReturnValue({
      lean: vi.fn().mockResolvedValue([{
        _id: snapshotId, entityType: 'COUNTRY', metric: 'AREA',
        referenceDate: new Date('2026-01-01T00:00:00.000Z'),
        rankedEntities: [{ entityId, knowledgeRecordIds: [recordId], geographicProfileIds: [] }],
      }]),
    });
    entityModel.find.mockReturnValue({
      select: vi.fn().mockReturnValue({ lean: vi.fn().mockResolvedValue([{ _id: entityId, entityType: 'COUNTRY' }]) }),
    });
    knowledgeModel.find.mockReturnValue({
      select: vi.fn().mockReturnValue({ lean: vi.fn().mockResolvedValue([]) }),
    });
    snapshotModel.updateOne.mockResolvedValue({ modifiedCount: 1 });
    questionModel.updateMany.mockResolvedValue({ modifiedCount: 2 });

    const result = await service.auditPublishedDependencies();

    expect(result).toMatchObject({ checked: 1, invalidated: 1, invalidatedQuestions: 2, unchanged: 0 });
    expect(snapshotModel.updateOne).toHaveBeenCalledWith(
      { _id: snapshotId, verificationStatus: 'verified', publicationStatus: 'published' },
      expect.objectContaining({ $set: { verificationStatus: 'needs_review', publicationStatus: 'draft' } }),
    );
    expect(questionModel.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({ $or: expect.arrayContaining([{ comparisonSnapshotId: snapshotId }]) }),
      expect.objectContaining({ $set: { status: 'rejected', verificationStatus: 'needs_review' }, $unset: expect.objectContaining({ generationKey: 1 }) }),
    );
  });

  it('invalidates a published snapshot when an approved fact measurement changes', async () => {
    const entityId = new Types.ObjectId();
    const recordId = new Types.ObjectId();
    const snapshotId = new Types.ObjectId();
    snapshotModel.find.mockReturnValue({
      lean: vi.fn().mockResolvedValue([{
        _id: snapshotId, entityType: 'COUNTRY', metric: 'AREA',
        referenceDate: new Date('2026-01-01T00:00:00.000Z'),
        rankedEntities: [{
          entityId, measuredValue: 100, normalizedValue: 100, unit: 'km2', normalizedUnit: 'km2',
          knowledgeRecordIds: [recordId], geographicProfileIds: [],
        }],
      }]),
    });
    entityModel.find.mockReturnValue({
      select: vi.fn().mockReturnValue({ lean: vi.fn().mockResolvedValue([{ _id: entityId, entityType: 'COUNTRY' }]) }),
    });
    knowledgeModel.find.mockReturnValue({
      select: vi.fn().mockReturnValue({ lean: vi.fn().mockResolvedValue([{
        _id: recordId, subjectEntityId: entityId,
        measurement: { value: 90, normalizedValue: 90, unit: 'km2', normalizedUnit: 'km2' },
        sources: [{ url: 'https://example.org/current-fact' }],
      }]) }),
    });
    snapshotModel.updateOne.mockResolvedValue({ modifiedCount: 1 });
    questionModel.updateMany.mockResolvedValue({ modifiedCount: 1 });

    const result = await service.auditPublishedDependencies();

    expect(result.invalidated).toBe(1);
    expect(result.issues[0].reason).toMatch(/measurement changed/);
    expect(questionModel.updateMany).toHaveBeenCalledTimes(1);
  });

});
