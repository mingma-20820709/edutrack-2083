import { Type } from 'class-transformer';
import {
  IsDateString, IsInt, IsMongoId, IsObject, IsOptional, IsString,
  Max, MaxLength, Min, ValidateNested,
} from 'class-validator';

export class HandwritingCriteriaDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(5)
  letterFormation: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(5)
  spacing: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(5)
  alignment: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(5)
  sizeConsistency: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(5)
  neatness: number;
}

export class CreateHandwritingAssessmentDto {
  @IsMongoId()
  studentId: string;

  @IsMongoId()
  classId: string;

  @IsObject()
  @ValidateNested()
  @Type(() => HandwritingCriteriaDto)
  criteria: HandwritingCriteriaDto;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(5)
  overallLevel: number;

  @IsOptional()
  @IsDateString()
  assessedAt?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  remarks?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  improvementGoal?: string;
}
