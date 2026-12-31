import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { GkEntity } from './schemas/gk-entity.schema.js';
import { GkSource } from './schemas/gk-source.schema.js';
import { GkEntityRelationship } from './schemas/gk-entity-relationship.schema.js';
import {
  CreateGkEntityDto, CreateGkEntityRelationshipDto, CreateGkSourceDto,
  QueryGkEntitiesDto, QueryGkEntityRelationshipsDto, ReviewGkMasterRecordDto,
} from './dto/gk-master-data.dto.js';

@Injectable()
export class GkMasterDataService {
  constructor(
    @InjectModel(GkEntity.name) private readonly entityModel: Model<GkEntity>,
    @InjectModel(GkSource.name) private readonly sourceModel: Model<GkSource>,
    @InjectModel(GkEntityRelationship.name) private readonly relationshipModel: Model<GkEntityRelationship>,
  ) {}

  async listEntities(query: QueryGkEntitiesDto, includeUnpublished = false) {
    const filter: Record<string, unknown> = { lifecycleStatus: 'active' };
    if (query.knowledgeScope) filter.knowledgeScope = query.knowledgeScope;
    if (query.entityType) filter.entityType = query.entityType;
    if (includeUnpublished && query.publicationStatus) filter.publicationStatus = query.publicationStatus;
    if (includeUnpublished && query.verificationStatus) filter.verificationStatus = query.verificationStatus;
    if (!includeUnpublished) {
      filter.verificationStatus = 'verified';
      filter.publicationStatus = 'published';
    }
    if (query.search?.trim()) {
      const term = query.search.trim();
      filter.$or = [
        { 'names.primary': { $regex: this.escapeRegex(term), $options: 'i' } },
        { 'names.english': { $regex: this.escapeRegex(term), $options: 'i' } },
        { 'names.nepali': { $regex: this.escapeRegex(term), $options: 'i' } },
        { 'names.aliases': { $regex: this.escapeRegex(term), $options: 'i' } },
      ];
    }
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
    const [items, total] = await Promise.all([
      this.entityModel.find(filter).sort({ entityType: 1, 'names.primary': 1 })
        .skip((page - 1) * limit).limit(limit).lean(),
      this.entityModel.countDocuments(filter),
    ]);
    return { items, page, limit, total, pages: Math.ceil(total / limit) };
  }

  async createEntity(dto: CreateGkEntityDto, userId: string) {
    const sourceIds = this.uniqueObjectIds(dto.sourceIds || [], 'sourceIds');
    await this.assertSourcesExist(sourceIds);
    const entity = new this.entityModel({
      ...dto,
      slug: dto.slug.trim().toLowerCase(),
      entityCode: dto.entityCode.trim().toUpperCase(),
      sourceIds,
      verificationStatus: 'unverified',
      publicationStatus: 'pending',
      createdBy: new Types.ObjectId(userId),
    });
    return entity.save();
  }

  async listSources(page = 1, limit = 20) {
    const safePage = Math.max(1, Number(page) || 1);
    const safeLimit = Math.min(100, Math.max(1, Number(limit) || 20));
    const filter = { status: 'active' as const };
    const [items, total] = await Promise.all([
      this.sourceModel.find(filter).sort({ publisher: 1, title: 1 })
        .skip((safePage - 1) * safeLimit).limit(safeLimit).lean(),
      this.sourceModel.countDocuments(filter),
    ]);
    return { items, page: safePage, limit: safeLimit, total, pages: Math.ceil(total / safeLimit) };
  }

  async createSource(dto: CreateGkSourceDto, userId: string) {
    const source = new this.sourceModel({
      ...dto,
      sourceCode: dto.sourceCode.trim().toUpperCase(),
      accessedAt: new Date(),
      status: 'active',
      createdBy: new Types.ObjectId(userId),
    });
    return source.save();
  }

