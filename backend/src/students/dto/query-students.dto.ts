
import { Transform, Type } from 'class-transformer';

import {
  IsEnum,
  IsIn,
  IsInt,
  IsMongoId,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

import {
  StudentGender,
  StudentStatus,
} from '../schemas/student.schema.js';

export class QueryStudentsDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit: number = 10;

  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MaxLength(100)
  search?: string;

  @IsOptional()
  @IsEnum(StudentStatus)
  status?: StudentStatus;

  @IsOptional()
  @IsEnum(StudentGender)
  gender?: StudentGender;

  @IsOptional()
  @IsMongoId()
  currentClassId?: string;

  @IsOptional()
  @IsMongoId()
  houseId?: string;

  @IsOptional()
  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
  @IsString()
  @MaxLength(50)
  className?: string;

  @IsOptional()
  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
  @IsString()
  @MaxLength(20)
  section?: string;

  @IsOptional()
  @IsIn([
    'admissionNumber',
    'rollNumber',
    'firstName',
    'lastName',
    'admissionDate',
    'status',
    'createdAt',
  ])
  sortBy:
    | 'admissionNumber'
    | 'rollNumber'
    | 'firstName'
    | 'lastName'
    | 'admissionDate'
    | 'status'
    | 'createdAt' = 'createdAt';

  @IsOptional()
  @IsIn(['asc', 'desc'])
  sortOrder: 'asc' | 'desc' = 'desc';
}
