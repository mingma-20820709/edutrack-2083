import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { skipSchoolTenant } from '../../schools/school-tenant.plugin.js';

@Schema({ timestamps: true, collection: 'gk_categories' })
export class GkCategory {
  // Global categories omit schoolId. Optional only for legacy records.
  @Prop({ type: Types.ObjectId, ref: 'School', required: false })
  schoolId?: Types.ObjectId;

  @Prop({ type: String, enum: ['global'], default: 'global', required: true })
  scope: 'global';

  @Prop({ type: String, enum: ['NEPAL', 'WORLD', 'IQ'], required: false, index: true })
  knowledgeScope?: 'NEPAL' | 'WORLD' | 'IQ';

  @Prop({ required: true, trim: true, maxlength: 100 })
  name: string;

  @Prop({ trim: true, maxlength: 100 })
  nameNepali?: string;

  @Prop({ required: true, trim: true, lowercase: true, maxlength: 120 })
  slug: string;

  @Prop({ type: Types.ObjectId, ref: 'GkCategory', default: null })
  parentId?: Types.ObjectId | null;

  @Prop({ default: false })
  isSystem: boolean;

  @Prop({ default: true })
  isActive: boolean;

  @Prop({ default: 0, min: 0 })
  sortOrder: number;
}

export const GkCategorySchema = SchemaFactory.createForClass(GkCategory);
skipSchoolTenant(GkCategorySchema);
GkCategorySchema.index({ scope: 1, slug: 1 });
GkCategorySchema.index({ scope: 1, knowledgeScope: 1, parentId: 1, isActive: 1, sortOrder: 1 });
