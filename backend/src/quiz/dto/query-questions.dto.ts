import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsMongoId,
  IsOptional,
  IsString,
  Max,
  Min,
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

export class QueryQuestionsDto {
  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsString()
  subject?: string;

  @IsOptional()
  @IsString()
  classLevel?: string;

  @IsOptional()
  @IsString()
  topic?: string;

  @IsOptional()
  @IsIn(QUESTION_CATEGORIES)
  category?: QuestionCategory;

  @IsOptional()
  @IsIn(QUESTION_TYPES)
  type?: QuestionType;

  @IsOptional()
  @IsIn(QUESTION_DIFFICULTIES)
  difficulty?: QuestionDifficulty;

  @IsOptional()
  @IsIn(QUESTION_LANGUAGES)
  language?: QuestionLanguage;

  @IsOptional()
  @IsIn(QUESTION_VISIBILITIES)
  visibility?: QuestionVisibility;

  @IsOptional()
  @IsIn(QUESTION_APPROVAL_STATUSES)
  approvalStatus?: QuestionApprovalStatus;

  @IsOptional()
  @IsMongoId()
  eventId?: string;

  @IsOptional()
  @Transform(({ value }) => (value === 'true' ? true : value === 'false' ? false : undefined))
  @IsBoolean()
  isApproved?: boolean;

  @IsOptional()
  @IsIn(['subject', 'classLevel', 'difficulty', 'createdAt'])
  sortBy?: 'subject' | 'classLevel' | 'difficulty' | 'createdAt';

  @IsOptional()
  @IsIn(['asc', 'desc'])
  sortOrder?: 'asc' | 'desc';

  @IsOptional()
  @Transform(({ value }) => parseInt(String(value), 10))
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Transform(({ value }) => parseInt(String(value), 10))
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
}
