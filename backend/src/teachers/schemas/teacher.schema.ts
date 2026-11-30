
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import type { HydratedDocument } from 'mongoose';

export type TeacherDocument = HydratedDocument<Teacher>;

@Schema({ timestamps: true, collection: 'teachers' })
export class Teacher {
  @Prop({
    required: true,
    unique: true,
    trim: true,
    uppercase: true,
  })
  employeeId: string;

  @Prop({ required: true, trim: true })
  firstName: string;

  @Prop({ trim: true, default: '' })
  middleName: string;

  @Prop({ required: true, trim: true })
  lastName: string;

  @Prop({ trim: true })
  phone?: string;

  @Prop({ trim: true })
  address?: string;

  @Prop({
    type: Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true,
  })
  userId: Types.ObjectId;

  @Prop({ default: true })
  isActive: boolean;

  @Prop()
  joiningDate?: Date;

  @Prop({ trim: true })
  qualification?: string;
}

export const TeacherSchema = SchemaFactory.createForClass(Teacher);
