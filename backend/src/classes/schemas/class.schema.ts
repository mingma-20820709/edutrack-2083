
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import type { HydratedDocument } from 'mongoose';

export type SchoolClassDocument = HydratedDocument<SchoolClass>;

@Schema({ timestamps: true, collection: 'schoolclasses' })
export class SchoolClass {
  @Prop({ required: true, trim: true })
  className: string;

  @Prop({ required: true, trim: true, uppercase: true })
  section: string;

  @Prop({ required: true, trim: true })
  academicYear: string;

  @Prop({ default: true })
  isActive: boolean;

  @Prop({ trim: true })
  roomNumber?: string;

  @Prop({ trim: true })
  description?: string;
}

export const SchoolClassSchema =
  SchemaFactory.createForClass(SchoolClass);

SchoolClassSchema.index(
  { className: 1, section: 1, academicYear: 1 },
  { unique: true },
);
