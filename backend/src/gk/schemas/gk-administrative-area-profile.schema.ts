import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { skipSchoolTenant } from '../../schools/school-tenant.plugin.js';

export const GK_ADMINISTRATIVE_AREA_LEVELS = [
  'CONTINENTAL_REGION', 'PROVINCE', 'STATE', 'REGION', 'DISTRICT', 'COUNTY',
  'METROPOLITAN_CITY', 'SUB_METROPOLITAN_CITY', 'MUNICIPALITY',
  'RURAL_MUNICIPALITY', 'WARD', 'OTHER',
] as const;

@Schema({ timestamps: true, collection: 'gk_administrative_area_profiles' })
export class GkAdministrativeAreaProfile {
  @Prop({ type: Types.ObjectId, ref: 'GkEntity', required: true, unique: true })
  administrativeAreaEntityId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'GkEntity', required: true, index: true })
  countryEntityId: Types.ObjectId;

  @Prop({ type: String, required: true, enum: GK_ADMINISTRATIVE_AREA_LEVELS, index: true })
  administrativeLevel: (typeof GK_ADMINISTRATIVE_AREA_LEVELS)[number];

  @Prop({ type: Types.ObjectId, ref: 'GkEntity' })
  parentAreaEntityId?: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'GkEntity' })
  administrativeCenterEntityId?: Types.ObjectId;

  @Prop({ trim: true, maxlength: 100 })
  officialCode?: string;

  @Prop({ trim: true, maxlength: 100 })
  shortCode?: string;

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
export const GkAdministrativeAreaProfileSchema = SchemaFactory.createForClass(GkAdministrativeAreaProfile);
skipSchoolTenant(GkAdministrativeAreaProfileSchema);
GkAdministrativeAreaProfileSchema.index(
  { countryEntityId: 1, administrativeLevel: 1, officialCode: 1 },
  { unique: true, partialFilterExpression: { officialCode: { $type: 'string' } } },
);
GkAdministrativeAreaProfileSchema.index({ countryEntityId: 1, parentAreaEntityId: 1, administrativeLevel: 1 });
