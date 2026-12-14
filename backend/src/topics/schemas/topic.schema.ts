import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import type { HydratedDocument } from 'mongoose';

export type TopicDocument = HydratedDocument<Topic>;

export enum TopicNodeType {
  CHAPTER = 'chapter',
  UNIT = 'unit',
  TOPIC = 'topic',
}

@Schema({ timestamps: true, collection: 'topics' })
export class Topic {
  @Prop({
    type: Types.ObjectId,
    ref: 'Subject',
    required: true,
    index: true,
  })
  subjectId: Types.ObjectId;

  @Prop({
    type: Types.ObjectId,
    ref: 'Topic',
    default: null,
  })
  parentTopicId?: Types.ObjectId | null;

  @Prop({
    type: String,
    enum: TopicNodeType,
    default: TopicNodeType.TOPIC,
    required: true,
  })
  nodeType: TopicNodeType;

  @Prop({ required: true, trim: true, maxlength: 160 })
  title: string;

  @Prop({ trim: true, maxlength: 2000 })
  description?: string;

  @Prop({ default: 1, min: 0 })
  order: number;

  @Prop({ default: true })
  isActive: boolean;

  @Prop({ trim: true, maxlength: 30 })
  chapterNumber?: string;

  @Prop({ type: [String], default: [] })
  learningObjectives: string[];

  @Prop({ min: 1 })
  estimatedPeriods?: number;
}

export const TopicSchema = SchemaFactory.createForClass(Topic);

TopicSchema.index({ subjectId: 1, parentTopicId: 1, order: 1 });
TopicSchema.index({ subjectId: 1, nodeType: 1, isActive: 1 });
TopicSchema.index({ title: 'text', description: 'text' });
