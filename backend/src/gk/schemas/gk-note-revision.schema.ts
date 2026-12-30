import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Schema as MongooseSchema, Types } from 'mongoose';
import { skipSchoolTenant } from '../../schools/school-tenant.plugin.js';

@Schema({ timestamps: true, collection: 'gk_note_revisions' })
export class GkNoteRevision {
  @Prop({ type: Types.ObjectId, ref: 'GkNote', required: true, immutable: true, index: true })
  noteId: Types.ObjectId;

  @Prop({ type: Number, required: true, min: 1, immutable: true })
  contentVersion: number;

  @Prop({ type: String, enum: ['created', 'updated'], required: true, immutable: true })
  action: 'created' | 'updated';

  @Prop({ type: Types.ObjectId, ref: 'User', required: true, immutable: true })
  editedBy: Types.ObjectId;

  @Prop({ type: MongooseSchema.Types.Mixed, required: true, immutable: true })
  snapshot: Record<string, unknown>;
}

export const GkNoteRevisionSchema = SchemaFactory.createForClass(GkNoteRevision);
skipSchoolTenant(GkNoteRevisionSchema);
GkNoteRevisionSchema.index({ noteId: 1, contentVersion: 1 }, { unique: true });
GkNoteRevisionSchema.index({ noteId: 1, createdAt: -1 });
