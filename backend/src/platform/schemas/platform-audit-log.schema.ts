import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { skipSchoolTenant } from '../../schools/school-tenant.plugin.js';

@Schema({ timestamps: true, collection: 'platform_audit_logs' })
export class PlatformAuditLog {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  actorId: Types.ObjectId;

  @Prop({ type: String, required: true, trim: true, maxlength: 100 })
  action: string;

  @Prop({ type: Types.ObjectId, ref: 'School' })
  targetSchoolId?: Types.ObjectId;

  @Prop({ type: String, trim: true, maxlength: 1000 })
  summary?: string;

  @Prop({ type: Object })
  metadata?: Record<string, unknown>;
}

export const PlatformAuditLogSchema = SchemaFactory.createForClass(PlatformAuditLog);
skipSchoolTenant(PlatformAuditLogSchema);
PlatformAuditLogSchema.index({ targetSchoolId: 1, createdAt: -1 });
PlatformAuditLogSchema.index({ actorId: 1, createdAt: -1 });
