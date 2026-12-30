import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { skipSchoolTenant } from '../../schools/school-tenant.plugin.js';

@Schema({ timestamps: true, collection: 'gk_country_currency_relations' })
export class GkCountryCurrencyRelation {
  @Prop({ type: Types.ObjectId, ref: 'GkEntity', required: true, index: true })
  countryEntityId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'GkEntity', required: true, index: true })
  currencyEntityId: Types.ObjectId;

  @Prop({ type: String, required: true, enum: ['OFFICIAL', 'LEGAL_TENDER', 'ACCOUNTING', 'PARALLEL', 'FORMER'] })
  usageType: 'OFFICIAL' | 'LEGAL_TENDER' | 'ACCOUNTING' | 'PARALLEL' | 'FORMER';

  @Prop({ type: Date }) validFrom?: Date;
  @Prop({ type: Date }) validUntil?: Date;
  @Prop({ trim: true, maxlength: 1000 }) note?: string;
  @Prop({ type: [{ type: Types.ObjectId, ref: 'GkSource' }], default: [] }) sourceIds: Types.ObjectId[];

  @Prop({ type: String, enum: ['unverified', 'verified', 'needs_review'], default: 'unverified', index: true })
  verificationStatus: 'unverified' | 'verified' | 'needs_review';
  @Prop({ type: String, enum: ['pending', 'published', 'rejected'], default: 'pending', index: true })
  publicationStatus: 'pending' | 'published' | 'rejected';
  @Prop({ type: Types.ObjectId, ref: 'User' }) createdBy?: Types.ObjectId;
  @Prop({ type: Types.ObjectId, ref: 'User' }) reviewedBy?: Types.ObjectId;
  @Prop({ type: Date }) reviewedAt?: Date;
}
export const GkCountryCurrencyRelationSchema = SchemaFactory.createForClass(GkCountryCurrencyRelation);
skipSchoolTenant(GkCountryCurrencyRelationSchema);
GkCountryCurrencyRelationSchema.index(
  { countryEntityId: 1, currencyEntityId: 1, usageType: 1, validFrom: 1 },
  { unique: true },
);
GkCountryCurrencyRelationSchema.index({ currencyEntityId: 1, publicationStatus: 1, validUntil: 1 });
