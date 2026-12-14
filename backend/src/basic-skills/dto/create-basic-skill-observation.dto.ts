import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsEnum, IsMongoId, IsOptional, IsString, MaxLength } from 'class-validator';
import { BasicSkillCode, SkillLevel } from '../schemas/basic-skill-observation.schema.js';
export class CreateBasicSkillObservationDto {
  @ApiProperty({ enum: BasicSkillCode }) @IsEnum(BasicSkillCode) skillCode: BasicSkillCode;
  @ApiProperty({ enum: SkillLevel }) @IsEnum(SkillLevel) level: SkillLevel;
  @ApiPropertyOptional() @IsOptional() @IsMongoId() subjectId?: string;
  @ApiPropertyOptional() @IsOptional() @IsMongoId() topicId?: string;
  @ApiProperty() @IsDateString() observedAt: string;
  @ApiPropertyOptional({ maxLength: 1000 }) @IsOptional() @IsString() @MaxLength(1000) evidence?: string;
  @ApiPropertyOptional({ maxLength: 1000 }) @IsOptional() @IsString() @MaxLength(1000) nextStep?: string;
}
