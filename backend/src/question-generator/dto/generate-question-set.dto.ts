import { Type } from 'class-transformer';
import {
  IsInt, IsMongoId, IsObject, IsOptional, IsEnum, Min, Max, ValidateNested,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { QuestionType } from '../../questions/schemas/question.schema.js';

export class DifficultyCountsDto {
  @ApiProperty({ minimum: 0, maximum: 50 })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(50)
  easy: number;

  @ApiProperty({ minimum: 0, maximum: 50 })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(50)
  medium: number;

  @ApiProperty({ minimum: 0, maximum: 50 })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(50)
  hard: number;
}

export class GenerateQuestionSetDto {
  @ApiProperty()
  @IsMongoId()
  subjectId: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsMongoId()
  topicId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsMongoId()
  classId?: string;

  @ApiPropertyOptional({ enum: QuestionType })
  @IsOptional()
  @IsEnum(QuestionType)
  questionType?: QuestionType;

  @ApiProperty({ type: DifficultyCountsDto })
  @IsObject()
  @ValidateNested()
  @Type(() => DifficultyCountsDto)
  difficultyCounts: DifficultyCountsDto;

  @ApiPropertyOptional({ minimum: 0, maximum: 365, default: 30 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(365)
  avoidRecentDays = 30;
}

export class ReplaceGeneratedQuestionDto {
  @ApiProperty()
  @IsMongoId()
  questionId: string;
}
