import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import type { HydratedDocument } from 'mongoose';
import { PasswordRecoveryChannel } from '../dto/request-password-reset.dto.js';
import { skipSchoolTenant } from '../../schools/school-tenant.plugin.js';

export type PasswordResetTokenDocument = HydratedDocument<PasswordResetToken>;

@Schema({ timestamps: true, collection: 'password_reset_tokens' })
export class PasswordResetToken {
  @Prop({ type: Types.ObjectId, ref: 'School', required: true })
  schoolId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  userId: Types.ObjectId;

  @Prop({ type: String, required: true, unique: true })
  tokenHash: string;

  @Prop({
    type: String,
    enum: PasswordRecoveryChannel,
    required: true,
  })
  channel: PasswordRecoveryChannel;

  @Prop({ type: Date, required: true, expires: 0 })
  expiresAt: Date;

  @Prop({ type: Date })
  usedAt?: Date;
}

export const PasswordResetTokenSchema =
  SchemaFactory.createForClass(PasswordResetToken);
skipSchoolTenant(PasswordResetTokenSchema);
PasswordResetTokenSchema.index({ schoolId: 1, userId: 1, channel: 1 });
