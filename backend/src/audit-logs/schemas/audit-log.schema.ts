import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type AuditLogDocument = HydratedDocument<AuditLog>;

@Schema({ timestamps: { createdAt: true, updatedAt: false }, versionKey: false })
export class AuditLog {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  actorId: Types.ObjectId;

  @Prop({ required: true, trim: true, lowercase: true })
  actorRole: string;

  @Prop({ required: true, trim: true, maxlength: 180 })
  action: string;

  @Prop({ required: true, trim: true, maxlength: 120 })
  entityType: string;

  @Prop({ type: Types.ObjectId, default: null, index: true })
  entityId?: Types.ObjectId | null;

  @Prop({ required: true, trim: true, maxlength: 500 })
  route: string;

  @Prop({ required: true, trim: true, uppercase: true, maxlength: 10 })
  method: string;
}

export const AuditLogSchema = SchemaFactory.createForClass(AuditLog);
AuditLogSchema.index({ actorId: 1, createdAt: -1 });
AuditLogSchema.index({ entityType: 1, entityId: 1, createdAt: -1 });
AuditLogSchema.index({ createdAt: -1 });
