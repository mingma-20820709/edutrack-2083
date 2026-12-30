import { Type } from 'class-transformer';
import {
  ArrayMaxSize, ArrayUnique, IsArray, IsDate, IsEnum, IsMongoId, IsNumber,
  IsOptional, IsString, Max, MaxLength, Min, ValidateNested,
} from 'class-validator';
import { GK_GEOGRAPHIC_FEATURE_TYPES } from '../schemas/gk-geographic-profile.schema.js';

export class GkGeographicMeasurementDto {
  @IsString() @MaxLength(80) metric: string;
  @Type(() => Number) @IsNumber({ allowNaN: false, allowInfinity: false }) @Min(0) value: number;
  @IsString() @MaxLength(40) unit: string;
  @IsOptional() @Type(() => Number) @IsNumber({ allowNaN: false, allowInfinity: false }) @Min(0) normalizedValue?: number;
  @IsOptional() @IsString() @MaxLength(40) normalizedUnit?: string;
  @IsOptional() @IsString() @MaxLength(240) measurementContext?: string;
  @IsOptional() @Type(() => Date) @IsDate() measuredAt?: Date;
}

export class GkGeographicPointDto {
  @IsString() @MaxLength(120) label: string;
  @Type(() => Number) @IsNumber() @Min(-90) @Max(90) latitude: number;
  @Type(() => Number) @IsNumber() @Min(-180) @Max(180) longitude: number;
}

export class CreateGkGeographicProfileDto {
  @IsMongoId() featureEntityId: string;
  @IsEnum(GK_GEOGRAPHIC_FEATURE_TYPES) featureType: typeof GK_GEOGRAPHIC_FEATURE_TYPES[number];
  @IsOptional() @IsArray() @ArrayMaxSize(30) @ArrayUnique() @IsMongoId({ each: true }) countryEntityIds?: string[];
  @IsOptional() @IsArray() @ArrayMaxSize(100) @ArrayUnique() @IsMongoId({ each: true }) administrativeAreaEntityIds?: string[];
  @IsOptional() @IsArray() @ArrayMaxSize(30) @ValidateNested({ each: true }) @Type(() => GkGeographicMeasurementDto) measurements?: GkGeographicMeasurementDto[];
  @IsOptional() @IsArray() @ArrayMaxSize(50) @ValidateNested({ each: true }) @Type(() => GkGeographicPointDto) locationPoints?: GkGeographicPointDto[];
  @IsOptional() @IsString() @MaxLength(120) flowDirection?: string;
  @IsOptional() @IsMongoId() sourceWaterEntityId?: string;
  @IsOptional() @IsMongoId() mouthWaterEntityId?: string;
  @IsOptional() @IsString() @MaxLength(240) elevationReference?: string;
  @IsOptional() @Type(() => Date) @IsDate() establishedDate?: Date;
  @IsOptional() @Type(() => Date) @IsDate() dissolvedDate?: Date;
  @IsOptional() @IsArray() @ArrayMaxSize(30) @ArrayUnique() @IsMongoId({ each: true }) sourceIds?: string[];
}

export class QueryGkGeographicProfilesDto {
  @IsOptional() @IsEnum(GK_GEOGRAPHIC_FEATURE_TYPES) featureType?: typeof GK_GEOGRAPHIC_FEATURE_TYPES[number];
  @IsOptional() @IsMongoId() countryEntityId?: string;
  @IsOptional() @IsMongoId() administrativeAreaEntityId?: string;
}
