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
  SELECTION_METHODS,
  TIE_BREAKER_RULES,
  type SelectionMethod,
  type TieBreakerRule,
} from '../schemas/competition-group.schema.js';

export class UpdateHouseSettingsDto {
  @IsOptional() @IsString() @MaxLength(80) name?: string;
  @IsOptional() @IsString() @MaxLength(20) code?: string;
  @IsOptional() @IsString() @MaxLength(400) description?: string;
  @IsOptional() @IsString() @MaxLength(40) academicYear?: string;
  @IsOptional() @IsInt() @Min(0) minMembers?: number;
  @IsOptional() @IsInt() @Min(1) @Max(500) maxMembers?: number;
  @IsOptional() @IsMongoId() captainId?: string | null;
  @IsOptional() @IsMongoId() viceCaptainId?: string | null;
  @IsOptional() @IsBoolean() isActive?: boolean;
}

export class CreateHouseRecommendationDto {
  @IsMongoId() studentId: string;
  @IsMongoId() houseId: string;
  @IsOptional() @IsMongoId() classId?: string;
  @IsOptional() @IsString() @MaxLength(40) academicYear?: string;
  @IsOptional() @IsString() @MaxLength(80) competitionCategory?: string;
  @IsOptional() @IsString() @MaxLength(300) note?: string;
}

export class ReviewHouseRecommendationDto {
  @IsEnum(['reviewed', 'approved', 'rejected']) status: 'reviewed' | 'approved' | 'rejected';
  @IsOptional() @IsString() @MaxLength(300) rejectionReason?: string;
}

export class CreateCompetitionGroupDto {
  @IsString() @IsNotEmpty() @MaxLength(100) name: string;
  @IsOptional() @IsString() @MaxLength(20) code?: string;
  @IsOptional() @IsString() @MaxLength(500) description?: string;
  @IsOptional() @IsString() @MaxLength(30) color?: string;
  @IsOptional() @IsMongoId() eventId?: string;
  @IsOptional() @IsMongoId() academicYearId?: string;
  @IsOptional() @IsString() @MaxLength(80) competitionCategory?: string;
  @IsOptional() @IsInt() @Min(1) minMembers?: number;
  @IsOptional() @IsInt() @Min(1) @Max(100) maxMembers?: number;
  @IsOptional() @IsEnum(SELECTION_METHODS) selectionMethod?: SelectionMethod;
  @IsOptional() @IsEnum(TIE_BREAKER_RULES) tieBreakerRule?: TieBreakerRule;
  @IsOptional() @IsNumber() @Min(0) minQualifyingMarks?: number;
  @IsOptional() @IsBoolean() autoSelect?: boolean;
  @IsOptional() @IsMongoId() selectionQuizId?: string;
}

export class UpdateCompetitionGroupDto {
  @IsOptional() @IsString() @IsNotEmpty() @MaxLength(100) name?: string;
  @IsOptional() @IsString() @MaxLength(20) code?: string;
  @IsOptional() @IsString() @MaxLength(500) description?: string;
  @IsOptional() @IsString() @MaxLength(30) color?: string;
  @IsOptional() @IsMongoId() eventId?: string;
  @IsOptional() @IsString() @MaxLength(80) competitionCategory?: string;
  @IsOptional() @IsInt() @Min(1) minMembers?: number;
  @IsOptional() @IsInt() @Min(1) @Max(100) maxMembers?: number;
  @IsOptional() @IsMongoId() captainId?: string | null;
  @IsOptional() @IsMongoId() viceCaptainId?: string | null;
  @IsOptional() @IsEnum(SELECTION_METHODS) selectionMethod?: SelectionMethod;
  @IsOptional() @IsEnum(TIE_BREAKER_RULES) tieBreakerRule?: TieBreakerRule;
  @IsOptional() @IsNumber() @Min(0) minQualifyingMarks?: number;
  @IsOptional() @IsBoolean() autoSelect?: boolean;
  @IsOptional() @IsMongoId() selectionQuizId?: string;
  @IsOptional() @IsBoolean() isActive?: boolean;
}

export class GroupApplyDto {
  @IsOptional() @IsMongoId() studentId?: string;
}

export class ApplicantScoreEntryDto {
  @IsMongoId() studentId: string;
  @IsNumber() @Min(0) score: number;
  @IsOptional() @IsNumber() @Min(0) @Max(100) accuracy?: number;
  @IsOptional() @IsNumber() @Min(0) timeTakenSeconds?: number;
}

export class ScoreGroupApplicantsDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ApplicantScoreEntryDto)
  entries: ApplicantScoreEntryDto[];

  @IsOptional()
  @IsBoolean()
  runAutoSelect?: boolean;
}

export class DecideGroupApplicantDto {
  @IsEnum(['applied', 'selected', 'waitlisted', 'rejected'])
  status: 'applied' | 'selected' | 'waitlisted' | 'rejected';

  @IsOptional() @IsBoolean() isCaptain?: boolean;
  @IsOptional() @IsBoolean() isViceCaptain?: boolean;
}
