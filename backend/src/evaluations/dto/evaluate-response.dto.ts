import { Type } from 'class-transformer';
import { AssessmentObservationValue, QuestionAssessmentCriterion } from '../../questions/schemas/question.schema.js';
import {
  ArrayMaxSize, ArrayMinSize, IsArray, IsEnum, IsMongoId, IsNumber,
  IsOptional, IsString, Max, MaxLength, Min, ValidateNested,
} from 'class-validator';

export class EvaluateCriterionResultDto {
  @IsEnum(QuestionAssessmentCriterion)
  criterion: QuestionAssessmentCriterion;

  @IsEnum(AssessmentObservationValue)
  value: AssessmentObservationValue;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  remark?: string;
}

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
  @ArrayMaxSize(13)
  @ValidateNested({ each: true })
  @Type(() => EvaluateCriterionResultDto)
  criterionResults?: EvaluateCriterionResultDto[];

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
