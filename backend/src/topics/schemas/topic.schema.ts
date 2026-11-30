
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import type { HydratedDocument } from 'mongoose';

export type TopicDocument = HydratedDocument<Topic>;

@Schema({ timestamps: true, collection: 'topics' })
export class Topic {
  @Prop({
    type: Types.ObjectId,
    ref: 'Subject',
    required: true,
  })
  subjectId: Types.ObjectId;

  @Prop({ required: true, trim: true })
  title: string;

  @Prop({ trim: true })
  description?: string;

  @Prop({ default: 1 })
  order: number;

  @Prop({ default: true })
  isActive: boolean;

  @Prop({ trim: true })
  chapterNumber?: string;
}

export const TopicSchema = SchemaFactory.createForClass(Topic);

TopicSchema.index({ subjectId: 1, order: 1 });
