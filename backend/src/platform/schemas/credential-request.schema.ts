import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import type { HydratedDocument } from 'mongoose';
import { skipSchoolTenant } from '../../schools/school-tenant.plugin.js';

export type CredentialRequestDocument = HydratedDocument<CredentialRequest>;

export enum CredentialRequestType {
  PASSWORD_RESET = 'password_reset',
  EMAIL_CHANGE = 'email_change',
  USERNAME_CHANGE = 'username_change',
}

export enum CredentialRequestStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
}

@Schema({ timestamps: true, collection: 'credential_change_requests' })
export class CredentialRequest {
  @Prop({ type: Types.ObjectId, ref: 'School', required: true, index: true })
  schoolId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  requestedBy: Types.ObjectId;

  @Prop({ type: String, enum: CredentialRequestType, required: true })
  requestType: CredentialRequestType;

  @Prop({ type: String, trim: true, maxlength: 1000, required: true })
  reason: string;

  @Prop({ type: String, trim: true, maxlength: 254 })
  proposedValue?: string;

  @Prop({ type: String, enum: CredentialRequestStatus, default: CredentialRequestStatus.PENDING, index: true })
  status: CredentialRequestStatus;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  reviewedBy?: Types.ObjectId;

  @Prop({ type: Date })
  reviewedAt?: Date;

  @Prop({ type: String, trim: true, maxlength: 1000 })
  reviewNote?: string;

  createdAt?: Date;
  updatedAt?: Date;
}

export const CredentialRequestSchema = SchemaFactory.createForClass(CredentialRequest);
skipSchoolTenant(CredentialRequestSchema);
CredentialRequestSchema.index({ schoolId: 1, requestedBy: 1, status: 1 });
