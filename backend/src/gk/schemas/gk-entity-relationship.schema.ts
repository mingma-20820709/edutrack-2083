import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { skipSchoolTenant } from '../../schools/school-tenant.plugin.js';

export const GK_ENTITY_RELATION_TYPES = [
  'LOCATED_IN', 'PART_OF', 'BORDERS', 'FLOWS_THROUGH', 'ORIGINATES_IN',
  'FLOWS_INTO', 'MEMBER_OF', 'SPOKEN_IN', 'USES_CURRENCY', 'HAS_CAPITAL',
  'HAS_MOON', 'HAS_NATIONAL_FLAG', 'HAS_NATIONAL_ANTHEM', 'HAS_NATIONAL_ANIMAL',
  'HAS_NATIONAL_BIRD', 'HAS_NATIONAL_FLOWER', 'HAS_NATIONAL_TREE', 'HAS_NATIONAL_SPORT',
  'HAS_NATIONAL_DISH', 'HAS_NATIONAL_DAY', 'HAS_NATIONAL_SYMBOL',
  'DISCOVERED_BY', 'FOUNDED_BY', 'PARTICIPATED_IN',
  'LOCATED_AT', 'ORBITS', 'ASSOCIATED_WITH', 'OTHER',
] as const;

@Schema({ timestamps: true, collection: 'gk_entity_relationships' })
export class GkEntityRelationship {
  @Prop({ type: Types.ObjectId, ref: 'GkEntity', required: true, index: true })
  fromEntityId: Types.ObjectId;

  @Prop({ type: String, required: true, enum: GK_ENTITY_RELATION_TYPES, index: true })
  relationshipType: (typeof GK_ENTITY_RELATION_TYPES)[number];

  @Prop({ type: Types.ObjectId, ref: 'GkEntity', required: true, index: true })
  toEntityId: Types.ObjectId;

  @Prop({ type: Date })
  validFrom?: Date;

  @Prop({ type: Date })
  validUntil?: Date;

  @Prop({ type: Object, default: {} })
  properties: Record<string, unknown>;

  @Prop({ type: [{ type: Types.ObjectId, ref: 'GkSource' }], default: [] })
  sourceIds: Types.ObjectId[];

  @Prop({ type: String, enum: ['unverified', 'verified', 'needs_review'], default: 'unverified', index: true })
  verificationStatus: 'unverified' | 'verified' | 'needs_review';

  @Prop({ type: String, enum: ['draft', 'pending', 'published', 'rejected'], default: 'pending', index: true })
  publicationStatus: 'draft' | 'pending' | 'published' | 'rejected';

  @Prop({ type: Types.ObjectId, ref: 'User' })
  createdBy?: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  reviewedBy?: Types.ObjectId;
}

export const GkEntityRelationshipSchema = SchemaFactory.createForClass(GkEntityRelationship);
skipSchoolTenant(GkEntityRelationshipSchema);
GkEntityRelationshipSchema.index(
  { fromEntityId: 1, relationshipType: 1, toEntityId: 1, validFrom: 1 },
  { unique: true },
);
GkEntityRelationshipSchema.index({ toEntityId: 1, relationshipType: 1 });
