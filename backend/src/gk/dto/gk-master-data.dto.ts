import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsDate, IsEnum, IsMongoId, IsNotEmpty, IsNumber, IsOptional, IsString, IsUrl, MaxLength, ValidateNested } from 'class-validator';
import { GK_ENTITY_SCOPES, GK_ENTITY_TYPES } from '../schemas/gk-entity.schema.js';
import { GK_ENTITY_RELATION_TYPES } from '../schemas/gk-entity-relationship.schema.js';
import { GK_SOURCE_TYPES } from '../schemas/gk-source.schema.js';

export class CreateGkEntityNamesDto {
  @IsString() @IsNotEmpty() @MaxLength(300) primary: string;
  @IsOptional() @IsString() @MaxLength(300) english?: string;
  @IsOptional() @IsString() @MaxLength(300) nepali?: string;
  @IsOptional() @IsArray() @ArrayMaxSize(50) @IsString({ each: true }) aliases?: string[];
}

export class CreateGkEntityDto {
  @IsString() @IsNotEmpty() @MaxLength(80) entityCode: string;
  @IsString() @IsNotEmpty() @MaxLength(180) slug: string;
  @IsEnum(GK_ENTITY_TYPES) entityType: typeof GK_ENTITY_TYPES[number];
  @IsEnum(GK_ENTITY_SCOPES) knowledgeScope: typeof GK_ENTITY_SCOPES[number];
  @ValidateNested() @Type(() => CreateGkEntityNamesDto) names: CreateGkEntityNamesDto;
  @IsOptional() @IsString() @MaxLength(3000) description?: string;
  @IsOptional() @IsString() @MaxLength(3000) descriptionNepali?: string;
  @IsOptional() @IsArray() @ArrayMaxSize(30) @IsMongoId({ each: true }) sourceIds?: string[];
}

export class QueryGkEntitiesDto {
  @IsOptional() @IsEnum(GK_ENTITY_SCOPES) knowledgeScope?: typeof GK_ENTITY_SCOPES[number];
  @IsOptional() @IsEnum(GK_ENTITY_TYPES) entityType?: typeof GK_ENTITY_TYPES[number];
  @IsOptional() @IsEnum(['pending', 'published', 'rejected']) publicationStatus?: 'pending' | 'published' | 'rejected';
  @IsOptional() @IsEnum(['unverified', 'verified', 'needs_review']) verificationStatus?: 'unverified' | 'verified' | 'needs_review';
  @IsOptional() @IsString() @MaxLength(180) search?: string;
  @IsOptional() @Type(() => Number) @IsNumber() page = 1;
  @IsOptional() @Type(() => Number) @IsNumber() limit = 20;
}

export class GkSourceLocatorDto {
  @IsOptional() @IsString() @MaxLength(120) page?: string;
  @IsOptional() @IsString() @MaxLength(160) table?: string;
  @IsOptional() @IsString() @MaxLength(240) section?: string;
  @IsOptional() @IsString() @MaxLength(1000) detail?: string;
}

export class CreateGkSourceDto {
  @IsString() @IsNotEmpty() @MaxLength(80) sourceCode: string;
  @IsString() @IsNotEmpty() @MaxLength(300) title: string;
  @IsString() @IsNotEmpty() @MaxLength(200) publisher: string;
  @IsEnum(GK_SOURCE_TYPES) sourceType: typeof GK_SOURCE_TYPES[number];
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true }) @MaxLength(1500) url: string;
  @IsOptional() @Type(() => Date) @IsDate() publicationDate?: Date;
  @IsOptional() @IsString() @MaxLength(20) language?: string;
  @IsOptional() @IsEnum(['PRIMARY', 'SECONDARY', 'TERTIARY']) reliabilityLevel?: 'PRIMARY' | 'SECONDARY' | 'TERTIARY';
  @IsOptional() @ValidateNested() @Type(() => GkSourceLocatorDto) locator?: GkSourceLocatorDto;
  @IsOptional() @IsString() @MaxLength(1000) copyrightNotes?: string;
}

export class CreateGkEntityRelationshipDto {
  @IsMongoId() fromEntityId: string;
  @IsEnum(GK_ENTITY_RELATION_TYPES) relationshipType: typeof GK_ENTITY_RELATION_TYPES[number];
  @IsMongoId() toEntityId: string;
  @IsOptional() @Type(() => Date) @IsDate() validFrom?: Date;
  @IsOptional() @Type(() => Date) @IsDate() validUntil?: Date;
  @IsOptional() properties?: Record<string, unknown>;
  @IsOptional() @IsArray() @ArrayMaxSize(30) @IsMongoId({ each: true }) sourceIds?: string[];
}

export class QueryGkEntityRelationshipsDto {
  @IsOptional() @IsMongoId() fromEntityId?: string;
  @IsOptional() @IsMongoId() toEntityId?: string;
  @IsOptional() @IsEnum(GK_ENTITY_RELATION_TYPES) relationshipType?: typeof GK_ENTITY_RELATION_TYPES[number];
  @IsOptional() @IsEnum(['pending', 'published', 'rejected']) publicationStatus?: 'pending' | 'published' | 'rejected';
  @IsOptional() @IsEnum(['unverified', 'verified', 'needs_review']) verificationStatus?: 'unverified' | 'verified' | 'needs_review';
  @IsOptional() @Type(() => Number) @IsNumber() page = 1;
  @IsOptional() @Type(() => Number) @IsNumber() limit = 20;
}

export class ReviewGkMasterRecordDto {
  @IsEnum(['approved', 'rejected']) status: 'approved' | 'rejected';
}
