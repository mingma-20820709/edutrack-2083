import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { skipSchoolTenant } from '../../schools/school-tenant.plugin.js';
import { GK_ENTITY_TYPES } from './gk-entity.schema.js';

export const GK_COMPARISON_FAMILIES = [
  'SIZE', 'LENGTH', 'HEIGHT', 'DEPTH', 'POPULATION', 'AGE',
  'SPEED', 'TEMPERATURE', 'DISTANCE', 'QUANTITY', 'RANKING',
] as const;
export const GK_COMPARISON_DIRECTIONS = ['ASCENDING', 'DESCENDING'] as const;
export const GK_COMPARISON_SCOPES = [
  'WORLD', 'CONTINENT', 'COUNTRY', 'ADMINISTRATIVE_AREA',
  'SOLAR_SYSTEM', 'UNIVERSE',
] as const;
export const GK_COMPARISON_DIFFICULTIES = ['easy', 'medium', 'hard'] as const;

@Schema({ timestamps: true, collection: 'gk_comparison_definitions' })
export class GkComparisonDefinition {
  @Prop({ required: true, trim: true, uppercase: true, maxlength: 100, unique: true })
  comparisonCode: string;

  @Prop({ required: true, trim: true, maxlength: 200 })
  name: string;

  @Prop({ trim: true, maxlength: 200 })
  nameNepali?: string;

  @Prop({ type: String, required: true, enum: GK_COMPARISON_FAMILIES })
  comparisonFamily: (typeof GK_COMPARISON_FAMILIES)[number];

  @Prop({ required: true, trim: true, uppercase: true, maxlength: 80 })
  metric: string;

  @Prop({ type: String, required: true, enum: GK_COMPARISON_DIRECTIONS })
  direction: (typeof GK_COMPARISON_DIRECTIONS)[number];

  @Prop({ type: [String], enum: ['NEPAL', 'WORLD', 'IQ'], default: ['WORLD'] })
  knowledgeScopes: Array<'NEPAL' | 'WORLD' | 'IQ'>;

  @Prop({ type: [String], enum: GK_ENTITY_TYPES, required: true })
  applicableEntityTypes: (typeof GK_ENTITY_TYPES[number])[];

  @Prop({ type: [String], enum: GK_COMPARISON_SCOPES, default: ['WORLD'] })
  allowedScopes: (typeof GK_COMPARISON_SCOPES[number])[];

  @Prop({ type: Number, min: 2, default: 2 })
  minimumComparableEntities: number;

  @Prop({ default: true })
  requireSameUnit: boolean;

  @Prop({ default: true })
  requireSameMeasurementContext: boolean;

  @Prop({ type: String, enum: GK_COMPARISON_DIFFICULTIES, default: 'medium' })
  defaultDifficulty: (typeof GK_COMPARISON_DIFFICULTIES)[number];

  @Prop({ default: true })
  isActive: boolean;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  createdBy?: Types.ObjectId;
}
export const GkComparisonDefinitionSchema = SchemaFactory.createForClass(GkComparisonDefinition);
skipSchoolTenant(GkComparisonDefinitionSchema);
GkComparisonDefinitionSchema.index({ isActive: 1, comparisonFamily: 1, metric: 1 });

@Schema({ _id: false })
export class GkRankedEntity {
  @Prop({ type: Types.ObjectId, ref: 'GkEntity', required: true })
  entityId: Types.ObjectId;

  @Prop({ type: Number, required: true })
  measuredValue: number;

  @Prop({ required: true, trim: true, maxlength: 40 })
  unit: string;

  @Prop({ type: Number })
  normalizedValue?: number;

  @Prop({ trim: true, maxlength: 40 })
  normalizedUnit?: string;

  @Prop({ trim: true, maxlength: 1000 })
  measurementContext?: string;

  @Prop({ type: Number, required: true, min: 1 })
  rank: number;

  @Prop({ type: [{ type: Types.ObjectId, ref: 'GkSource' }], default: [] })
  sourceIds: Types.ObjectId[];

  @Prop({ type: [{ type: Types.ObjectId, ref: 'GkKnowledgeRecord' }], default: [] })
  knowledgeRecordIds: Types.ObjectId[];

  @Prop({ type: [{ type: Types.ObjectId, ref: 'GkGeographicProfile' }], default: [] })
  geographicProfileIds: Types.ObjectId[];
}
export const GkRankedEntitySchema = SchemaFactory.createForClass(GkRankedEntity);

@Schema({ timestamps: true, collection: 'gk_comparison_snapshots' })
export class GkComparisonSnapshot {
  @Prop({ type: Types.ObjectId, ref: 'GkComparisonDefinition', required: true, index: true })
  comparisonDefinitionId: Types.ObjectId;

  @Prop({ required: true, trim: true, uppercase: true, maxlength: 100, index: true })
  comparisonCode: string;

  @Prop({ type: String, required: true, enum: GK_COMPARISON_SCOPES, index: true })
  scope: (typeof GK_COMPARISON_SCOPES)[number];

  @Prop({ type: Types.ObjectId, ref: 'GkEntity' })
  scopeEntityId?: Types.ObjectId;

  @Prop({ type: String, required: true, enum: GK_ENTITY_TYPES, index: true })
  entityType: (typeof GK_ENTITY_TYPES)[number];

  @Prop({ required: true, trim: true, uppercase: true, maxlength: 80 })
  metric: string;

  @Prop({ type: String, required: true, enum: GK_COMPARISON_DIRECTIONS })
  direction: (typeof GK_COMPARISON_DIRECTIONS)[number];

  @Prop({ type: [GkRankedEntitySchema], default: [] })
  rankedEntities: GkRankedEntity[];

  @Prop({ type: Date, required: true })
  referenceDate: Date;

  @Prop({ type: String, enum: ['unverified', 'verified', 'needs_review'], default: 'unverified', index: true })
  verificationStatus: 'unverified' | 'verified' | 'needs_review';

  @Prop({ type: String, enum: ['draft', 'pending', 'published', 'rejected'], default: 'pending', index: true })
  publicationStatus: 'draft' | 'pending' | 'published' | 'rejected';

  @Prop({ type: Types.ObjectId, ref: 'User' })
  reviewedBy?: Types.ObjectId;

  @Prop({ type: Date })
  reviewedAt?: Date;
}
export const GkComparisonSnapshotSchema = SchemaFactory.createForClass(GkComparisonSnapshot);
skipSchoolTenant(GkComparisonSnapshotSchema);
GkComparisonSnapshotSchema.index({ comparisonCode: 1, scope: 1, scopeEntityId: 1, referenceDate: -1 });
