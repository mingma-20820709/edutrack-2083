import { BadRequestException } from '@nestjs/common';
import { Types } from 'mongoose';
import { GkCommunityDataService } from './gk-community-data.service.js';

describe('GkCommunityDataService', () => {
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
  let service: GkCommunityDataService;

  const selectLean = (value: any) => ({
    select: vi.fn().mockReturnValue({ lean: vi.fn().mockResolvedValue(value) }),
  });

  beforeEach(() => {
    vi.clearAllMocks();
    entityModel.findOne.mockReturnValue(selectLean({ _id: new Types.ObjectId() }));
    sourceModel.find.mockImplementation((filter: any) => selectLean((filter._id.$in || []).map((id: any) => ({ _id: id }))));
    areaModel.find.mockReturnValue(selectLean([]));
    service = new GkCommunityDataService(entityModel, sourceModel, areaModel, profileModel);
  });

  it('creates an unverified community profile with separately sourced classification and population claims', async () => {
    const communityId = new Types.ObjectId();
    const countryId = new Types.ObjectId();
    const languageId = new Types.ObjectId();
    const sourceId = new Types.ObjectId();
    const userId = new Types.ObjectId();
    const result = await service.createProfile({
      communityEntityId: String(communityId),
      countryEntityIds: [String(countryId)],
      languageEntityIds: [String(languageId)],
      classificationClaims: [{
        classificationSystem: 'National census classification',
        classificationLabel: 'Census-reported group',
        geographicScopeEntityId: String(countryId),
        sourceIds: [String(sourceId)],
      }],
      populationClaims: [{
        population: 125000,
        referenceDate: new Date('2021-11-25'),
        populationBasis: 'Self-identified census population',
        geographicScopeEntityId: String(countryId),
        sourceIds: [String(sourceId)],
      }],
      sourceIds: [String(sourceId)],
    }, String(userId));

    expect(profileModel).toHaveBeenCalledWith(expect.objectContaining({
      communityEntityId: communityId,
      countryEntityIds: [countryId],
      languageEntityIds: [languageId],
      verificationStatus: 'unverified',
      publicationStatus: 'pending',
      createdBy: userId,
    }));
    expect(result.publicationStatus).toBe('pending');
  });

  it('rejects a population claim whose geographic scope is not attached to the community profile', async () => {
    const countryId = new Types.ObjectId();
    const unrelatedCountryId = new Types.ObjectId();
    await expect(service.createProfile({
      communityEntityId: String(new Types.ObjectId()),
      countryEntityIds: [String(countryId)],
      populationClaims: [{
        population: 1000,
        referenceDate: new Date('2021-01-01'),
        populationBasis: 'Census count',
        geographicScopeEntityId: String(unrelatedCountryId),
        sourceIds: [String(new Types.ObjectId())],
      }],
      sourceIds: [String(new Types.ObjectId())],
    }, String(new Types.ObjectId()))).rejects.toThrow(/Population claim scope must be one of the profile country/);
    expect(profileModel).not.toHaveBeenCalled();
  });

  it('allows a source to be reused across different classification and population claims', async () => {
    const countryId = new Types.ObjectId();
    const sourceId = new Types.ObjectId();
    await expect(service.createProfile({
      communityEntityId: String(new Types.ObjectId()),
      countryEntityIds: [String(countryId)],
      classificationClaims: [
        { classificationSystem: 'Census A', classificationLabel: 'Label A', sourceIds: [String(sourceId)] },
        { classificationSystem: 'Census B', classificationLabel: 'Label B', sourceIds: [String(sourceId)] },
      ],
      sourceIds: [String(sourceId)],
    }, String(new Types.ObjectId()))).resolves.toBeDefined();
  });

  it('rejects classification validity dates that are reversed', async () => {
    const countryId = new Types.ObjectId();
    await expect(service.createProfile({
      communityEntityId: String(new Types.ObjectId()),
      countryEntityIds: [String(countryId)],
      classificationClaims: [{
        classificationSystem: 'Official register',
        classificationLabel: 'Recorded category',
        validFrom: new Date('2025-01-01'),
        validUntil: new Date('2024-01-01'),
        sourceIds: [String(new Types.ObjectId())],
      }],
      sourceIds: [String(new Types.ObjectId())],
    }, String(new Types.ObjectId()))).rejects.toThrow(/validUntil must be on or after validFrom/);
  });
});
