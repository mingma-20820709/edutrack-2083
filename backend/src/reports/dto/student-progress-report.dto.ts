import { IsMongoId, IsOptional, Matches } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class StudentProgressReportQueryDto {
  @ApiPropertyOptional({ example: '2026-01-01' })
  @Matches(/^\\d{4}-\\d{2}-\\d{2}$/)
  from: string;

  @ApiPropertyOptional({ example: '2026-12-31' })
  @Matches(/^\\d{4}-\\d{2}-\\d{2}$/)
  to: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsMongoId()
  subjectId?: string;
}
