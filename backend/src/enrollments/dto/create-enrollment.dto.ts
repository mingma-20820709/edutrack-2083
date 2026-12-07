import { IsArray, IsDateString, IsEnum, IsMongoId, IsNumber, IsOptional, IsString, Matches, MaxLength, Min, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { EnrollmentType } from '../schemas/enrollment.schema.js';

export class EnrollmentExtraFeeDto {
  @IsEnum(['pencil', 'belt', 'dress', 'book', 'transport', 'other'])
  category: 'pencil' | 'belt' | 'dress' | 'book' | 'transport' | 'other';

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  amount: number;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  description?: string;
}

export class CreateEnrollmentDto {
  @IsMongoId()
  studentId: string;

  @IsMongoId()
  classId: string;

  @IsMongoId()
  academicYearId: string;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 0 })
  @Min(1)
  rollNumber?: number;

  @IsOptional()
  @IsMongoId()
  previousClassId?: string;

  @IsOptional()
  @IsEnum(EnrollmentType)
  enrollmentType?: EnrollmentType;

  @IsOptional()
  @IsDateString()
  enrollmentDate?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  remarks?: string;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  admissionFeeAmount?: number;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  monthlyFeeAmount?: number;

  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-(0[1-9]|1[0-2])$/)
  monthlyFeeMonth?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => EnrollmentExtraFeeDto)
  extraFees?: EnrollmentExtraFeeDto[];

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  initialPaymentAmount?: number;

  @IsOptional()
  @IsEnum(['cash', 'bank', 'esewa', 'khalti'])
  paymentMethod?: 'cash' | 'bank' | 'esewa' | 'khalti';

  @IsOptional()
  @IsString()
  @MaxLength(100)
  receiptNumber?: string;
}
