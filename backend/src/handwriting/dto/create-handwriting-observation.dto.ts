import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsDateString, IsInt, IsOptional, IsString, Max, MaxLength, Min, ValidateNested } from 'class-validator';
export class HandwritingCriteriaDto {
  @ApiPropertyOptional({ minimum: 1, maximum: 5, description: 'Letter clarity' }) @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(5) legibility?: number;
  @ApiPropertyOptional({ minimum: 1, maximum: 5 }) @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(5) letterFormation?: number;
  @ApiPropertyOptional({ minimum: 1, maximum: 5 }) @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(5) spacing?: number;
  @ApiPropertyOptional({ minimum: 1, maximum: 5 }) @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(5) alignment?: number;
  @ApiPropertyOptional({ minimum: 1, maximum: 5 }) @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(5) consistency?: number;
}
export class CreateHandwritingObservationDto {
  @ApiProperty({ minimum: 1, maximum: 5 }) @Type(() => Number) @IsInt() @Min(1) @Max(5) score: number;
  @ApiProperty() @IsDateString() observedAt: string;
  @ApiPropertyOptional({ type: HandwritingCriteriaDto }) @IsOptional() @ValidateNested() @Type(() => HandwritingCriteriaDto) criteria?: HandwritingCriteriaDto;
  @ApiPropertyOptional({ type: [String] }) @IsOptional() @IsArray() @ArrayMaxSize(8) @IsString({ each: true }) strengths?: string[];
  @ApiPropertyOptional({ type: [String] }) @IsOptional() @IsArray() @ArrayMaxSize(8) @IsString({ each: true }) focusAreas?: string[];
  @ApiPropertyOptional({ maxLength: 1200 }) @IsOptional() @IsString() @MaxLength(1200) remarks?: string;
  @ApiPropertyOptional({ maxLength: 1000 }) @IsOptional() @IsString() @MaxLength(1000) practiceSuggestion?: string;
}