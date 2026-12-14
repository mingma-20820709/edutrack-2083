import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsEnum, IsMongoId, IsOptional, IsString, MaxLength, Min, IsInt } from 'class-validator';
import { Type } from 'class-transformer';
import { WeaknessSeverity, WeaknessSourceType } from '../schemas/weakness.schema.js';
export class CreateWeaknessDto {
  @ApiProperty() @IsMongoId() subjectId: string;
  @ApiPropertyOptional() @IsOptional() @IsMongoId() topicId?: string;
  @ApiPropertyOptional() @IsOptional() @IsMongoId() questionId?: string;
  @ApiProperty({ enum: WeaknessSourceType }) @IsEnum(WeaknessSourceType) sourceType: WeaknessSourceType;
  @ApiPropertyOptional() @IsOptional() @IsMongoId() sourceId?: string;
  @ApiPropertyOptional({ minimum: 1 }) @IsOptional() @Type(() => Number) @IsInt() @Min(1) submissionAttempt?: number;
  @ApiProperty({ maxLength: 100 }) @IsString() @MaxLength(100) weaknessCode: string;
  @ApiProperty({ maxLength: 1200 }) @IsString() @MaxLength(1200) description: string;
  @ApiPropertyOptional({ enum: WeaknessSeverity }) @IsOptional() @IsEnum(WeaknessSeverity) severity?: WeaknessSeverity;
  @ApiProperty() @IsDateString() observedAt: string;
  @ApiPropertyOptional({ maxLength: 1200 }) @IsOptional() @IsString() @MaxLength(1200) actionPlan?: string;
  @ApiPropertyOptional({ maxLength: 1200 }) @IsOptional() @IsString() @MaxLength(1200) notes?: string;
}
