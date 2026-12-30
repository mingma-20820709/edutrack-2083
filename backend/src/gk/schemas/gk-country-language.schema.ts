import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { skipSchoolTenant } from '../../schools/school-tenant.plugin.js';

@Schema({ timestamps: true, collection: 'gk_country_language_relations' })
export class GkCountryLanguageRelation {
  @Prop({ type: Types.ObjectId, ref: 'GkEntity', required: true, index: true })
  countryEntityId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'GkEntity', required: true, index: true })
  languageEntityId: Types.ObjectId;

  @Prop({ type: String, required: true, enum: ['OFFICIAL', 'NATIONAL', 'WORKING', 'RECOGNIZED', 'MINORITY', 'SIGN_LANGUAGE'] })
  recognitionStatus: 'OFFICIAL' | 'NATIONAL' | 'WORKING' | 'RECOGNIZED' | 'MINORITY' | 'SIGN_LANGUAGE';

  @Prop({ type: String, enum: ['NATIONAL', 'PROVINCE', 'STATE', 'REGIONAL', 'LOCAL'], default: 'NATIONAL' })
  scopeLevel: 'NATIONAL' | 'PROVINCE' | 'STATE' | 'REGIONAL' | 'LOCAL';

  @Prop({ type: Types.ObjectId, ref: 'GkEntity' })
  administrativeAreaEntityId?: Types.ObjectId;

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
export const GkCountryLanguageRelationSchema = SchemaFactory.createForClass(GkCountryLanguageRelation);
skipSchoolTenant(GkCountryLanguageRelationSchema);
GkCountryLanguageRelationSchema.index(
  { countryEntityId: 1, languageEntityId: 1, recognitionStatus: 1, scopeLevel: 1, administrativeAreaEntityId: 1, validFrom: 1 },
  { unique: true },
);
GkCountryLanguageRelationSchema.index({ languageEntityId: 1, publicationStatus: 1, validUntil: 1 });
