import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { skipSchoolTenant } from '../../schools/school-tenant.plugin.js';

@Schema({ _id: false })
export class GkCountryEmergencyNumbers {
  @Prop({ trim: true, maxlength: 40 }) general?: string;
  @Prop({ trim: true, maxlength: 40 }) police?: string;
  @Prop({ trim: true, maxlength: 40 }) fire?: string;
  @Prop({ trim: true, maxlength: 40 }) ambulance?: string;
}
export const GkCountryEmergencyNumbersSchema = SchemaFactory.createForClass(GkCountryEmergencyNumbers);

@Schema({ timestamps: true, collection: 'gk_country_profiles' })
export class GkCountryProfile {
  @Prop({ type: Types.ObjectId, ref: 'GkEntity', required: true, unique: true, index: true })
  countryEntityId: Types.ObjectId;

  @Prop({ trim: true, uppercase: true, minlength: 2, maxlength: 2, sparse: true, unique: true })
  iso3166Alpha2?: string;

  @Prop({ trim: true, uppercase: true, minlength: 3, maxlength: 3, sparse: true, unique: true })
  iso3166Alpha3?: string;

  // Keep numeric ISO codes as strings so leading zeroes are preserved.
  @Prop({ trim: true, match: /^\d{3}$/ })
  iso3166NumericCode?: string;

  @Prop({ type: [String], default: [] }) callingCodes: string[];
  @Prop({ type: [String], default: [] }) internetDomains: string[];
  @Prop({ type: [String], default: [] }) timeZones: string[];

  @Prop({ type: String, enum: ['LEFT', 'RIGHT', 'UNKNOWN'], default: 'UNKNOWN' })
  drivingSide: 'LEFT' | 'RIGHT' | 'UNKNOWN';

  @Prop({ type: String, enum: ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'] })
  weekStartsOn?: string;

  @Prop({ trim: true, maxlength: 80 }) dateFormat?: string;
  @Prop({ trim: true, maxlength: 300 }) postalCodeFormat?: string;
  @Prop({ type: GkCountryEmergencyNumbersSchema }) emergencyNumbers?: GkCountryEmergencyNumbers;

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
export const GkCountryProfileSchema = SchemaFactory.createForClass(GkCountryProfile);
skipSchoolTenant(GkCountryProfileSchema);
GkCountryProfileSchema.index({ iso3166Alpha2: 1 }, { unique: true, sparse: true });
GkCountryProfileSchema.index({ iso3166Alpha3: 1 }, { unique: true, sparse: true });
