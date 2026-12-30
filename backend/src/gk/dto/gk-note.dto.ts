import { ArrayMaxSize, ArrayUnique, IsArray, IsEnum, IsMongoId, IsNotEmpty, IsOptional, IsString, MaxLength, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { PartialType } from '@nestjs/mapped-types';

export class GkNoteSectionDto {
  @IsString() @IsNotEmpty() @MaxLength(180) heading: string;
  @IsOptional() @IsString() @MaxLength(180) headingNepali?: string;
  @IsString() @IsNotEmpty() @MaxLength(30000) body: string;
  @IsOptional() @IsString() @MaxLength(30000) bodyNepali?: string;
  @IsOptional() @Type(() => Number) order?: number;
}

export class CreateGkNoteDto {
  @IsString() @IsNotEmpty() @MaxLength(180) title: string;
  @IsOptional() @IsString() @MaxLength(180) titleNepali?: string;
  @IsString() @IsNotEmpty() @MaxLength(200) slug: string;
  @IsString() @IsNotEmpty() @MaxLength(30000) summary: string;
  @IsOptional() @IsString() @MaxLength(30000) summaryNepali?: string;
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => GkNoteSectionDto) @ArrayMaxSize(100) sections?: GkNoteSectionDto[];
  @IsEnum(['NEPAL', 'WORLD', 'IQ']) knowledgeScope: 'NEPAL' | 'WORLD' | 'IQ';
  @IsOptional() @IsArray() @ArrayUnique() @IsMongoId({ each: true }) @ArrayMaxSize(100) categoryIds?: string[];
  @IsOptional() @IsArray() @ArrayUnique() @IsMongoId({ each: true }) @ArrayMaxSize(200) entityIds?: string[];
  @IsOptional() @IsArray() @ArrayUnique() @IsMongoId({ each: true }) @ArrayMaxSize(300) knowledgeRecordIds?: string[];
  @IsOptional() @IsArray() @ArrayUnique() @IsMongoId({ each: true }) @ArrayMaxSize(200) sourceIds?: string[];
  @IsOptional() @IsArray() @ArrayUnique() @IsMongoId({ each: true }) @ArrayMaxSize(200) geographicProfileIds?: string[];
  @IsOptional() @IsArray() @ArrayUnique() @IsMongoId({ each: true }) @ArrayMaxSize(200) communityProfileIds?: string[];
  @IsOptional() @IsArray() @ArrayUnique() @IsMongoId({ each: true }) @ArrayMaxSize(200) comparisonSnapshotIds?: string[];
  @IsOptional() @IsArray() @ArrayUnique() @IsMongoId({ each: true }) @ArrayMaxSize(300) questionIds?: string[];
}

export class QueryGkNotesDto {
  @IsOptional() @IsEnum(['NEPAL', 'WORLD', 'IQ']) knowledgeScope?: 'NEPAL' | 'WORLD' | 'IQ';
  @IsOptional() @IsMongoId() categoryId?: string;
  @IsOptional() @IsMongoId() entityId?: string;
  @IsOptional() @IsMongoId() knowledgeRecordId?: string;
  @IsOptional() @IsMongoId() sourceId?: string;
  @IsOptional() @IsMongoId() geographicProfileId?: string;
  @IsOptional() @IsMongoId() communityProfileId?: string;
  @IsOptional() @IsMongoId() comparisonSnapshotId?: string;
  @IsOptional() @IsMongoId() questionId?: string;
  @IsOptional() @IsString() search?: string;
  @IsOptional() @Type(() => Number) page = 1;
  @IsOptional() @Type(() => Number) limit = 20;
}

export class ReviewGkNoteDto {
  @IsEnum(['approved', 'rejected']) status: 'approved' | 'rejected';
}

export class UpdateGkNoteDto extends PartialType(CreateGkNoteDto) {}
