import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsMongoId,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import {
  QUESTION_APPROVAL_STATUSES,
  QUESTION_CATEGORIES,
  QUESTION_DIFFICULTIES,
  QUESTION_LANGUAGES,
  QUESTION_TYPES,
  QUESTION_VISIBILITIES,
  type QuestionApprovalStatus,
  type QuestionCategory,
  type QuestionDifficulty,
  type QuestionLanguage,
  type QuestionType,
  type QuestionVisibility,
} from '../schemas/question.schema.js';

export class QuestionOptionDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  text: string;

  @IsOptional()
  @IsBoolean()
  isCorrect?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  textNepali?: string;
}

export class CreateQuestionDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  text: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  textNepali?: string;

  @IsEnum(QUESTION_TYPES)
  type: QuestionType;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => QuestionOptionDto)
  options?: QuestionOptionDto[];

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  correctAnswer?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  correctAnswerNepali?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  explanation?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  explanationNepali?: string;

  @IsOptional()
  @IsEnum(QUESTION_CATEGORIES)
  category?: QuestionCategory;

  @IsString()
  @IsNotEmpty()
  subject: string;

  @IsString()
  @IsNotEmpty()
  classLevel: string;

  @IsOptional()
  @IsString()
  topic?: string;

  @IsEnum(QUESTION_DIFFICULTIES)
  difficulty: QuestionDifficulty;

  @IsOptional()
  @IsEnum(QUESTION_LANGUAGES)
  language?: QuestionLanguage;

  @IsOptional()
  @IsNumber()
  @Min(0.25)
  @Max(100)
  marks?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(50)
  negativeMarks?: number;

  @IsOptional()
  @IsInt()
  @Min(5)
  @Max(3600)
  timeLimitSeconds?: number;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  mediaUrl?: string;

  @IsOptional()
  @IsEnum(['image', 'audio', 'video', 'document', 'animation'])
  mediaType?: 'image' | 'audio' | 'video' | 'document' | 'animation';

  @IsOptional()
  @IsEnum(['text', 'image', 'audio', 'video', 'symbol', 'diagram', 'map', 'document', 'animation', 'equation'])
  presentationType?: 'text' | 'image' | 'audio' | 'video' | 'symbol' | 'diagram' | 'map' | 'document' | 'animation' | 'equation';

  @IsOptional()
  @IsEnum(QUESTION_VISIBILITIES)
  visibility?: QuestionVisibility;

  @IsOptional()
  @IsMongoId()
  eventId?: string;

  @IsOptional()
  @IsEnum(QUESTION_APPROVAL_STATUSES)
  approvalStatus?: QuestionApprovalStatus;
}
