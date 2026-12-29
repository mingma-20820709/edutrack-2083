import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsBoolean, IsDate, IsEnum, IsInt, IsMongoId, IsNotEmpty, IsOptional, IsString, IsUrl, Min, Max, MaxLength, ValidateNested } from 'class-validator';
import { GK_DIFFICULTIES, GK_LANGUAGES, GK_MEDIA_TYPES, GK_PRESENTATION_TYPES, GK_QUESTION_STATUSES, GK_QUESTION_TYPES, type GkDifficulty, type GkLanguage, type GkQuestionStatus, type GkQuestionType } from '../schemas/gk-question.schema.js';

const VERIFICATION_STATES = ['unverified', 'verified', 'needs_review'] as const;

export class GkOptionDto {
  @IsString() @IsNotEmpty() @MaxLength(500) text: string;
  @IsOptional() @IsString() @MaxLength(500) textNepali?: string;
  @IsOptional() @IsMongoId() knowledgeRecordId?: string;
  @IsOptional() @IsBoolean() isCorrect?: boolean;
}

export class CreateGkQuestionDto {
  @IsString() @IsNotEmpty() @MaxLength(1500) text: string;
  @IsOptional() @IsString() @MaxLength(1500) textNepali?: string;
  @IsEnum(GK_QUESTION_TYPES) type: GkQuestionType;
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => GkOptionDto) options?: GkOptionDto[];
  @IsOptional() @IsArray() @IsMongoId({ each: true }) knowledgeRecordIds?: string[];
  @IsString() @IsNotEmpty() @MaxLength(1000) correctAnswer: string;
  @IsOptional() @IsString() @MaxLength(1000) correctAnswerNepali?: string;
  @IsOptional() @IsString() @MaxLength(1500) explanation?: string;
  @IsOptional() @IsString() @MaxLength(1500) explanationNepali?: string;
  @IsMongoId() categoryId: string;
  @IsOptional() @IsMongoId() subcategoryId?: string;
  /** Canonical leaf node reference, matching knowledge-record topicId. */
  @IsOptional() @IsMongoId() topicId?: string;
  /** @deprecated Use topicId. Retained for existing clients and records. */
  @IsOptional() @IsMongoId() subtopicId?: string;
  @IsOptional() @IsEnum(GK_DIFFICULTIES) difficulty?: GkDifficulty;
  @IsOptional() @IsEnum(GK_LANGUAGES) language?: GkLanguage;
  @IsOptional() @IsEnum(['TEXT', 'IMAGE']) questionFormat?: 'TEXT' | 'IMAGE';
  @IsOptional() @IsEnum(GK_PRESENTATION_TYPES) presentationType?: typeof GK_PRESENTATION_TYPES[number];
  @IsOptional() @IsString() @IsUrl({ protocols: ['http', 'https'], require_protocol: true }) @MaxLength(500) mediaUrl?: string;
  @IsOptional() @IsEnum(GK_MEDIA_TYPES) mediaType?: typeof GK_MEDIA_TYPES[number];
  @IsOptional() @IsEnum(GK_QUESTION_STATUSES) status?: GkQuestionStatus;
  @IsOptional() @IsString() @MaxLength(160) sourceName?: string;
  @IsOptional() @IsString() @IsUrl({ protocols: ['http', 'https'], require_protocol: true }) @MaxLength(1000) sourceUrl?: string;
  @IsOptional() @Type(() => Date) @IsDate() sourcePublishedAt?: Date;
  @IsOptional() @IsEnum(VERIFICATION_STATES) verificationStatus?: typeof VERIFICATION_STATES[number];
  @IsOptional() @Type(() => Date) @IsDate() verifiedAt?: Date;
  @IsOptional() @Type(() => Date) @IsDate() validFrom?: Date;
  @IsOptional() @Type(() => Date) @IsDate() validUntil?: Date;
  @IsOptional() @IsArray() @IsString({ each: true }) tags?: string[];
  @IsOptional() @IsString() @MaxLength(80) seedSource?: string;
  @IsOptional() @IsArray() @IsString({ each: true }) compatibleRoundFormats?: string[];
}

