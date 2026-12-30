import { BadRequestException } from '@nestjs/common';
import { Types } from 'mongoose';
import { GkGeographicDataService } from './gk-geographic-data.service.js';

describe('GkGeographicDataService', () => {
  const entityModel: any = { findOne: vi.fn() };
  const sourceModel: any = { find: vi.fn() };
  const areaModel: any = { find: vi.fn() };
  const makeModel = () => Object.assign(
    vi.fn().mockImplementation(function (this: any, data: any) {
      Object.assign(this, data);
      this.save = vi.fn().mockResolvedValue(this);
    }),
    { find: vi.fn(), findById: vi.fn() },
  );
  const profileModel: any = makeModel();
  let service: GkGeographicDataService;

  const selectLean = (value: any) => ({
    select: vi.fn().mockReturnValue({ lean: vi.fn().mockResolvedValue(value) }),
  });

  beforeEach(() => {
    vi.clearAllMocks();
    entityModel.findOne.mockReturnValue(selectLean({ _id: new Types.ObjectId() }));
    sourceModel.find.mockReturnValue(selectLean([]));
    areaModel.find.mockReturnValue(selectLean([]));
    service = new GkGeographicDataService(entityModel, sourceModel, areaModel, profileModel);
  });

  it('creates a pending mountain profile with typed measurements and sourced references', async () => {
    const featureId = new Types.ObjectId();
    const countryId = new Types.ObjectId();
    const sourceId = new Types.ObjectId();
    const userId = new Types.ObjectId();
    sourceModel.find.mockReturnValue(selectLean([{ _id: sourceId }]));

    const result = await service.createProfile({
      featureEntityId: String(featureId),
      featureType: 'MOUNTAIN',
      countryEntityIds: [String(countryId)],
      measurements: [{ metric: 'ELEVATION', value: 8848.86, unit: 'm', normalizedValue: 8848.86, normalizedUnit: 'm', measurementContext: 'above sea level' }],
      sourceIds: [String(sourceId)],
    }, String(userId));

    expect(profileModel).toHaveBeenCalledWith(expect.objectContaining({
      featureEntityId: featureId,
      featureType: 'MOUNTAIN',
      countryEntityIds: [countryId],
      verificationStatus: 'unverified',
      publicationStatus: 'pending',
      createdBy: userId,
    }));
    expect(result.publicationStatus).toBe('pending');
  });

  it('rejects a profile when its canonical entity has a different type', async () => {
    entityModel.findOne.mockReturnValue(selectLean(null));
    await expect(service.createProfile({
      featureEntityId: String(new Types.ObjectId()),
      featureType: 'RIVER',
    }, String(new Types.ObjectId()))).rejects.toBeInstanceOf(BadRequestException);
    expect(profileModel).not.toHaveBeenCalled();
  });

  it('requires every administrative area to belong to an associated country', async () => {
    const featureId = new Types.ObjectId();
    const countryId = new Types.ObjectId();
    const areaId = new Types.ObjectId();
    areaModel.find.mockReturnValue(selectLean([]));
    await expect(service.createProfile({
      featureEntityId: String(featureId),
      featureType: 'LAKE',
      countryEntityIds: [String(countryId)],
      administrativeAreaEntityIds: [String(areaId)],
    }, String(new Types.ObjectId()))).rejects.toThrow(/must belong to one of the associated countries/);
    expect(profileModel).not.toHaveBeenCalled();
  });

  it('rejects duplicate or incompatible measurement values', () => {
    const validate = (service as any).assertMeasurements.bind(service);
    expect(() => validate([
      { metric: 'AREA', value: 100, unit: 'km2' },
      { metric: 'area', value: 120, unit: 'km2' },
    ])).toThrow(/Duplicate geographic measurement metric/);
    expect(() => validate([{ metric: 'LENGTH', value: 10, unit: 'km', normalizedValue: 5 }]))
      .toThrow(/must be provided together/);
  });

  it('requires traceable sources before a geographic profile can be approved', async () => {
    const profileId = new Types.ObjectId();
    const featureId = new Types.ObjectId();
    const profile: any = {
      featureEntityId: featureId, featureType: 'RIVER', countryEntityIds: [],
      administrativeAreaEntityIds: [], measurements: [], sourceIds: [],
      save: vi.fn().mockResolvedValue(this),
    };
    profileModel.findById.mockResolvedValue(profile);
    await expect(service.reviewProfile(String(profileId), { status: 'approved' }, String(new Types.ObjectId())))
      .rejects.toThrow(/Attach at least one source/);
  });
});
