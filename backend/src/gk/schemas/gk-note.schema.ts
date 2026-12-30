import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { skipSchoolTenant } from '../../schools/school-tenant.plugin.js';

@Schema({ _id: false })
export class GkNoteSection {
  @Prop({ required: true, trim: true, maxlength: 180 })
  heading: string;

  @Prop({ trim: true, maxlength: 180 })
  headingNepali?: string;

  @Prop({ required: true, trim: true, maxlength: 30000 })
  body: string;

  @Prop({ trim: true, maxlength: 30000 })
  bodyNepali?: string;

  @Prop({ type: Number, min: 0, default: 0 })
  order: number;
}
export const GkNoteSectionSchema = SchemaFactory.createForClass(GkNoteSection);

@Schema({ timestamps: true, collection: 'gk_notes', optimisticConcurrency: true })
export class GkNote {
  @Prop({ required: true, trim: true, maxlength: 180, index: true })
  title: string;

  @Prop({ trim: true, maxlength: 180 })
  titleNepali?: string;

  @Prop({ required: true, trim: true, lowercase: true, maxlength: 200, unique: true })
  slug: string;

  @Prop({ required: true, trim: true, maxlength: 30000 })
  summary: string;

  @Prop({ trim: true, maxlength: 30000 })
  summaryNepali?: string;

  @Prop({ type: [GkNoteSectionSchema], default: [] })
  sections: GkNoteSection[];

  @Prop({ type: [Types.ObjectId], ref: 'GkCategory', default: [], index: true })
  categoryIds: Types.ObjectId[];

  @Prop({ type: [Types.ObjectId], ref: 'GkEntity', default: [], index: true })
  entityIds: Types.ObjectId[];

  @Prop({ type: [Types.ObjectId], ref: 'GkKnowledgeRecord', default: [], index: true })
  knowledgeRecordIds: Types.ObjectId[];

  @Prop({ type: [Types.ObjectId], ref: 'GkSource', default: [] })
  sourceIds: Types.ObjectId[];

  @Prop({ type: [Types.ObjectId], ref: 'GkGeographicProfile', default: [] })
  geographicProfileIds: Types.ObjectId[];

  @Prop({ type: [Types.ObjectId], ref: 'GkCommunityProfile', default: [] })
  communityProfileIds: Types.ObjectId[];

  @Prop({ type: [Types.ObjectId], ref: 'GkComparisonSnapshot', default: [] })
  comparisonSnapshotIds: Types.ObjectId[];

  @Prop({ type: [Types.ObjectId], ref: 'GkQuestion', default: [] })
  questionIds: Types.ObjectId[];

  @Prop({ type: String, enum: ['NEPAL', 'WORLD', 'IQ'], required: true, index: true })
  knowledgeScope: 'NEPAL' | 'WORLD' | 'IQ';

  @Prop({ type: String, enum: ['draft', 'pending', 'published', 'rejected', 'archived'], default: 'draft', index: true })
  publicationStatus: 'draft' | 'pending' | 'published' | 'rejected' | 'archived';

  @Prop({ type: String, enum: ['needs_review', 'verified'], default: 'needs_review', index: true })
  verificationStatus: 'needs_review' | 'verified';

  @Prop({ type: Number, min: 1, default: 1 })
  contentVersion: number;

  @Prop({ type: [String], default: [] })
  reviewWarnings: string[];

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  createdBy: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  reviewedBy?: Types.ObjectId;

  @Prop({ type: Date })
  reviewedAt?: Date;
}
export const GkNoteSchema = SchemaFactory.createForClass(GkNote);
skipSchoolTenant(GkNoteSchema);
GkNoteSchema.index({ knowledgeScope: 1, publicationStatus: 1, updatedAt: -1 });
GkNoteSchema.index({ entityIds: 1, publicationStatus: 1 });
GkNoteSchema.index({ knowledgeRecordIds: 1, publicationStatus: 1 });
GkNoteSchema.index({ categoryIds: 1, publicationStatus: 1 });
