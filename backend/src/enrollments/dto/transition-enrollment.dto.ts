import { IsDateString, IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { EnrollmentStatus } from '../schemas/enrollment.schema.js';

export class TransitionEnrollmentDto {
  @IsEnum(EnrollmentStatus)
  status: EnrollmentStatus;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  remarks?: string;

  @IsOptional()
  @IsDateString()
  completionDate?: string;
}
