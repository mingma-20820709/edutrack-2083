import { Type } from 'class-transformer';
import { IsArray, IsBoolean, IsEnum, IsInt, IsMongoId, IsNotEmpty, IsNumber, IsOptional, IsString, Max, MaxLength, Min, ValidateNested } from 'class-validator';
import { GK_DIFFICULTIES, GK_LANGUAGES, GK_QUESTION_STATUSES, GK_QUESTION_TYPES, type GkDifficulty, type GkLanguage, type GkQuestionStatus, type GkQuestionType } from '../schemas/gk-question.schema.js';

export class GkOptionDto {
  @IsString() @IsNotEmpty() @MaxLength(500)
  text: string;

  @IsOptional() @IsString() @MaxLength(500)
  textNepali?: string;

  @IsOptional() @IsBoolean()
  isCorrect?: boolean;
}

export class CreateGkQuestionDto {
  @IsString() @IsNotEmpty() @MaxLength(1500)
  text: string;

  @IsOptional() @IsString() @MaxLength(1500)
  textNepali?: string;

  @IsEnum(GK_QUESTION_TYPES)
  type: GkQuestionType;

  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => GkOptionDto)
  options?: GkOptionDto[];

  @IsString() @IsNotEmpty() @MaxLength(1000)
  correctAnswer: string;

  @IsOptional() @IsString() @MaxLength(1000)
  correctAnswerNepali?: string;

  @IsOptional() @IsString() @MaxLength(1500)
  explanation?: string;

  @IsOptional() @IsString() @MaxLength(1500)
  explanationNepali?: string;

  @IsMongoId()
  categoryId: string;

  @IsOptional() @IsMongoId()
  subcategoryId?: string;

  @IsOptional() @IsEnum(GK_DIFFICULTIES)
  difficulty?: GkDifficulty;

  @IsOptional() @IsEnum(GK_LANGUAGES)
  language?: GkLanguage;

  @IsOptional() @IsNumber() @Min(0.25) @Max(100)
  marks?: number;

  @IsOptional() @IsNumber() @Min(0) @Max(50)
  negativeMarks?: number;

  @IsOptional() @IsInt() @Min(5) @Max(3600)
  timeLimitSeconds?: number;

  @IsOptional() @IsString() @MaxLength(500)
  mediaUrl?: string;

  @IsOptional() @IsEnum(['image', 'audio'])
  mediaType?: 'image' | 'audio';

  @IsOptional() @IsEnum(GK_QUESTION_STATUSES)
  status?: GkQuestionStatus;
}

export class UpdateGkQuestionDto {
  @IsOptional() @IsString() @IsNotEmpty() @MaxLength(1500) text?: string;
  @IsOptional() @IsString() @MaxLength(1500) textNepali?: string;
  @IsOptional() @IsEnum(GK_QUESTION_TYPES) type?: GkQuestionType;
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => GkOptionDto) options?: GkOptionDto[];
  @IsOptional() @IsString() @IsNotEmpty() @MaxLength(1000) correctAnswer?: string;
  @IsOptional() @IsString() @MaxLength(1000) correctAnswerNepali?: string;
  @IsOptional() @IsString() @MaxLength(1500) explanation?: string;
  @IsOptional() @IsString() @MaxLength(1500) explanationNepali?: string;
  @IsOptional() @IsMongoId() categoryId?: string;
  @IsOptional() @IsMongoId() subcategoryId?: string;
  @IsOptional() @IsEnum(GK_DIFFICULTIES) difficulty?: GkDifficulty;
  @IsOptional() @IsEnum(GK_LANGUAGES) language?: GkLanguage;
  @IsOptional() @IsNumber() @Min(0.25) @Max(100) marks?: number;
  @IsOptional() @IsNumber() @Min(0) @Max(50) negativeMarks?: number;
  @IsOptional() @IsInt() @Min(5) @Max(3600) timeLimitSeconds?: number;
  @IsOptional() @IsString() @MaxLength(500) mediaUrl?: string;
  @IsOptional() @IsEnum(['image', 'audio']) mediaType?: 'image' | 'audio';
  @IsOptional() @IsEnum(GK_QUESTION_STATUSES) status?: GkQuestionStatus;
}

export class QueryGkQuestionsDto {
  @IsOptional() @IsString() search?: string;
  @IsOptional() @IsMongoId() categoryId?: string;
  @IsOptional() @IsMongoId() subcategoryId?: string;
  @IsOptional() @IsEnum(GK_DIFFICULTIES) difficulty?: GkDifficulty;
  @IsOptional() @IsEnum(GK_LANGUAGES) language?: GkLanguage;
  @IsOptional() @IsEnum(GK_QUESTION_TYPES) type?: GkQuestionType;
  @IsOptional() @IsEnum(GK_QUESTION_STATUSES) status?: GkQuestionStatus;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page = 1;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit = 20;
}

export class ReviewGkQuestionDto {
  @IsEnum(['approved', 'rejected'])
  status: 'approved' | 'rejected';
}
