
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import type { HydratedDocument } from 'mongoose';

export type SubjectDocument = HydratedDocument<Subject>;

export enum SubjectType {
  COMPULSORY = 'compulsory',
  OPTIONAL = 'optional',
}

@Schema({ timestamps: true, collection: 'subjects' })
export class Subject {
  @Prop({
    required: true,
    trim: true,
    unique: true,
    uppercase: true,
  })
  code: string;

  @Prop({ required: true, trim: true })
  name: string;

  @Prop({ trim: true })
  description?: string;

  @Prop({
    type: String,
    enum: SubjectType,
    default: SubjectType.COMPULSORY,
    required: true,
  })
  subjectType: SubjectType;

  @Prop({
    type: [Types.ObjectId],
    ref: 'SchoolClass',
    default: [],
  })
  classIds: Types.ObjectId[];

  @Prop({ default: true })
  isActive: boolean;
}

export const SubjectSchema = SchemaFactory.createForClass(Subject);
