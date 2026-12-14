import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsEnum,
  IsInt,
  IsMongoId,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { TopicNodeType } from '../schemas/topic.schema.js';

export class CreateTopicDto {
  @ApiProperty({ description: 'Subject that owns this curriculum node' })
  @IsMongoId()
  subjectId: string;

  @ApiPropertyOptional({ description: 'Parent chapter or unit ID' })
  @IsOptional()
  @IsMongoId()
  parentTopicId?: string;

  @ApiProperty({ enum: TopicNodeType, default: TopicNodeType.TOPIC })
  @IsEnum(TopicNodeType)
  nodeType: TopicNodeType;

  @ApiProperty({ example: 'Fractions' })
  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
  @IsString()
  @MaxLength(160)
  title: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
  @IsString()
  @MaxLength(2000)
  description?: string;

  @ApiPropertyOptional({ default: 1, minimum: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(10000)
  order?: number;

  @ApiPropertyOptional({ example: '3.2' })
  @IsOptional()
  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
  @IsString()
  @MaxLength(30)
  chapterNumber?: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(30)
  @IsString({ each: true })
  learningObjectives?: string[];

  @ApiPropertyOptional({ minimum: 1, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  estimatedPeriods?: number;
}
