import { IsDateString, IsEnum, IsMongoId, IsOptional, IsString, MaxLength } from 'class-validator';
import { EnrollmentType } from '../schemas/enrollment.schema.js';

export class CreateEnrollmentDto {
  @IsMongoId()
  studentId: string;

  @IsMongoId()
  classId: string;

  @IsMongoId()
  academicYearId: string;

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
}
