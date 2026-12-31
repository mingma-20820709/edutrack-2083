import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsBoolean, IsDate, IsEnum, IsMongoId, IsNotEmpty, IsNumber, IsOptional, IsString, MaxLength } from 'class-validator';
import { GK_ENTITY_TYPES } from '../schemas/gk-entity.schema.js';
import { GK_COMPARISON_DIRECTIONS, GK_COMPARISON_DIFFICULTIES, GK_COMPARISON_FAMILIES, GK_COMPARISON_SCOPES } from '../schemas/gk-comparison.schema.js';

export class CreateGkComparisonDefinitionDto {
  @IsString() @IsNotEmpty() @MaxLength(100) comparisonCode: string;
  @IsString() @IsNotEmpty() @MaxLength(200) name: string;
  @IsOptional() @IsString() @MaxLength(200) nameNepali?: string;
  @IsEnum(GK_COMPARISON_FAMILIES) comparisonFamily: typeof GK_COMPARISON_FAMILIES[number];
  @IsString() @IsNotEmpty() @MaxLength(80) metric: string;
  @IsEnum(GK_COMPARISON_DIRECTIONS) direction: typeof GK_COMPARISON_DIRECTIONS[number];
  @IsArray() @ArrayMaxSize(20) @IsEnum(GK_ENTITY_TYPES, { each: true }) applicableEntityTypes: Array<typeof GK_ENTITY_TYPES[number]>;
  @IsOptional() @IsArray() @ArrayMaxSize(3) @IsEnum(['NEPAL', 'WORLD', 'IQ'], { each: true }) knowledgeScopes?: Array<'NEPAL' | 'WORLD' | 'IQ'>;
  @IsOptional() @IsArray() @ArrayMaxSize(6) @IsEnum(GK_COMPARISON_SCOPES, { each: true }) allowedScopes?: Array<typeof GK_COMPARISON_SCOPES[number]>;
  @IsOptional() @Type(() => Number) @IsNumber() minimumComparableEntities?: number;
  @IsOptional() @IsBoolean() requireSameUnit?: boolean;
  @IsOptional() @IsBoolean() requireSameMeasurementContext?: boolean;
  @IsOptional() @IsEnum(GK_COMPARISON_DIFFICULTIES) defaultDifficulty?: typeof GK_COMPARISON_DIFFICULTIES[number];
}

export class CalculateGkComparisonDto {
  @IsMongoId() comparisonDefinitionId: string;
  @IsEnum(GK_COMPARISON_SCOPES) scope: typeof GK_COMPARISON_SCOPES[number];
  @IsOptional() @IsMongoId() scopeEntityId?: string;
  @IsOptional() @Type(() => Date) @IsDate() referenceDate?: Date;
}

export class QueryGkComparisonSnapshotsDto {
  @IsOptional() @IsString() @MaxLength(100) comparisonCode?: string;
  @IsOptional() @IsEnum(GK_COMPARISON_SCOPES) scope?: typeof GK_COMPARISON_SCOPES[number];
  @IsOptional() @IsEnum(GK_ENTITY_TYPES) entityType?: typeof GK_ENTITY_TYPES[number];
  @IsOptional() @IsEnum(['draft', 'pending', 'published', 'rejected']) publicationStatus?: 'draft' | 'pending' | 'published' | 'rejected';
  @IsOptional() @IsEnum(['unverified', 'verified', 'needs_review']) verificationStatus?: 'unverified' | 'verified' | 'needs_review';
  @IsOptional() @Type(() => Number) @IsNumber() page = 1;
  @IsOptional() @Type(() => Number) @IsNumber() limit = 20;
}

export class ReviewGkComparisonSnapshotDto {
  @IsEnum(['approved', 'rejected']) status: 'approved' | 'rejected';
}
