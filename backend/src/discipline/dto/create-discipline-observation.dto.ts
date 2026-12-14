import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { DisciplineCategory, ObservationTone } from '../schemas/discipline-observation.schema.js';
export class CreateDisciplineObservationDto {
  @ApiProperty({ enum: DisciplineCategory }) @IsEnum(DisciplineCategory) category: DisciplineCategory;
  @ApiProperty({ enum: ObservationTone }) @IsEnum(ObservationTone) tone: ObservationTone;
  @ApiProperty() @IsDateString() observedAt: string;
  @ApiProperty({ maxLength: 1500, description: 'Describe observable facts, not labels or assumptions.' }) @IsString() @MaxLength(1500) observation: string;
  @ApiPropertyOptional({ maxLength: 1000 }) @IsOptional() @IsString() @MaxLength(1000) followUp?: string;
  @ApiPropertyOptional({ maxLength: 100 }) @IsOptional() @IsString() @MaxLength(100) context?: string;
}