  async listRelationships(query: QueryGkEntityRelationshipsDto, includeUnpublished = false) {
    const filter: Record<string, unknown> = {};
    if (query.fromEntityId) filter.fromEntityId = new Types.ObjectId(query.fromEntityId);
    if (query.toEntityId) filter.toEntityId = new Types.ObjectId(query.toEntityId);
    if (query.relationshipType) filter.relationshipType = query.relationshipType;
    if (includeUnpublished && query.publicationStatus) filter.publicationStatus = query.publicationStatus;
    if (includeUnpublished && query.verificationStatus) filter.verificationStatus = query.verificationStatus;
    if (!includeUnpublished) {
      filter.verificationStatus = 'verified';
      filter.publicationStatus = 'published';
    }
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
    const [items, total] = await Promise.all([
      this.relationshipModel.find(filter).sort({ relationshipType: 1, createdAt: -1 })
        .skip((page - 1) * limit).limit(limit).lean(),
      this.relationshipModel.countDocuments(filter),
    ]);
    return { items, page, limit, total, pages: Math.ceil(total / limit) };
  }

  async createRelationship(dto: CreateGkEntityRelationshipDto, userId: string) {
    if (dto.fromEntityId === dto.toEntityId) {
      throw new BadRequestException('An entity cannot have a relationship to itself');
    }
    if (dto.validFrom && dto.validUntil && dto.validUntil < dto.validFrom) {
      throw new BadRequestException('Relationship validUntil must be on or after validFrom');
    }
    const ids = [dto.fromEntityId, dto.toEntityId].map((id) => new Types.ObjectId(id));
    const entities = await this.entityModel.find({ _id: { $in: ids }, lifecycleStatus: 'active' })
      .select('_id entityType').lean();
    if (entities.length !== 2) throw new BadRequestException('Both relationship entities must exist and be active');
    const fromEntity: any = entities.find((entity: any) => String(entity._id) === dto.fromEntityId);
    const toEntity: any = entities.find((entity: any) => String(entity._id) === dto.toEntityId);
    this.assertRelationshipEntityTypes(dto.relationshipType, fromEntity.entityType, toEntity.entityType);
    const sourceIds = this.uniqueObjectIds(dto.sourceIds || [], 'sourceIds');
    await this.assertSourcesExist(sourceIds);
    const relationship = new this.relationshipModel({
      ...dto,
      fromEntityId: ids[0],
      toEntityId: ids[1],
      sourceIds,
      verificationStatus: 'unverified',
      publicationStatus: 'pending',
      createdBy: new Types.ObjectId(userId),
    });
    return relationship.save();
  }

  async reviewEntity(id: string, dto: ReviewGkMasterRecordDto, reviewerId: string) {
    const entity = await this.entityModel.findById(id);
    if (!entity) throw new NotFoundException('GK entity not found');
    if (dto.status === 'approved') {
      if (entity.lifecycleStatus !== 'active') throw new BadRequestException('Only active GK entities can be approved');
      if (!entity.sourceIds?.length) throw new BadRequestException('Attach at least one source before approving a GK entity');
      await this.assertSourcesExist(entity.sourceIds.map(String));
      entity.verificationStatus = 'verified';
      entity.publicationStatus = 'published';
    } else {
      entity.verificationStatus = 'needs_review';
      entity.publicationStatus = 'rejected';
    }
    entity.reviewedBy = new Types.ObjectId(reviewerId);
    entity.reviewedAt = new Date();
    return entity.save();
  }

  async reviewRelationship(id: string, dto: ReviewGkMasterRecordDto, reviewerId: string) {
    const relationship = await this.relationshipModel.findById(id);
    if (!relationship) throw new NotFoundException('GK entity relationship not found');
    if (dto.status === 'approved') {
      if (!relationship.sourceIds?.length) throw new BadRequestException('Attach at least one source before approving a relationship');
      await this.assertSourcesExist(relationship.sourceIds.map(String));
      if (relationship.validFrom && relationship.validUntil && relationship.validUntil < relationship.validFrom) {
        throw new BadRequestException('Relationship validUntil must be on or after validFrom');
      }
      const [fromEntity, toEntity] = await Promise.all([
        this.entityModel.findOne({
          _id: relationship.fromEntityId, lifecycleStatus: 'active',
          verificationStatus: 'verified', publicationStatus: 'published',
        }).select('_id entityType').lean(),
        this.entityModel.findOne({
          _id: relationship.toEntityId, lifecycleStatus: 'active',
          verificationStatus: 'verified', publicationStatus: 'published',
        }).select('_id entityType').lean(),
      ]);
      if (!fromEntity || !toEntity) {
        throw new BadRequestException('Both relationship entities must still be published and verified');
      }
      this.assertRelationshipEntityTypes(relationship.relationshipType, (fromEntity as any).entityType, (toEntity as any).entityType);
      relationship.verificationStatus = 'verified';
      relationship.publicationStatus = 'published';
    } else {
      relationship.verificationStatus = 'needs_review';
      relationship.publicationStatus = 'rejected';
    }
    relationship.reviewedBy = new Types.ObjectId(reviewerId);
    return relationship.save();
  }

