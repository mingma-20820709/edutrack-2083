import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { skipSchoolTenant } from '../../schools/school-tenant.plugin.js';

export const GK_ENTITY_TYPES = [
  'CONTINENT', 'COUNTRY', 'TERRITORY', 'ADMINISTRATIVE_AREA', 'CITY',
  'LANGUAGE', 'CURRENCY', 'ORGANIZATION', 'RIVER', 'LAKE', 'MOUNTAIN',
  'DESERT', 'ISLAND', 'OCEAN', 'SEA', 'WATERFALL', 'GLACIER',
  'NATIONAL_PARK', 'TEMPLE', 'HERITAGE_SITE', 'COMMUNITY', 'PERSON',
  'HISTORICAL_EVENT', 'SCIENTIFIC_ENTITY', 'PLANET', 'STAR', 'GALAXY',
  'MOON', 'SPACE_MISSION', 'SPECIES', 'FOOD', 'SONG', 'NATIONAL_SYMBOL',
  'SPORT', 'TEAM', 'TOURNAMENT', 'AWARD', 'INVENTION', 'OTHER',
] as const;

export const GK_ENTITY_SCOPES = ['NEPAL', 'WORLD', 'IQ'] as const;
export const GK_ENTITY_VERIFICATION_STATES = ['unverified', 'verified', 'needs_review'] as const;
export const GK_ENTITY_PUBLICATION_STATES = ['draft', 'pending', 'published', 'rejected'] as const;

@Schema({ _id: false })
export class GkEntityNames {
  @Prop({ required: true, trim: true, maxlength: 300 })
  primary: string;

  @Prop({ trim: true, maxlength: 300 })
  english?: string;

  @Prop({ trim: true, maxlength: 300 })
  nepali?: string;

  @Prop({ type: [String], default: [] })
  aliases: string[];
}
export const GkEntityNamesSchema = SchemaFactory.createForClass(GkEntityNames);

@Schema({ timestamps: true, collection: 'gk_entities' })
export class GkEntity {
  @Prop({ required: true, trim: true, uppercase: true, maxlength: 80, unique: true })
  entityCode: string;

  @Prop({ required: true, trim: true, lowercase: true, maxlength: 180 })
  slug: string;

  @Prop({ type: String, required: true, enum: GK_ENTITY_TYPES, index: true })
  entityType: (typeof GK_ENTITY_TYPES)[number];

  @Prop({ type: String, required: true, enum: GK_ENTITY_SCOPES, index: true })
  knowledgeScope: (typeof GK_ENTITY_SCOPES)[number];

  @Prop({ type: GkEntityNamesSchema, required: true })
  names: GkEntityNames;

  @Prop({ trim: true, maxlength: 3000 })
  description?: string;

  @Prop({ trim: true, maxlength: 3000 })
  descriptionNepali?: string;

  @Prop({ type: String, enum: ['active', 'inactive', 'merged'], default: 'active', index: true })
  lifecycleStatus: 'active' | 'inactive' | 'merged';

  @Prop({ type: Types.ObjectId, ref: 'GkEntity' })
  mergedIntoEntityId?: Types.ObjectId;

  @Prop({ type: String, enum: GK_ENTITY_VERIFICATION_STATES, default: 'unverified', index: true })
  verificationStatus: (typeof GK_ENTITY_VERIFICATION_STATES)[number];

  @Prop({ type: String, enum: GK_ENTITY_PUBLICATION_STATES, default: 'pending', index: true })
  publicationStatus: (typeof GK_ENTITY_PUBLICATION_STATES)[number];

  @Prop({ type: [{ type: Types.ObjectId, ref: 'GkSource' }], default: [] })
  sourceIds: Types.ObjectId[];

  @Prop({ type: Types.ObjectId, ref: 'User' })
  createdBy?: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  reviewedBy?: Types.ObjectId;

  @Prop({ type: Date })
  reviewedAt?: Date;
}

export const GkEntitySchema = SchemaFactory.createForClass(GkEntity);
skipSchoolTenant(GkEntitySchema);
GkEntitySchema.index({ entityType: 1, knowledgeScope: 1, slug: 1 }, { unique: true });
GkEntitySchema.index({ 'names.primary': 'text', 'names.english': 'text', 'names.nepali': 'text', 'names.aliases': 'text' });
GkEntitySchema.index({ knowledgeScope: 1, entityType: 1, publicationStatus: 1, lifecycleStatus: 1 });
