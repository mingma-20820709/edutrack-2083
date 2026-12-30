import { Type } from 'class-transformer';
import { GK_ADMINISTRATIVE_AREA_LEVELS } from '../schemas/gk-administrative-area-profile.schema.js';
import {
  ArrayMaxSize, ArrayUnique, IsArray, IsDate, IsEnum, IsMongoId,
  IsOptional, IsString, MaxLength, ValidateNested,
} from 'class-validator';

export class GkCountryEmergencyNumbersDto {
  @IsOptional() @IsString() @MaxLength(40) general?: string;
  @IsOptional() @IsString() @MaxLength(40) police?: string;
  @IsOptional() @IsString() @MaxLength(40) fire?: string;
  @IsOptional() @IsString() @MaxLength(40) ambulance?: string;
}

export class CreateGkCountryProfileDto {
  @IsMongoId() countryEntityId: string;
  @IsOptional() @IsString() @MaxLength(2) iso3166Alpha2?: string;
  @IsOptional() @IsString() @MaxLength(3) iso3166Alpha3?: string;
  @IsOptional() @IsString() @MaxLength(3) iso3166NumericCode?: string;
  @IsOptional() @IsArray() @ArrayMaxSize(10) @ArrayUnique() @IsString({ each: true }) callingCodes?: string[];
  @IsOptional() @IsArray() @ArrayMaxSize(20) @ArrayUnique() @IsString({ each: true }) internetDomains?: string[];
  @IsOptional() @IsArray() @ArrayMaxSize(30) @ArrayUnique() @IsString({ each: true }) timeZones?: string[];
  @IsOptional() @IsEnum(['LEFT', 'RIGHT', 'UNKNOWN']) drivingSide?: 'LEFT' | 'RIGHT' | 'UNKNOWN';
  @IsOptional() @IsEnum(['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY']) weekStartsOn?: string;
  @IsOptional() @IsString() @MaxLength(80) dateFormat?: string;
  @IsOptional() @IsString() @MaxLength(300) postalCodeFormat?: string;
  @IsOptional() @ValidateNested() @Type(() => GkCountryEmergencyNumbersDto) emergencyNumbers?: GkCountryEmergencyNumbersDto;
  @IsOptional() @IsArray() @ArrayMaxSize(20) @ArrayUnique() @IsMongoId({ each: true }) sourceIds?: string[];
}

export class CreateGkCountryLanguageRelationDto {
  @IsMongoId() countryEntityId: string;
  @IsMongoId() languageEntityId: string;
  @IsEnum(['OFFICIAL', 'NATIONAL', 'WORKING', 'RECOGNIZED', 'MINORITY', 'SIGN_LANGUAGE']) recognitionStatus: string;
  @IsOptional() @IsEnum(['NATIONAL', 'PROVINCE', 'STATE', 'REGIONAL', 'LOCAL']) scopeLevel?: string;
  @IsOptional() @IsMongoId() administrativeAreaEntityId?: string;
  @IsOptional() @Type(() => Date) @IsDate() validFrom?: Date;
  @IsOptional() @Type(() => Date) @IsDate() validUntil?: Date;
  @IsOptional() @IsString() @MaxLength(1000) note?: string;
  @IsOptional() @IsArray() @ArrayMaxSize(20) @ArrayUnique() @IsMongoId({ each: true }) sourceIds?: string[];
}

export class CreateGkCountryCurrencyRelationDto {
  @IsMongoId() countryEntityId: string;
  @IsMongoId() currencyEntityId: string;
  @IsEnum(['OFFICIAL', 'LEGAL_TENDER', 'ACCOUNTING', 'PARALLEL', 'FORMER']) usageType: string;
  @IsOptional() @Type(() => Date) @IsDate() validFrom?: Date;
  @IsOptional() @Type(() => Date) @IsDate() validUntil?: Date;
  @IsOptional() @IsString() @MaxLength(1000) note?: string;
  @IsOptional() @IsArray() @ArrayMaxSize(20) @ArrayUnique() @IsMongoId({ each: true }) sourceIds?: string[];
}

export class CreateGkOrganizationMembershipDto {
  @IsMongoId() organizationEntityId: string;
  @IsMongoId() memberEntityId: string;
  @IsEnum(['MEMBER', 'ASSOCIATE_MEMBER', 'OBSERVER', 'SUSPENDED', 'WITHDRAWN']) membershipStatus: string;
  @IsOptional() @Type(() => Date) @IsDate() validFrom?: Date;
  @IsOptional() @Type(() => Date) @IsDate() validUntil?: Date;
  @IsOptional() @IsString() @MaxLength(1000) note?: string;
  @IsOptional() @IsArray() @ArrayMaxSize(20) @ArrayUnique() @IsMongoId({ each: true }) sourceIds?: string[];
}

export class CreateGkAdministrativeAreaProfileDto {
  @IsMongoId() administrativeAreaEntityId: string;
  @IsMongoId() countryEntityId: string;
  @IsEnum(GK_ADMINISTRATIVE_AREA_LEVELS) administrativeLevel: typeof GK_ADMINISTRATIVE_AREA_LEVELS[number];
  @IsOptional() @IsMongoId() parentAreaEntityId?: string;
  @IsOptional() @IsMongoId() administrativeCenterEntityId?: string;
  @IsOptional() @IsString() @MaxLength(100) officialCode?: string;
  @IsOptional() @IsString() @MaxLength(100) shortCode?: string;
  @IsOptional() @IsArray() @ArrayMaxSize(20) @ArrayUnique() @IsMongoId({ each: true }) sourceIds?: string[];
}
