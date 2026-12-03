import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';

export type FeeStatus = 'due' | 'partial' | 'paid';
export type FeeCategory = 'monthly_fee' | 'admission_fee' | 'pencil' | 'belt' | 'dress' | 'book' | 'transport' | 'other';

@Schema({ timestamps: true, collection: 'fees' })
export class Fee {
  @Prop({ type: Types.ObjectId, ref: 'Student', required: true })
  studentId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'AcademicYear', required: true })
  academicYearId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'SchoolClass' })
  classId?: Types.ObjectId;

  @Prop({ type: String, enum: ['monthly_fee', 'admission_fee', 'pencil', 'belt', 'dress', 'book', 'transport', 'other'], required: true })
  category: FeeCategory;

  @Prop({ type: String, trim: true })
  month?: string;

  @Prop({ type: Number, required: true, min: 0 })
  amount: number;

  @Prop({ type: Number, default: 0, min: 0 })
  paidAmount: number;

  @Prop({ type: Date })
  dueDate?: Date;

  @Prop({ type: String, enum: ['due', 'partial', 'paid'], default: 'due' })
  status: FeeStatus;

  @Prop({ type: String, trim: true })
  description?: string;
}

export const FeeSchema = SchemaFactory.createForClass(Fee);
FeeSchema.index({ studentId: 1, academicYearId: 1, month: 1 });
FeeSchema.index(
  { studentId: 1, academicYearId: 1, month: 1, category: 1 },
  {
    unique: true,
    partialFilterExpression: {
      category: 'monthly_fee',
      month: { $type: 'string' },
    },
  },
);
