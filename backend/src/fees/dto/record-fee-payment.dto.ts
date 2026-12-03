import { IsNumber, IsOptional, IsString, MaxLength, Min } from 'class-validator';

export class RecordFeePaymentDto {
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  amount: number;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  paymentMethod?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  receiptNumber?: string;

  @IsOptional()
  @IsString()
  @MaxLength(250)
  remarks?: string;
}
