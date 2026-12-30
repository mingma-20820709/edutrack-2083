import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { skipSchoolTenant } from '../../schools/school-tenant.plugin.js';

@Schema({ _id: false })
export class GkCommunityClassificationClaim {
  @Prop({ required: true, trim: true, maxlength: 160 })
  classificationSystem: string;

  @Prop({ required: true, trim: true, maxlength: 160 })
  classificationLabel: string;

  @Prop({ type: Types.ObjectId, ref: 'GkEntity' })
  geographicScopeEntityId?: Types.ObjectId;

  @Prop({ type: Date })
  validFrom?: Date;

  @Prop({ type: Date })
  validUntil?: Date;

  @Prop({ type: [{ type: Types.ObjectId, ref: 'GkSource' }], default: [] })
  sourceIds: Types.ObjectId[];
}
export const GkCommunityClassificationClaimSchema = SchemaFactory.createForClass(GkCommunityClassificationClaim);

@Schema({ _id: false })
export class GkCommunityPopulationClaim {
  @Prop({ required: true, min: 1, validate: { validator: Number.isInteger, message: 'population must be a positive integer' } })
  population: number;

  @Prop({ required: true, type: Date })
  referenceDate: Date;

  @Prop({ required: true, trim: true, maxlength: 180 })
  populationBasis: string;

  @Prop({ type: Types.ObjectId, ref: 'GkEntity', required: true })
  geographicScopeEntityId: Types.ObjectId;

  @Prop({ type: [{ type: Types.ObjectId, ref: 'GkSource' }], default: [] })
  sourceIds: Types.ObjectId[];
}
export const GkCommunityPopulationClaimSchema = SchemaFactory.createForClass(GkCommunityPopulationClaim);

@Schema({ timestamps: true, collection: 'gk_community_profiles' })
export class GkCommunityProfile {
  @Prop({ type: Types.ObjectId, ref: 'GkEntity', required: true, unique: true })
  communityEntityId: Types.ObjectId;

  @Prop({ type: [{ type: Types.ObjectId, ref: 'GkEntity' }], default: [], index: true })
  countryEntityIds: Types.ObjectId[];

  @Prop({ type: [{ type: Types.ObjectId, ref: 'GkEntity' }], default: [] })
  administrativeAreaEntityIds: Types.ObjectId[];

  @Prop({ type: [{ type: Types.ObjectId, ref: 'GkEntity' }], default: [] })
  languageEntityIds: Types.ObjectId[];

  @Prop({ type: [GkCommunityClassificationClaimSchema], default: [] })
  classificationClaims: GkCommunityClassificationClaim[];

  @Prop({ type: [GkCommunityPopulationClaimSchema], default: [] })
  populationClaims: GkCommunityPopulationClaim[];

  @Prop({ trim: true, maxlength: 3000 })
  description?: string;

  @Prop({ trim: true, maxlength: 3000 })
  descriptionNepali?: string;

  @Prop({ type: [{ type: Types.ObjectId, ref: 'GkSource' }], default: [] })
  sourceIds: Types.ObjectId[];

  @Prop({ type: String, enum: ['unverified', 'verified', 'needs_review'], default: 'unverified', index: true })
  verificationStatus: 'unverified' | 'verified' | 'needs_review';

  @Prop({ type: String, enum: ['pending', 'published', 'rejected'], default: 'pending', index: true })
  publicationStatus: 'pending' | 'published' | 'rejected';

  @Prop({ type: Types.ObjectId, ref: 'User' }) createdBy?: Types.ObjectId;
  @Prop({ type: Types.ObjectId, ref: 'User' }) reviewedBy?: Types.ObjectId;
  @Prop({ type: Date }) reviewedAt?: Date;
}
export const GkCommunityProfileSchema = SchemaFactory.createForClass(GkCommunityProfile);
skipSchoolTenant(GkCommunityProfileSchema);
GkCommunityProfileSchema.index({ countryEntityIds: 1, publicationStatus: 1 });
GkCommunityProfileSchema.index({ languageEntityIds: 1, publicationStatus: 1 });
