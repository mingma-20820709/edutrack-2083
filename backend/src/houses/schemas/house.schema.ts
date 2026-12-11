import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';

export const HOUSE_COLORS = ['red', 'blue', 'green', 'yellow'] as const;
export type HouseColor = (typeof HOUSE_COLORS)[number];

@Schema({ timestamps: true, collection: 'houses' })
export class House {
  @Prop({ type: String, required: true, enum: HOUSE_COLORS, lowercase: true, trim: true })
  color: HouseColor;

  @Prop({ required: true, trim: true })
  name: string;

  @Prop({ trim: true, uppercase: true, maxlength: 20 })
  code?: string;

  @Prop({ trim: true, maxlength: 400 })
  description?: string;

  @Prop({ trim: true, maxlength: 40 })
  academicYear?: string;

  @Prop({ type: Number, min: 0, default: 0 })
  minMembers: number;

  @Prop({ type: Number, min: 1, default: 100 })
  maxMembers: number;

  @Prop({ type: Types.ObjectId, ref: 'Student' })
  captainId?: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Student' })
  viceCaptainId?: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  coordinatorId?: Types.ObjectId;

  @Prop({ default: true })
  isActive: boolean;
}

export const HouseSchema = SchemaFactory.createForClass(House);
HouseSchema.index({ color: 1 }, { unique: true });
