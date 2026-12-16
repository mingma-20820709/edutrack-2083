import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import type { HydratedDocument } from 'mongoose';
import { skipSchoolTenant } from '../school-tenant.plugin.js';

export type SchoolDocument = HydratedDocument<School>;

@Schema({ timestamps: true, collection: 'schools' })
export class School {
  @Prop({ type: String, required: true, trim: true, maxlength: 120 })
  name: string;

  @Prop({ type: String, required: true, trim: true, uppercase: true, unique: true })
  code: string;

  @Prop({ type: String, trim: true, lowercase: true })
  contactEmail?: string;

  @Prop({ type: String, trim: true })
  contactPhone?: string;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  administratorId?: Types.ObjectId;

  @Prop({ type: Boolean, default: true })
  isActive: boolean;

  createdAt?: Date;
  updatedAt?: Date;
}

export const SchoolSchema = SchemaFactory.createForClass(School);
skipSchoolTenant(SchoolSchema);
