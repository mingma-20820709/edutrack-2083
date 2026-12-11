import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';

export type RecommendationStatus = 'pending' | 'reviewed' | 'approved' | 'rejected';

@Schema({ timestamps: true, collection: 'house_recommendations' })
export class HouseRecommendation {
  @Prop({ required: true, type: Types.ObjectId, ref: 'Student' })
  studentId: Types.ObjectId;

  @Prop({ required: true, type: Types.ObjectId, ref: 'House' })
  houseId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'SchoolClass' })
  classId?: Types.ObjectId;

  @Prop({ required: true, type: Types.ObjectId, ref: 'User' })
  recommendedBy: Types.ObjectId;

  @Prop({ trim: true, maxlength: 40 })
  academicYear?: string;

  @Prop({ trim: true, maxlength: 80 })
  competitionCategory?: string;

  @Prop({ trim: true, maxlength: 300 })
  note?: string;

  @Prop({ type: String, enum: ['pending', 'reviewed', 'approved', 'rejected'], default: 'pending' })
  status: RecommendationStatus;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  reviewedBy?: Types.ObjectId;

  @Prop()
  reviewedAt?: Date;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  approvedBy?: Types.ObjectId;

  @Prop()
  approvedAt?: Date;

  @Prop({ trim: true, maxlength: 300 })
  rejectionReason?: string;
}

export const HouseRecommendationSchema = SchemaFactory.createForClass(HouseRecommendation);
HouseRecommendationSchema.index({ studentId: 1, houseId: 1, status: 1 });
