import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsMongoId, IsOptional, Max, Min } from 'class-validator';
import { GK_DIFFICULTIES, type GkDifficulty } from '../schemas/gk-question.schema.js';

export class GenerateQuestionsFromComparisonDto {
  @IsMongoId() snapshotId: string;
  @IsMongoId() templateId: string;
  @IsMongoId() categoryId: string;
  @IsOptional() @IsMongoId() subcategoryId?: string;
  @IsOptional() @IsMongoId() topicId?: string;
  @IsOptional() @IsEnum(GK_DIFFICULTIES) difficulty?: GkDifficulty;
  @Type(() => Number) @IsInt() @Min(1) @Max(100) requestedCount: number;
}
