import { Type } from 'class-transformer';
import {
  ArrayMaxSize, ArrayMinSize, IsArray, IsMongoId, IsNumber,
  IsOptional, IsString, Max, MaxLength, Min, ValidateNested,
} from 'class-validator';

export class EvaluateQuestionResultDto {
  @IsMongoId()
  questionId: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(-1000)
  @Max(1000)
  marksAwarded?: number;

  @IsOptional()
  @IsString()
  @MaxLength(3000)
  feedback?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(30)
  @IsString({ each: true })
  weaknessTags?: string[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(30)
  @IsString({ each: true })
  strengths?: string[];
}

export class EvaluateResponseDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => EvaluateQuestionResultDto)
  questionResults: EvaluateQuestionResultDto[];

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  overallFeedback?: string;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  nextSteps?: string;
}
