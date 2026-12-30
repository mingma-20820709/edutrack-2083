import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { skipSchoolTenant } from '../../schools/school-tenant.plugin.js';

@Schema({ timestamps: true, collection: 'gk_organization_memberships' })
export class GkOrganizationMembership {
  @Prop({ type: Types.ObjectId, ref: 'GkEntity', required: true, index: true })
  organizationEntityId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'GkEntity', required: true, index: true })
  memberEntityId: Types.ObjectId;

  @Prop({ type: String, required: true, enum: ['MEMBER', 'ASSOCIATE_MEMBER', 'OBSERVER', 'SUSPENDED', 'WITHDRAWN'] })
  membershipStatus: 'MEMBER' | 'ASSOCIATE_MEMBER' | 'OBSERVER' | 'SUSPENDED' | 'WITHDRAWN';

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
export const GkOrganizationMembershipSchema = SchemaFactory.createForClass(GkOrganizationMembership);
skipSchoolTenant(GkOrganizationMembershipSchema);
GkOrganizationMembershipSchema.index(
  { organizationEntityId: 1, memberEntityId: 1, membershipStatus: 1, validFrom: 1 },
  { unique: true },
);
GkOrganizationMembershipSchema.index({ memberEntityId: 1, publicationStatus: 1, validUntil: 1 });
