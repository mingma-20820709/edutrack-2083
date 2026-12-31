import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { skipSchoolTenant } from '../../schools/school-tenant.plugin.js';

export const GK_KNOWLEDGE_SCOPES = ['NEPAL', 'WORLD', 'IQ'] as const;
export const GK_KNOWLEDGE_STATUSES = ['draft', 'pending', 'approved', 'rejected'] as const;
export const GK_VERIFICATION_STATES = ['unverified', 'verified', 'needs_review'] as const;
export const GK_ATTRIBUTE_TYPES = ['TEXT', 'NUMBER', 'DATE', 'YEAR', 'DATE_RANGE', 'BOOLEAN', 'RECORD_REF', 'LOCATION'] as const;
export const GK_ATTRIBUTE_SEMANTIC_TYPES = ['PERSON', 'COUNTRY', 'PROVINCE', 'DISTRICT', 'CITY', 'PLACE', 'CONTINENT', 'OCEAN', 'SEA', 'RIVER', 'LAKE', 'MOUNTAIN', 'DESERT', 'ISLAND', 'PENINSULA', 'NATIONAL_PARK', 'SPECIES', 'ORGANISATION', 'INSTITUTION', 'EVENT', 'TREATY', 'AWARD', 'BOOK', 'LANGUAGE', 'INVENTION', 'DISCOVERY', 'SPORT', 'TOURNAMENT', 'NUMBER', 'CURRENCY', 'DURATION', 'DATE', 'YEAR', 'TEXT', 'BOOLEAN'] as const;

@Schema({ _id: false })
export class GkKnowledgeLabel {
  @Prop({ type: String, required: true, trim: true, maxlength: 300 })
  value: string;

  @Prop({ type: String, trim: true, maxlength: 300 })
  valueNepali?: string;
}
export const GkKnowledgeLabelSchema = SchemaFactory.createForClass(GkKnowledgeLabel);

@Schema({ _id: false })
export class GkKnowledgeAttribute {
  @Prop({ type: String, required: true, trim: true, uppercase: true, maxlength: 80 }) key: string;
  @Prop({ type: String, required: true, enum: GK_ATTRIBUTE_TYPES }) valueType: typeof GK_ATTRIBUTE_TYPES[number];
  @Prop({ type: String, enum: GK_ATTRIBUTE_SEMANTIC_TYPES }) semanticType?: typeof GK_ATTRIBUTE_SEMANTIC_TYPES[number];
  @Prop({ type: String }) textValue?: string;
  @Prop({ type: Number }) numberValue?: number;
  @Prop({ type: Date }) dateValue?: Date;
  @Prop({ type: Date }) dateRangeStart?: Date;
  @Prop({ type: Date }) dateRangeEnd?: Date;
  @Prop({ type: String, trim: true, maxlength: 300 }) locationName?: string;
  @Prop({ type: String, trim: true, maxlength: 300 }) locationAddress?: string;
  @Prop({ type: String, trim: true, maxlength: 120 }) locationCountry?: string;
  @Prop({ type: Number, min: -90, max: 90 }) latitude?: number;
  @Prop({ type: Number, min: -180, max: 180 }) longitude?: number;
  @Prop({ type: Boolean }) booleanValue?: boolean;
  @Prop({ type: Types.ObjectId, ref: 'GkKnowledgeRecord' }) recordValue?: Types.ObjectId;
  @Prop({ type: String, trim: true, maxlength: 300 }) displayValue?: string;
  @Prop({ type: String, trim: true, maxlength: 300 }) displayValueNepali?: string;
}
export const GkKnowledgeAttributeSchema = SchemaFactory.createForClass(GkKnowledgeAttribute);

@Schema({ _id: false })
export class GkKnowledgeRelationship {
  @Prop({ type: String, required: true, trim: true, uppercase: true, maxlength: 80 }) relationType: string;
  @Prop({ type: Types.ObjectId, ref: 'GkKnowledgeRecord', required: true }) targetRecordId: Types.ObjectId;
  @Prop({ type: Date }) validFrom?: Date;
  @Prop({ type: Date }) validUntil?: Date;
  @Prop({ type: String, trim: true, maxlength: 500 }) note?: string;
}
export const GkKnowledgeRelationshipSchema = SchemaFactory.createForClass(GkKnowledgeRelationship);

@Schema({ _id: false })
export class GkKnowledgeSource {
  @Prop({ type: String, required: true, trim: true, maxlength: 200 }) name: string;
  @Prop({ type: String, trim: true, maxlength: 1500 }) url?: string;
  @Prop({ type: Date }) publishedAt?: Date;
  @Prop({ type: String, trim: true, maxlength: 1000 }) locator?: string;
}
export const GkKnowledgeSourceSchema = SchemaFactory.createForClass(GkKnowledgeSource);

@Schema({ _id: false })
export class GkKnowledgeMeasurement {
  @Prop({ type: String, required: true, trim: true, uppercase: true, maxlength: 80 })
  metric: string;

  @Prop({ type: Number, required: true })
  value: number;

  @Prop({ type: String, required: true, trim: true, maxlength: 40 })
  unit: string;

  @Prop({ type: Number })
  normalizedValue?: number;

  @Prop({ type: String, trim: true, maxlength: 40 })
  normalizedUnit?: string;

  @Prop({ type: String, trim: true, maxlength: 500 })
  measurementMethod?: string;

