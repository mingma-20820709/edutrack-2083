import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import type { HydratedDocument } from 'mongoose';

export type BasicSkillRecordDocument = HydratedDocument<BasicSkillRecord>;

export enum BasicSkillLevel {
  NOT_DEMONSTRATED = 1,
  NEEDS_SIGNIFICANT_SUPPORT = 2,
  DEVELOPING = 3,
  MOSTLY_INDEPENDENT = 4,
  INDEPENDENT = 5,
}

@Schema({ timestamps: true, collection: 'basicskillrecords' })
export class BasicSkillRecord {
  @Prop({ type: Types.ObjectId, ref: 'Student', required: true, index: true })
  studentId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'SchoolClass', required: true, index: true })
  classId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Subject', required: true, index: true })
  subjectId: Types.ObjectId;

  @Prop({ required: true, trim: true, lowercase: true, maxlength: 80 })
  skillKey: string;

  @Prop({ required: true, trim: true, maxlength: 160 })
  skillName: string;

  @Prop({ type: Number, enum: BasicSkillLevel, required: true, min: 1, max: 5 })
  level: BasicSkillLevel;

  @Prop({ type: Date, required: true, index: true })
  observedAt: Date;

  @Prop({ trim: true, maxlength: 2000 })
  evidence?: string;

  @Prop({ trim: true, maxlength: 2000 })
  nextStep?: string;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  assessedBy: Types.ObjectId;
}

export const BasicSkillRecordSchema = SchemaFactory.createForClass(BasicSkillRecord);
BasicSkillRecordSchema.index({ studentId: 1, subjectId: 1, skillKey: 1, observedAt: -1 });
BasicSkillRecordSchema.index({ classId: 1, subjectId: 1, observedAt: -1 });
