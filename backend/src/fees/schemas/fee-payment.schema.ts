import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';

@Schema({ timestamps: true, collection: 'fee_payments' })
export class FeePayment {
  @Prop({ type: Types.ObjectId, ref: 'Fee', required: true })
  feeId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Student', required: true })
  studentId: Types.ObjectId;

  @Prop({ type: Number, required: true, min: 0 })
  amount: number;

  @Prop({ type: Date, default: Date.now })
  paidAt: Date;

  @Prop({ type: String, trim: true })
  paymentMethod?: string;

  @Prop({ type: String, trim: true })
  receiptNumber?: string;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  receivedBy: Types.ObjectId;

  @Prop({ type: String, trim: true })
  remarks?: string;
}

export const FeePaymentSchema = SchemaFactory.createForClass(FeePayment);
FeePaymentSchema.index(
  { receiptNumber: 1 },
  {
    unique: true,
    partialFilterExpression: { receiptNumber: { $type: 'string' } },
  },
);
