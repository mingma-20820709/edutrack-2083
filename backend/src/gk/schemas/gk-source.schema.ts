import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { skipSchoolTenant } from '../../schools/school-tenant.plugin.js';

export const GK_SOURCE_TYPES = [
  'GOVERNMENT_PUBLICATION', 'OFFICIAL_ORGANIZATION', 'CENSUS',
  'SCIENTIFIC_PAPER', 'RESEARCH_INSTITUTION', 'EDUCATIONAL_PUBLICATION',
  'HISTORICAL_ARCHIVE', 'REFERENCE_PUBLICATION', 'OTHER',
] as const;

@Schema({ _id: false })
export class GkSourceLocator {
  @Prop({ trim: true, maxlength: 120 })
  page?: string;

  @Prop({ trim: true, maxlength: 160 })
  table?: string;

  @Prop({ trim: true, maxlength: 240 })
  section?: string;

  @Prop({ trim: true, maxlength: 1000 })
  detail?: string;
}
export const GkSourceLocatorSchema = SchemaFactory.createForClass(GkSourceLocator);

@Schema({ timestamps: true, collection: 'gk_sources' })
export class GkSource {
  @Prop({ required: true, trim: true, uppercase: true, maxlength: 80, unique: true })
  sourceCode: string;

  @Prop({ required: true, trim: true, maxlength: 300 })
  title: string;

  @Prop({ required: true, trim: true, maxlength: 200 })
  publisher: string;

  @Prop({ type: String, required: true, enum: GK_SOURCE_TYPES })
  sourceType: (typeof GK_SOURCE_TYPES)[number];

  @Prop({ required: true, trim: true, maxlength: 1500 })
  url: string;

  @Prop({ type: Date })
  publicationDate?: Date;

  @Prop({ type: Date, required: true, default: Date.now })
  accessedAt: Date;

  @Prop({ trim: true, lowercase: true, maxlength: 20, default: 'en' })
  language: string;

  @Prop({ type: String, enum: ['PRIMARY', 'SECONDARY', 'TERTIARY'], default: 'SECONDARY' })
  reliabilityLevel: 'PRIMARY' | 'SECONDARY' | 'TERTIARY';

  @Prop({ type: GkSourceLocatorSchema })
  locator?: GkSourceLocator;

  @Prop({ trim: true, maxlength: 1000 })
  copyrightNotes?: string;

  @Prop({ type: String, enum: ['active', 'archived'], default: 'active' })
  status: 'active' | 'archived';

  @Prop({ type: Types.ObjectId, ref: 'User' })
  createdBy?: Types.ObjectId;
}

export const GkSourceSchema = SchemaFactory.createForClass(GkSource);
skipSchoolTenant(GkSourceSchema);
GkSourceSchema.index({ publisher: 1, sourceType: 1 });
GkSourceSchema.index({ url: 1 });
