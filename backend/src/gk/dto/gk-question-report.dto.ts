import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsMongoId, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { GK_REPORT_REASONS, GK_REPORT_STATUSES } from '../schemas/gk-question-report.schema.js';

export class CreateGkQuestionReportDto {
  @IsMongoId() questionId: string;
  @IsEnum(GK_REPORT_REASONS) reason: typeof GK_REPORT_REASONS[number];
  @IsString() @IsNotEmpty() @MaxLength(2000) details: string;
}

export class QueryGkQuestionReportsDto {
  @IsOptional() @IsEnum(GK_REPORT_STATUSES) status?: typeof GK_REPORT_STATUSES[number];
  @IsOptional() @IsEnum(GK_REPORT_REASONS) reason?: typeof GK_REPORT_REASONS[number];
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page = 1;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit = 25;
}

export class ReviewGkQuestionReportDto {
  @IsEnum(['under_review', 'resolved', 'rejected', 'duplicate']) status: 'under_review' | 'resolved' | 'rejected' | 'duplicate';
  @IsOptional() @IsString() @MaxLength(2000) reviewNotes?: string;
}
