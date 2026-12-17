import { Type } from 'class-transformer';
import {
  ArrayMaxSize, ArrayMinSize, IsArray, IsBoolean, IsDateString,
  IsInt, IsMongoId, IsNotEmpty, IsOptional, IsString, Max,
  MaxLength, Min,
} from 'class-validator';

export class CreateAssignmentDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(180)
  title: string;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  instructions?: string;

  @IsMongoId()
  classId: string;

  @IsMongoId()
  subjectId: string;

  @IsOptional()
  @IsMongoId()
  topicId?: string;

  @IsMongoId()
  periodId: string;

  @IsString()
  @IsNotEmpty()
  sessionType: string;

  @IsString()
  @IsNotEmpty()
  dayOfWeek: string;

  @IsMongoId()
  academicYearId: string;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  @IsMongoId({ each: true })
  questionIds: string[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(500)
  @IsMongoId({ each: true })
  studentIds?: string[];

  @IsOptional()
  @IsDateString()
  assignedAt?: string;

  @IsOptional()
  @IsBoolean()
  allowLateSubmission?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(10)
  maxAttempts?: number;
}
