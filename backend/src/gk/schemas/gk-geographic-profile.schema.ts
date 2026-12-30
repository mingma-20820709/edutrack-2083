import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { skipSchoolTenant } from '../../schools/school-tenant.plugin.js';

export const GK_GEOGRAPHIC_FEATURE_TYPES = [
  'RIVER', 'LAKE', 'MOUNTAIN', 'DESERT', 'ISLAND', 'OCEAN', 'SEA',
  'WATERFALL', 'GLACIER', 'NATIONAL_PARK', 'TEMPLE', 'HERITAGE_SITE',
] as const;

@Schema({ _id: false })
export class GkGeographicMeasurement {
  @Prop({ required: true, trim: true, uppercase: true, maxlength: 80 })
  metric: string;

  @Prop({ required: true, min: 0 })
  value: number;

  @Prop({ required: true, trim: true, maxlength: 40 })
  unit: string;

  @Prop({ min: 0 })
  normalizedValue?: number;

  @Prop({ trim: true, maxlength: 40 })
  normalizedUnit?: string;

  @Prop({ trim: true, maxlength: 240 })
  measurementContext?: string;

  @Prop({ type: Date })
  measuredAt?: Date;
}
export const GkGeographicMeasurementSchema = SchemaFactory.createForClass(GkGeographicMeasurement);

@Schema({ _id: false })
export class GkGeographicPoint {
  @Prop({ required: true, trim: true, maxlength: 120 })
  label: string;

  @Prop({ required: true, min: -90, max: 90 })
  latitude: number;

  @Prop({ required: true, min: -180, max: 180 })
  longitude: number;
}
export const GkGeographicPointSchema = SchemaFactory.createForClass(GkGeographicPoint);

@Schema({ timestamps: true, collection: 'gk_geographic_profiles' })
export class GkGeographicProfile {
  @Prop({ type: Types.ObjectId, ref: 'GkEntity', required: true, unique: true })
  featureEntityId: Types.ObjectId;

  @Prop({ type: String, required: true, enum: GK_GEOGRAPHIC_FEATURE_TYPES, index: true })
  featureType: (typeof GK_GEOGRAPHIC_FEATURE_TYPES)[number];

  @Prop({ type: [{ type: Types.ObjectId, ref: 'GkEntity' }], default: [], index: true })
  countryEntityIds: Types.ObjectId[];

  @Prop({ type: [{ type: Types.ObjectId, ref: 'GkEntity' }], default: [] })
  administrativeAreaEntityIds: Types.ObjectId[];

  @Prop({ type: [GkGeographicMeasurementSchema], default: [] })
  measurements: GkGeographicMeasurement[];

  @Prop({ type: [GkGeographicPointSchema], default: [] })
  locationPoints: GkGeographicPoint[];

  @Prop({ trim: true, maxlength: 120 })
  flowDirection?: string;

  @Prop({ type: Types.ObjectId, ref: 'GkEntity' })
  sourceWaterEntityId?: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'GkEntity' })
  mouthWaterEntityId?: Types.ObjectId;

  @Prop({ trim: true, maxlength: 240 })
  elevationReference?: string;

  @Prop({ type: Date })
  establishedDate?: Date;

  @Prop({ type: Date })
  dissolvedDate?: Date;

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
export const GkGeographicProfileSchema = SchemaFactory.createForClass(GkGeographicProfile);
skipSchoolTenant(GkGeographicProfileSchema);
GkGeographicProfileSchema.index({ featureType: 1, countryEntityIds: 1, publicationStatus: 1 });
GkGeographicProfileSchema.index({ 'measurements.metric': 1, 'measurements.normalizedUnit': 1 });
