import {
  IsArray, IsBoolean, IsDateString, IsEnum, IsInt, IsMongoId,
  IsOptional, IsString, Max, MaxLength, Min,
} from 'class-validator';
import {
  QUIZ_ANSWER_MODES,
  QUIZ_QUESTION_CATEGORY_MODES,
  QUIZ_QUESTION_FORMATS,
  QUIZ_ROTATION_TYPES,
  QUIZ_ROUND_FORMATS,
} from '../schemas/quiz.schema.js';
import {
  QUIZ_ROUND_STATUSES,
  QUIZ_TEAM_MECHANICS,
} from '../schemas/quiz-round.schema.js';

export class CreateQuizRoundDto {
  @IsString() @MaxLength(80) name: string;
  @IsOptional() @IsString() @MaxLength(80) templateCode?: string;
  @IsOptional() @IsArray() @IsString({ each: true }) templateRules?: string[];
  @IsOptional() @IsEnum(QUIZ_ROUND_FORMATS) format?: (typeof QUIZ_ROUND_FORMATS)[number];
  @IsOptional() @IsEnum(QUIZ_QUESTION_FORMATS) questionFormat?: (typeof QUIZ_QUESTION_FORMATS)[number];
  @IsOptional() @IsEnum(QUIZ_ANSWER_MODES) answerMode?: (typeof QUIZ_ANSWER_MODES)[number];
  @IsOptional() @IsEnum(QUIZ_QUESTION_CATEGORY_MODES) questionCategoryMode?: (typeof QUIZ_QUESTION_CATEGORY_MODES)[number];
  @IsOptional() @IsArray() @IsString({ each: true }) questionCategories?: string[];
  @IsOptional() @IsArray() @IsString({ each: true }) questionTopics?: string[];
  @IsOptional() @IsArray() @IsEnum(QUIZ_TEAM_MECHANICS, { each: true }) teamMechanics?: (typeof QUIZ_TEAM_MECHANICS)[number][];
  @IsOptional() @IsInt() @Min(1) @Max(3600) timeLimitSeconds?: number;
  @IsOptional() @IsInt() @Min(0) @Max(1000) correctPoints?: number;
  @IsOptional() @IsInt() @Min(0) @Max(1000) wrongPenalty?: number;
  @IsOptional() @IsInt() @Min(0) @Max(1000) timeBonusPoints?: number;
  @IsOptional() @IsBoolean() negativeMarkingEnabled?: boolean;
  @IsOptional() @IsBoolean() allowPass?: boolean;
  @IsOptional() @IsEnum(QUIZ_ROTATION_TYPES) rotationType?: (typeof QUIZ_ROTATION_TYPES)[number];
  @IsOptional() @IsInt() @Min(0) @Max(1000) passPoints?: number;
  @IsOptional() @IsInt() @Min(0) @Max(50) maxPassesPerQuestion?: number;
  @IsOptional() @IsBoolean() allowAudienceFallback?: boolean;
  @IsOptional() @IsInt() @Min(1) @Max(3600) audienceAnswerSeconds?: number;
  @IsOptional() @IsInt() @Min(0) @Max(1000) audiencePoints?: number;
  @IsOptional() @IsInt() @Min(0) @Max(1000) noPassPoints?: number;
  @IsOptional() @IsBoolean() allowSteal?: boolean;
  @IsOptional() @IsInt() @Min(1) @Max(20) maxAttempts?: number;
  @IsOptional() @IsInt() @Min(0) @Max(200) questionCount?: number;
  @IsOptional() @IsInt() @Min(0) @Max(10000) qualificationMarks?: number;
  @IsOptional() @IsDateString() scheduledAt?: string;
  @IsOptional() @IsMongoId() questionQuizId?: string;
  @IsOptional() @IsArray() @IsMongoId({ each: true }) questionIds?: string[];
}

export class UpdateQuizRoundDto {
  @IsOptional() @IsString() @MaxLength(80) name?: string;
  @IsOptional() @IsString() @MaxLength(80) templateCode?: string;
  @IsOptional() @IsArray() @IsString({ each: true }) templateRules?: string[];
  @IsOptional() @IsEnum(QUIZ_ROUND_STATUSES) status?: (typeof QUIZ_ROUND_STATUSES)[number];
  @IsOptional() @IsEnum(QUIZ_ROUND_FORMATS) format?: (typeof QUIZ_ROUND_FORMATS)[number];
  @IsOptional() @IsEnum(QUIZ_QUESTION_FORMATS) questionFormat?: (typeof QUIZ_QUESTION_FORMATS)[number];
  @IsOptional() @IsEnum(QUIZ_ANSWER_MODES) answerMode?: (typeof QUIZ_ANSWER_MODES)[number];
  @IsOptional() @IsEnum(QUIZ_QUESTION_CATEGORY_MODES) questionCategoryMode?: (typeof QUIZ_QUESTION_CATEGORY_MODES)[number];
  @IsOptional() @IsArray() @IsString({ each: true }) questionCategories?: string[];
  @IsOptional() @IsArray() @IsString({ each: true }) questionTopics?: string[];
  @IsOptional() @IsArray() @IsEnum(QUIZ_TEAM_MECHANICS, { each: true }) teamMechanics?: (typeof QUIZ_TEAM_MECHANICS)[number][];
  @IsOptional() @IsInt() @Min(1) @Max(3600) timeLimitSeconds?: number;
  @IsOptional() @IsInt() @Min(0) @Max(1000) correctPoints?: number;
  @IsOptional() @IsInt() @Min(0) @Max(1000) wrongPenalty?: number;
  @IsOptional() @IsInt() @Min(0) @Max(1000) timeBonusPoints?: number;
  @IsOptional() @IsBoolean() negativeMarkingEnabled?: boolean;
  @IsOptional() @IsBoolean() allowPass?: boolean;
  @IsOptional() @IsEnum(QUIZ_ROTATION_TYPES) rotationType?: (typeof QUIZ_ROTATION_TYPES)[number];
  @IsOptional() @IsInt() @Min(0) @Max(1000) passPoints?: number;
  @IsOptional() @IsInt() @Min(0) @Max(50) maxPassesPerQuestion?: number;
  @IsOptional() @IsBoolean() allowAudienceFallback?: boolean;
  @IsOptional() @IsInt() @Min(1) @Max(3600) audienceAnswerSeconds?: number;
  @IsOptional() @IsInt() @Min(0) @Max(1000) audiencePoints?: number;
  @IsOptional() @IsInt() @Min(0) @Max(1000) noPassPoints?: number;
  @IsOptional() @IsBoolean() allowSteal?: boolean;
  @IsOptional() @IsInt() @Min(1) @Max(20) maxAttempts?: number;
  @IsOptional() @IsInt() @Min(0) @Max(200) questionCount?: number;
  @IsOptional() @IsInt() @Min(0) @Max(10000) qualificationMarks?: number;
  @IsOptional() @IsDateString() scheduledAt?: string;
  @IsOptional() @IsMongoId() questionQuizId?: string | null;
  @IsOptional() @IsArray() @IsMongoId({ each: true }) questionIds?: string[];
}
