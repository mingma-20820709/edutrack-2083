import { Type } from 'class-transformer';
import {
  ArrayMaxSize, ArrayMinSize, ArrayUnique, IsArray, IsDate, IsInt, IsMongoId,
  IsNotEmpty, IsOptional, IsString, MaxLength, Min, ValidateNested,
} from 'class-validator';

export class GkCommunityClassificationClaimDto {
  @IsString() @IsNotEmpty() @MaxLength(160) classificationSystem: string;
  @IsString() @IsNotEmpty() @MaxLength(160) classificationLabel: string;
  @IsOptional() @IsMongoId() geographicScopeEntityId?: string;
  @IsOptional() @Type(() => Date) @IsDate() validFrom?: Date;
  @IsOptional() @Type(() => Date) @IsDate() validUntil?: Date;
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(20) @ArrayUnique() @IsMongoId({ each: true }) sourceIds: string[];
}

export class GkCommunityPopulationClaimDto {
  @Type(() => Number) @IsInt() @Min(1) population: number;
  @Type(() => Date) @IsDate() referenceDate: Date;
  @IsString() @IsNotEmpty() @MaxLength(180) populationBasis: string;
  @IsMongoId() geographicScopeEntityId: string;
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(20) @ArrayUnique() @IsMongoId({ each: true }) sourceIds: string[];
}

export class CreateGkCommunityProfileDto {
  @IsMongoId() communityEntityId: string;
  @IsOptional() @IsArray() @ArrayMaxSize(30) @ArrayUnique() @IsMongoId({ each: true }) countryEntityIds?: string[];
  @IsOptional() @IsArray() @ArrayMaxSize(100) @ArrayUnique() @IsMongoId({ each: true }) administrativeAreaEntityIds?: string[];
  @IsOptional() @IsArray() @ArrayMaxSize(50) @ArrayUnique() @IsMongoId({ each: true }) languageEntityIds?: string[];
  @IsOptional() @IsArray() @ArrayMaxSize(30) @ValidateNested({ each: true }) @Type(() => GkCommunityClassificationClaimDto) classificationClaims?: GkCommunityClassificationClaimDto[];
  @IsOptional() @IsArray() @ArrayMaxSize(30) @ValidateNested({ each: true }) @Type(() => GkCommunityPopulationClaimDto) populationClaims?: GkCommunityPopulationClaimDto[];
  @IsOptional() @IsString() @MaxLength(3000) description?: string;
  @IsOptional() @IsString() @MaxLength(3000) descriptionNepali?: string;
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(30) @ArrayUnique() @IsMongoId({ each: true }) sourceIds: string[];
}

export class QueryGkCommunityProfilesDto {
  @IsOptional() @IsMongoId() countryEntityId?: string;
  @IsOptional() @IsMongoId() languageEntityId?: string;
  @IsOptional() @IsMongoId() administrativeAreaEntityId?: string;
}
