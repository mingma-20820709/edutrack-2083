import { IsDateString, IsEnum, IsMongoId, IsNumber, IsOptional, IsString, Matches, MaxLength, Min, ValidateIf } from 'class-validator';
import type { FeeCategory } from '../schemas/fee.schema.js';

const feeCategories: FeeCategory[] = [
  'monthly_fee',
  'admission_fee',
  'pencil',
  'belt',
  'dress',
  'book',
  'transport',
  'other',
];

export class CreateFeeChargeDto {
  @IsMongoId()
  studentId: string;

  @IsMongoId()
  academicYearId: string;

  @IsOptional()
  @IsMongoId()
  classId?: string;

  @IsEnum(feeCategories)
  category: FeeCategory;

  @ValidateIf((dto: CreateFeeChargeDto) => dto.category === 'monthly_fee')
  @IsString()
  @Matches(/^\d{4}-(0[1-9]|1[0-2])$/)
  month?: string;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  amount: number;

  @IsOptional()
  @IsDateString()
  dueDate?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  description?: string;
}