  @Prop({ type: String, trim: true, maxlength: 1000 })
  measurementContext?: string;

  @Prop({ type: Date })
  measuredAt?: Date;

  // Retained for compatibility with earlier measurement imports.
  @Prop({ type: Date })
  referenceDate?: Date;
}
export const GkKnowledgeMeasurementSchema = SchemaFactory.createForClass(GkKnowledgeMeasurement);

@Schema({ _id: false })
export class GkKnowledgeGeographicScope {
  @Prop({ type: Types.ObjectId, ref: 'GkEntity' })
  continentEntityId?: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'GkEntity' })
  countryEntityId?: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'GkEntity' })
  administrativeAreaEntityId?: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'GkEntity' })
  locationEntityId?: Types.ObjectId;
}
export const GkKnowledgeGeographicScopeSchema = SchemaFactory.createForClass(GkKnowledgeGeographicScope);

@Schema({ timestamps: true, collection: 'gk_knowledge_records' })
export class GkKnowledgeRecord {
  @Prop({ type: String, enum: ['global'], default: 'global', required: true }) scope: 'global';
  @Prop({ type: String, required: true, enum: GK_KNOWLEDGE_SCOPES }) knowledgeScope: typeof GK_KNOWLEDGE_SCOPES[number];
  @Prop({ type: Types.ObjectId, ref: 'GkEntity', index: true }) subjectEntityId?: Types.ObjectId;
  @Prop({ type: String, trim: true, uppercase: true, maxlength: 100, index: true }) predicate?: string;
  @Prop({ type: Types.ObjectId, ref: 'GkEntity', index: true }) objectEntityId?: Types.ObjectId;
  @Prop({ type: GkKnowledgeMeasurementSchema }) measurement?: GkKnowledgeMeasurement;
  @Prop({ type: GkKnowledgeGeographicScopeSchema }) geographicScope?: GkKnowledgeGeographicScope;
  @Prop({ type: Types.ObjectId, ref: 'GkCategory', required: true }) categoryId: Types.ObjectId;
  @Prop({ type: Types.ObjectId, ref: 'GkCategory' }) subcategoryId?: Types.ObjectId;
  @Prop({ type: Types.ObjectId, ref: 'GkCategory' }) topicId?: Types.ObjectId;
  @Prop({ type: String, required: true, trim: true, uppercase: true, maxlength: 80 }) recordType: string;
  @Prop({ type: String, required: true, trim: true, maxlength: 300 }) title: string;
  @Prop({ type: String, trim: true, maxlength: 300 }) titleNepali?: string;
  @Prop({ type: String, trim: true, maxlength: 3000 }) description?: string;
  @Prop({ type: String, trim: true, maxlength: 3000 }) descriptionNepali?: string;
  @Prop({ type: [String], default: [] }) aliases: string[];
  @Prop({ type: [GkKnowledgeAttributeSchema], default: [] }) attributes: GkKnowledgeAttribute[];
  @Prop({ type: [GkKnowledgeRelationshipSchema], default: [] }) relationships: GkKnowledgeRelationship[];
  @Prop({ type: [GkKnowledgeSourceSchema], default: [] }) sources: GkKnowledgeSource[];
  @Prop({ type: String, enum: GK_VERIFICATION_STATES, default: 'unverified' }) verificationStatus: typeof GK_VERIFICATION_STATES[number];
  @Prop({ type: String, enum: GK_KNOWLEDGE_STATUSES, default: 'draft' }) status: typeof GK_KNOWLEDGE_STATUSES[number];
  @Prop({ type: Date }) validFrom?: Date;
  @Prop({ type: Date }) validUntil?: Date;
  @Prop({ type: Date }) verifiedAt?: Date;
  @Prop({ type: Types.ObjectId, ref: 'User' }) createdBy?: Types.ObjectId;
  @Prop({ type: Types.ObjectId, ref: 'User' }) reviewedBy?: Types.ObjectId;
  @Prop({ type: Date }) reviewedAt?: Date;
  @Prop({ type: [String], default: [] }) tags: string[];
  @Prop({ type: String, trim: true, maxlength: 80 }) seedSource?: string;
}
export const GkKnowledgeRecordSchema = SchemaFactory.createForClass(GkKnowledgeRecord);
skipSchoolTenant(GkKnowledgeRecordSchema);
GkKnowledgeRecordSchema.index({ knowledgeScope: 1, categoryId: 1, subcategoryId: 1, topicId: 1, status: 1 });
GkKnowledgeRecordSchema.index({ recordType: 1, title: 1 });
GkKnowledgeRecordSchema.index({ subjectEntityId: 1, predicate: 1, status: 1, verificationStatus: 1 });
GkKnowledgeRecordSchema.index({ objectEntityId: 1, predicate: 1, status: 1, verificationStatus: 1 });
GkKnowledgeRecordSchema.index({ subjectEntityId: 1, predicate: 1, status: 1, verificationStatus: 1 });
GkKnowledgeRecordSchema.index({ objectEntityId: 1, predicate: 1, status: 1, verificationStatus: 1 });
GkKnowledgeRecordSchema.index({ status: 1, verificationStatus: 1, updatedAt: -1 });
GkKnowledgeRecordSchema.index({ title: 'text', titleNepali: 'text', description: 'text', aliases: 'text' });
