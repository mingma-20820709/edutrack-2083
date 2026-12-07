import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import type { HydratedDocument } from 'mongoose';

export type BookDocument = HydratedDocument<Book>;

export enum BookDesignation {
  COMPULSORY = 'compulsory',
  SUPPLEMENTARY = 'supplementary',
}

@Schema({ timestamps: true, collection: 'academic_books' })
export class Book {
  @Prop({ type: Types.ObjectId, ref: 'Subject', required: true })
  subjectId: Types.ObjectId;

  @Prop({ type: [Types.ObjectId], ref: 'SchoolClass', required: true })
  classIds: Types.ObjectId[];

  @Prop({ required: true, trim: true, maxlength: 150 })
  title: string;

  @Prop({ trim: true, maxlength: 150 })
  author?: string;

  @Prop({ trim: true, maxlength: 120 })
  publisher?: string;

  @Prop({ trim: true, maxlength: 80 })
  edition?: string;

  @Prop({ min: 1000, max: 9999 })
  publicationYear?: number;

  @Prop({ trim: true, maxlength: 30 })
  isbn?: string;

  @Prop({
    type: String,
    enum: BookDesignation,
    default: BookDesignation.COMPULSORY,
    required: true,
  })
  designation: BookDesignation;

  @Prop({ default: true })
  isActive: boolean;
}

export const BookSchema = SchemaFactory.createForClass(Book);
BookSchema.index({ subjectId: 1, title: 1 });
