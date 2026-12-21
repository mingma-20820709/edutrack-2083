import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsMongoId, IsNotEmpty, IsOptional, Matches, Max, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class StudentProgressReportQueryDto {
  @ApiProperty({ example: '2026-01-01' })
  @IsNotEmpty()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  from: string;

  @ApiProperty({ example: '2026-12-31' })
  @IsNotEmpty()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  to: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsMongoId()
  subjectId?: string;
}

export class ClassProgressReportQueryDto extends StudentProgressReportQueryDto {
  @ApiPropertyOptional({ minimum: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @ApiPropertyOptional({ minimum: 1, maximum: 50, default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit = 20;
}


export enum ClassAnalyticsPeriod {
  WEEK = 'week',
  MONTH = 'month',
}

export class ClassAnalyticsQueryDto {
  @ApiProperty({ enum: ClassAnalyticsPeriod, default: ClassAnalyticsPeriod.WEEK })
  @IsOptional()
  @IsEnum(ClassAnalyticsPeriod)
  period: ClassAnalyticsPeriod = ClassAnalyticsPeriod.WEEK;

  @ApiProperty({ example: '2026-12-21', description: 'Any date inside the requested week or month' })
  @IsNotEmpty()
  @Matches(/^\\d{4}-\\d{2}-\\d{2}$/)
  date: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsMongoId()
  subjectId?: string;
}
