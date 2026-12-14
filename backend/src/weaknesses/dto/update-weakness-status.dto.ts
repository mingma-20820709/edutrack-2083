import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { WeaknessStatus } from '../schemas/weakness.schema.js';
export class UpdateWeaknessStatusDto {
  @ApiProperty({ enum: WeaknessStatus }) @IsEnum(WeaknessStatus) status: WeaknessStatus;
  @ApiPropertyOptional({ maxLength: 1000 }) @IsOptional() @IsString() @MaxLength(1000) note?: string;
  @ApiPropertyOptional({ maxLength: 1200 }) @IsOptional() @IsString() @MaxLength(1200) actionPlan?: string;
}
