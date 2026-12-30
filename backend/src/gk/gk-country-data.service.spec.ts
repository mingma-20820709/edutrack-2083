import { BadRequestException } from '@nestjs/common';
import { Types } from 'mongoose';
import { GkCountryDataService } from './gk-country-data.service.js';

describe('GkCountryDataService', () => {
  const entityModel: any = { findOne: vi.fn() };
  const sourceModel: any = { find: vi.fn() };
  const makeModel = () => Object.assign(
    vi.fn().mockImplementation(function (this: any, data: any) {
      Object.assign(this, data);
      this.save = vi.fn().mockResolvedValue(this);
    }),
    { find: vi.fn(), findOne: vi.fn(), findById: vi.fn() },
  );
  const profileModel: any = makeModel();
  const languageModel: any = makeModel();
  const currencyModel: any = makeModel();
  const membershipModel: any = makeModel();
  const administrativeAreaModel: any = makeModel();
  let service: GkCountryDataService;

  const selectLean = (value: any) => ({
    select: vi.fn().mockReturnValue({ lean: vi.fn().mockResolvedValue(value) }),
  });

  beforeEach(() => {
    vi.clearAllMocks();
    service = new GkCountryDataService(
      entityModel, sourceModel, profileModel, languageModel, currencyModel, membershipModel, administrativeAreaModel,
    );
  });

  it('creates a pending hierarchical administrative area profile with canonical entity references', async () => {
    const areaId = new Types.ObjectId();
    const countryId = new Types.ObjectId();
    const userId = new Types.ObjectId();
    entityModel.findOne
      .mockReturnValueOnce(selectLean({ _id: areaId }))
      .mockReturnValueOnce(selectLean({ _id: countryId }));

    const profile = await service.createAdministrativeAreaProfile({
      administrativeAreaEntityId: String(areaId),
      countryEntityId: String(countryId),
      administrativeLevel: 'PROVINCE',
      officialCode: 'NP-P1',
    }, String(userId));

    expect(administrativeAreaModel).toHaveBeenCalledWith(expect.objectContaining({
      administrativeAreaEntityId: areaId, countryEntityId: countryId,
      administrativeLevel: 'PROVINCE', verificationStatus: 'unverified',
      publicationStatus: 'pending', createdBy: userId,
    }));
    expect(profile.publicationStatus).toBe('pending');
  });

  it('matches language recognition scope to administrative level', () => {
    const validate = (service as any).assertLanguageScopeArea.bind(service);
    expect(() => validate('PROVINCE', 'PROVINCE')).not.toThrow();
    expect(() => validate('LOCAL', 'RURAL_MUNICIPALITY')).not.toThrow();
    expect(() => validate('PROVINCE', 'DISTRICT')).toThrow(/appropriate administrative area level/);
  });

  it('enforces valid parent levels in the administrative hierarchy', () => {
    const validate = (service as any).assertAdministrativeHierarchy.bind(service);
    expect(() => validate('DISTRICT', 'PROVINCE')).not.toThrow();
    expect(() => validate('RURAL_MUNICIPALITY', 'DISTRICT')).not.toThrow();
    expect(() => validate('WARD', 'MUNICIPALITY')).not.toThrow();
    expect(() => validate('DISTRICT', 'MUNICIPALITY')).toThrow(/must be nested under/);
    expect(() => validate('PROVINCE', 'DISTRICT')).toThrow(/top-level administrative area/);
  });

  it('creates a pending country profile only against an active country entity', async () => {
    const countryId = new Types.ObjectId();
    const userId = new Types.ObjectId();
    entityModel.findOne.mockReturnValue(selectLean({ _id: countryId }));

    const profile = await service.createCountryProfile({
      countryEntityId: String(countryId),
      iso3166Alpha2: 'np',
      iso3166Alpha3: 'npl',
      iso3166NumericCode: '524',
      timeZones: ['Asia/Kathmandu'],
    }, String(userId));

    expect(entityModel.findOne).toHaveBeenCalledWith(expect.objectContaining({
      _id: countryId, entityType: 'COUNTRY', lifecycleStatus: 'active',
    }));
    expect(profileModel).toHaveBeenCalledWith(expect.objectContaining({
      countryEntityId: countryId, iso3166Alpha2: 'NP', iso3166Alpha3: 'NPL',
      verificationStatus: 'unverified', publicationStatus: 'pending', createdBy: userId,
    }));
    expect(profile.publicationStatus).toBe('pending');
  });

  it('rejects language relations that use an entity of the wrong type', async () => {
    const countryId = new Types.ObjectId();
    const wrongLanguageId = new Types.ObjectId();
    entityModel.findOne
      .mockReturnValueOnce(selectLean({ _id: countryId }))
      .mockReturnValueOnce(selectLean(null));

    await expect(service.createCountryLanguageRelation({
      countryEntityId: String(countryId),
      languageEntityId: String(wrongLanguageId),
      recognitionStatus: 'OFFICIAL',
    }, String(new Types.ObjectId()))).rejects.toBeInstanceOf(BadRequestException);
    expect(languageModel).not.toHaveBeenCalled();
  });

  it('requires an end date for a former currency relation', async () => {
    const countryId = new Types.ObjectId();
    const currencyId = new Types.ObjectId();
    entityModel.findOne
      .mockReturnValueOnce(selectLean({ _id: countryId }))
      .mockReturnValueOnce(selectLean({ _id: currencyId }));

    await expect(service.createCountryCurrencyRelation({
      countryEntityId: String(countryId),
      currencyEntityId: String(currencyId),
      usageType: 'FORMER',
    }, String(new Types.ObjectId()))).rejects.toThrow(/must include the date they ceased to be used/);
    expect(currencyModel).not.toHaveBeenCalled();
  });

  it('prevents a country-language relation from using another country administrative area', async () => {
    const countryId = new Types.ObjectId();
    const languageId = new Types.ObjectId();
    const areaId = new Types.ObjectId();
    entityModel.findOne
      .mockReturnValueOnce(selectLean({ _id: countryId }))
      .mockReturnValueOnce(selectLean({ _id: languageId }))
      .mockReturnValueOnce(selectLean({ _id: areaId }));
    administrativeAreaModel.findOne.mockReturnValue(selectLean(null));

    await expect(service.createCountryLanguageRelation({
      countryEntityId: String(countryId),
      languageEntityId: String(languageId),
      recognitionStatus: 'OFFICIAL',
      scopeLevel: 'PROVINCE',
      administrativeAreaEntityId: String(areaId),
    }, String(new Types.ObjectId()))).rejects.toThrow(/must belong to the selected country/);
    expect(languageModel).not.toHaveBeenCalled();
  });

  it('rejects invalid historical validity windows', async () => {
    const countryId = new Types.ObjectId();
    const currencyId = new Types.ObjectId();
    entityModel.findOne
      .mockReturnValueOnce(selectLean({ _id: countryId }))
      .mockReturnValueOnce(selectLean({ _id: currencyId }));

    await expect(service.createCountryCurrencyRelation({
      countryEntityId: String(countryId),
      currencyEntityId: String(currencyId),
      usageType: 'FORMER',
      validFrom: new Date('2025-01-01T00:00:00.000Z'),
      validUntil: new Date('2024-01-01T00:00:00.000Z'),
    }, String(new Types.ObjectId()))).rejects.toThrow(/validUntil must be on or after validFrom/);
    expect(currencyModel).not.toHaveBeenCalled();
  });
});