export class UpdateGkQuestionDto {
  @IsOptional() @IsString() @IsNotEmpty() @MaxLength(1500) text?: string;
  @IsOptional() @IsString() @MaxLength(1500) textNepali?: string;
  @IsOptional() @IsEnum(GK_QUESTION_TYPES) type?: GkQuestionType;
  @IsOptional() @IsEnum(['TEXT', 'IMAGE']) questionFormat?: 'TEXT' | 'IMAGE';
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => GkOptionDto) options?: GkOptionDto[];
  @IsOptional() @IsArray() @IsMongoId({ each: true }) knowledgeRecordIds?: string[];
  @IsOptional() @IsString() @IsNotEmpty() @MaxLength(1000) correctAnswer?: string;
  @IsOptional() @IsString() @MaxLength(1000) correctAnswerNepali?: string;
  @IsOptional() @IsString() @MaxLength(1500) explanation?: string;
  @IsOptional() @IsString() @MaxLength(1500) explanationNepali?: string;
  @IsOptional() @IsMongoId() categoryId?: string;
  @IsOptional() @IsMongoId() subcategoryId?: string;
  @IsOptional() @IsMongoId() topicId?: string;
  /** @deprecated Use topicId. Retained for existing clients and records. */
  @IsOptional() @IsMongoId() subtopicId?: string;
  @IsOptional() @IsEnum(GK_DIFFICULTIES) difficulty?: GkDifficulty;
  @IsOptional() @IsEnum(GK_LANGUAGES) language?: GkLanguage;
  @IsOptional() @IsEnum(GK_PRESENTATION_TYPES) presentationType?: typeof GK_PRESENTATION_TYPES[number];
  @IsOptional() @IsString() @IsUrl({ protocols: ['http', 'https'], require_protocol: true }) @MaxLength(500) mediaUrl?: string;
  @IsOptional() @IsEnum(GK_MEDIA_TYPES) mediaType?: typeof GK_MEDIA_TYPES[number];
  @IsOptional() @IsEnum(GK_QUESTION_STATUSES) status?: GkQuestionStatus;
  @IsOptional() @IsString() @MaxLength(160) sourceName?: string;
  @IsOptional() @IsString() @MaxLength(1000) sourceUrl?: string;
  @IsOptional() @Type(() => Date) sourcePublishedAt?: Date;
  @IsOptional() @IsEnum(VERIFICATION_STATES) verificationStatus?: typeof VERIFICATION_STATES[number];
  @IsOptional() @Type(() => Date) verifiedAt?: Date;
  @IsOptional() @Type(() => Date) validFrom?: Date;
  @IsOptional() @Type(() => Date) validUntil?: Date;
  @IsOptional() @IsArray() @IsString({ each: true }) tags?: string[];
  @IsOptional() @IsString() @MaxLength(80) seedSource?: string;
  @IsOptional() @IsArray() @IsString({ each: true }) compatibleRoundFormats?: string[];
}

export class QueryGkQuestionsDto {
  @IsOptional() @IsEnum(['NEPAL', 'WORLD', 'IQ']) knowledgeScope?: 'NEPAL' | 'WORLD' | 'IQ';
  @IsOptional() @IsString() search?: string;
  @IsOptional() @IsMongoId() categoryId?: string;
  @IsOptional() @IsMongoId() subcategoryId?: string;
  @IsOptional() @IsMongoId() topicId?: string;
  /** @deprecated Use topicId. Retained for existing clients and records. */
  @IsOptional() @IsMongoId() subtopicId?: string;
  @IsOptional() @IsEnum(GK_DIFFICULTIES) difficulty?: GkDifficulty;
  @IsOptional() @IsEnum(GK_LANGUAGES) language?: GkLanguage;
  @IsOptional() @IsEnum(GK_QUESTION_TYPES) type?: GkQuestionType;
  @IsOptional() @IsEnum(['TEXT', 'IMAGE']) questionFormat?: 'TEXT' | 'IMAGE';
  @IsOptional() @IsEnum(GK_QUESTION_STATUSES) status?: GkQuestionStatus;
  @IsOptional() @IsEnum(VERIFICATION_STATES) verificationStatus?: typeof VERIFICATION_STATES[number];
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page = 1;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit = 20;
}

export class ImportGkQuestionsDto {
  @IsEnum(['preview', 'apply']) mode: 'preview' | 'apply';
  @IsArray() @ValidateNested({ each: true }) @Type(() => CreateGkQuestionDto)
  @ArrayMaxSize(100)
  items: CreateGkQuestionDto[];
}

export class ReviewGkQuestionDto {
  @IsEnum(['approved', 'rejected']) status: 'approved' | 'rejected';
}