  private assertRelationshipEntityTypes(relationshipType: string, fromType: string, toType: string) {
    const rules: Record<string, { from: string[]; to: string[] }> = {
      HAS_CAPITAL: { from: ['COUNTRY'], to: ['CITY'] },
      USES_CURRENCY: { from: ['COUNTRY'], to: ['CURRENCY'] },
      SPOKEN_IN: { from: ['LANGUAGE'], to: ['COUNTRY'] },
      MEMBER_OF: { from: ['COUNTRY'], to: ['ORGANIZATION'] },
      HAS_MOON: { from: ['PLANET'], to: ['MOON'] },
      ORBITS: { from: ['PLANET', 'MOON'], to: ['STAR'] },
      HAS_NATIONAL_FLAG: { from: ['COUNTRY'], to: ['NATIONAL_SYMBOL'] },
      HAS_NATIONAL_ANTHEM: { from: ['COUNTRY'], to: ['SONG'] },
      HAS_NATIONAL_ANIMAL: { from: ['COUNTRY'], to: ['SPECIES'] },
      HAS_NATIONAL_BIRD: { from: ['COUNTRY'], to: ['SPECIES'] },
      HAS_NATIONAL_FLOWER: { from: ['COUNTRY'], to: ['SPECIES'] },
      HAS_NATIONAL_TREE: { from: ['COUNTRY'], to: ['SPECIES'] },
      HAS_NATIONAL_SPORT: { from: ['COUNTRY'], to: ['SPORT'] },
      HAS_NATIONAL_DISH: { from: ['COUNTRY'], to: ['FOOD'] },
      HAS_NATIONAL_DAY: { from: ['COUNTRY'], to: ['HISTORICAL_EVENT'] },
      HAS_NATIONAL_SYMBOL: { from: ['COUNTRY'], to: ['NATIONAL_SYMBOL'] },
      FLOWS_THROUGH: { from: ['RIVER'], to: ['COUNTRY', 'ADMINISTRATIVE_AREA'] },
      ORIGINATES_IN: { from: ['RIVER'], to: ['COUNTRY', 'ADMINISTRATIVE_AREA'] },
      FLOWS_INTO: { from: ['RIVER'], to: ['RIVER', 'LAKE', 'SEA', 'OCEAN'] },
    };
    const rule = rules[relationshipType];
    if (rule && (!rule.from.includes(fromType) || !rule.to.includes(toType))) {
      throw new BadRequestException(
        `${relationshipType} requires ${rule.from.join('/')} → ${rule.to.join('/')}, received ${fromType} → ${toType}`,
      );
    }
  }

  private async assertSourcesExist(sourceIds: Array<string | Types.ObjectId>) {
    if (!sourceIds.length) return;
    const sources = await this.sourceModel.find({ _id: { $in: sourceIds }, status: 'active' }).select('_id').lean();
    if (sources.length !== sourceIds.length) throw new BadRequestException('One or more GK source references do not exist');
  }

  private uniqueObjectIds(values: string[], field: string): Types.ObjectId[] {
    const unique = [...new Set(values)];
    if (unique.length !== values.length) throw new BadRequestException(`Duplicate ${field} references are not allowed`);
    return unique.map((value) => new Types.ObjectId(value));
  }

  private escapeRegex(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
}
