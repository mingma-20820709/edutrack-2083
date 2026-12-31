import { BadRequestException } from '@nestjs/common';
import { Types } from 'mongoose';
import { GkMasterDataService } from './gk-master-data.service.js';

describe('GkMasterDataService', () => {
  const entityModel: any = { find: vi.fn(), findOne: vi.fn(), countDocuments: vi.fn(), findById: vi.fn() };
  const sourceModel: any = { find: vi.fn(), countDocuments: vi.fn() };
  const relationshipModel: any = { find: vi.fn(), countDocuments: vi.fn(), findById: vi.fn() };
  let service: GkMasterDataService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new GkMasterDataService(entityModel, sourceModel, relationshipModel);
  });

  it('filters platform master-data review queues by requested statuses', async () => {
    const chain: any = { sort: vi.fn().mockReturnThis(), skip: vi.fn().mockReturnThis(), limit: vi.fn().mockReturnThis(), lean: vi.fn().mockResolvedValue([]) };
    entityModel.find.mockReturnValue(chain);
    entityModel.countDocuments.mockResolvedValue(3);
    relationshipModel.find.mockReturnValue(chain);
    relationshipModel.countDocuments.mockResolvedValue(2);

    await service.listEntities({ publicationStatus: 'pending', page: 1, limit: 1 } as any, true);
    await service.listRelationships({ publicationStatus: 'pending', page: 1, limit: 1 } as any, true);

    expect(entityModel.find).toHaveBeenCalledWith({
      lifecycleStatus: 'active', publicationStatus: 'pending',
    });
    expect(relationshipModel.find).toHaveBeenCalledWith({ publicationStatus: 'pending' });
  });

  it('creates entities as unverified and pending regardless of caller-supplied review fields', async () => {
    const userId = new Types.ObjectId();
    const sourceId = new Types.ObjectId();
    sourceModel.find.mockReturnValue({ select: vi.fn().mockReturnValue({ lean: vi.fn().mockResolvedValue([{ _id: sourceId }]) }) });
    const save = vi.fn().mockResolvedValue({ entityCode: 'COUNTRY-NPL', verificationStatus: 'unverified', publicationStatus: 'pending' });
    const constructor = vi.fn(function (this: any, payload: any) { Object.assign(this, payload); this.save = save; });
    (service as any).entityModel = constructor;

    await service.createEntity({
      entityCode: 'country-npl', slug: 'Nepal', entityType: 'COUNTRY', knowledgeScope: 'NEPAL',
      names: { primary: 'Nepal' }, sourceIds: [String(sourceId)],
    } as any, String(userId));

    expect(constructor.mock.calls[0][0]).toMatchObject({
      entityCode: 'COUNTRY-NPL', slug: 'nepal', verificationStatus: 'unverified',
      publicationStatus: 'pending', createdBy: userId,
    });
    expect(save).toHaveBeenCalledOnce();
  });

  it('does not expose unpublished entities to ordinary readers', async () => {
    const chain: any = { sort: vi.fn().mockReturnThis(), skip: vi.fn().mockReturnThis(), limit: vi.fn().mockReturnThis(), lean: vi.fn().mockResolvedValue([]) };
    entityModel.find.mockReturnValue(chain);
    entityModel.countDocuments.mockResolvedValue(0);

    await service.listEntities({ page: 1, limit: 20 } as any);

    expect(entityModel.find).toHaveBeenCalledWith({
      lifecycleStatus: 'active', verificationStatus: 'verified', publicationStatus: 'published',
    });
  });

  it('rejects self-referential entity relationships', async () => {
    const id = new Types.ObjectId().toString();
    await expect(service.createRelationship({
      fromEntityId: id, toEntityId: id, relationshipType: 'PART_OF',
    } as any, String(new Types.ObjectId()))).rejects.toBeInstanceOf(BadRequestException);
  });

  it('validates national-symbol relationship entity types', () => {
    const validate = (service as any).assertRelationshipEntityTypes.bind(service);
    expect(() => validate('HAS_NATIONAL_ANIMAL', 'COUNTRY', 'SPECIES')).not.toThrow();
    expect(() => validate('HAS_NATIONAL_ANIMAL', 'COUNTRY', 'CITY'))
      .toThrow(/requires COUNTRY → SPECIES/);
    expect(() => validate('HAS_NATIONAL_ANTHEM', 'COUNTRY', 'SONG')).not.toThrow();
  });

  it('validates country capital and currency relationship direction', () => {
    const validate = (service as any).assertRelationshipEntityTypes.bind(service);
    expect(() => validate('HAS_CAPITAL', 'COUNTRY', 'CITY')).not.toThrow();
    expect(() => validate('USES_CURRENCY', 'COUNTRY', 'CURRENCY')).not.toThrow();
    expect(() => validate('HAS_CAPITAL', 'CITY', 'COUNTRY')).toThrow(/requires COUNTRY → CITY/);
  });

  it('does not publish a relationship after either referenced entity becomes unpublished', async () => {
    const sourceId = new Types.ObjectId();
    const relationship: any = {
      fromEntityId: new Types.ObjectId(),
      toEntityId: new Types.ObjectId(),
      relationshipType: 'HAS_CAPITAL',
      sourceIds: [sourceId],
      save: vi.fn(),
    };
    relationshipModel.findById.mockResolvedValue(relationship);
    sourceModel.find.mockReturnValue({
      select: vi.fn().mockReturnValue({ lean: vi.fn().mockResolvedValue([{ _id: sourceId }]) }),
    });
    entityModel.findOne.mockReturnValue({
      select: vi.fn().mockReturnValue({ lean: vi.fn().mockResolvedValue(null) }),
    });

    await expect(service.reviewRelationship(
      String(new Types.ObjectId()), { status: 'approved' }, String(new Types.ObjectId()),
    )).rejects.toThrow(/Both relationship entities must still be published and verified/);
    expect(relationship.save).not.toHaveBeenCalled();
  });

  it('does not approve entities without traceable source references', async () => {
    const entity: any = {
      sourceIds: [],
      lifecycleStatus: 'active',
      save: vi.fn(),
    };
    entityModel.findById.mockResolvedValue(entity);

    await expect(service.reviewEntity(String(new Types.ObjectId()), { status: 'approved' }, String(new Types.ObjectId())))
      .rejects.toThrow(/Attach at least one source/);
    expect(entity.save).not.toHaveBeenCalled();
  });
});
