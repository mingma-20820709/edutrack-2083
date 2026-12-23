import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsIn,
  IsMongoId,
  IsNotEmpty,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import {
  QuestionAssessmentCriterion,
  QuestionAssessmentMode,
  QuestionDifficulty,
  QuestionType,
} from '../schemas/question.schema.js';

export class QuestionOptionDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  key: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  text: string;

  @IsOptional()
  @IsString()
  @MaxLength(4000)
  latex?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  imageUrl?: string;
}

export class QuestionMediaDto {
  @IsIn(['image', 'diagram'])
  type: 'image' | 'diagram';

  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  url: string;

  @IsOptional()
  @IsString()
  @MaxLength(250)
  altText?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  caption?: string;
}

export class CreateQuestionDto {
  @IsMongoId()
  subjectId: string;

  @IsMongoId()
  topicId: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(30)
  @IsMongoId({ each: true })
  classIds?: string[];

  @IsEnum(QuestionType)
  questionType: QuestionType;

  @IsString()
  @IsNotEmpty()
  @MaxLength(4000)
  questionText: string;

  @IsOptional()
  @IsString()
  @MaxLength(8000)
  questionLatex?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @ValidateNested({ each: true })
  @Type(() => QuestionOptionDto)
  options?: QuestionOptionDto[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @ValidateNested({ each: true })
  @Type(() => QuestionMediaDto)
  media?: QuestionMediaDto[];

  @IsOptional()
  @IsObject()
  answerKey?: Record<string, unknown>;

  @IsOptional()
  @IsString()
  @MaxLength(8000)
  explanation?: string;

  @IsOptional()
  @IsObject()
  markingRubric?: Record<string, unknown>;

  @IsOptional()
  @IsEnum(QuestionAssessmentMode)
  assessmentMode?: QuestionAssessmentMode;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(13)
  @IsEnum(QuestionAssessmentCriterion, { each: true })
  assessmentCriteria?: QuestionAssessmentCriterion[];

  @IsOptional()
  @IsEnum(QuestionDifficulty)
  difficulty?: QuestionDifficulty;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0.1)
  @Max(1000)
  marks?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(1000)
  negativeMarks?: number;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(30)
  @IsString({ each: true })
  @MaxLength(40, { each: true })
  tags?: string[];

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(600)
  estimatedMinutes?: number;

  @IsOptional()
  @IsBoolean()
  isRandomizable?: boolean;
}
