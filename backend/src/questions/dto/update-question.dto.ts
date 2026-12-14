import { PartialType, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';
import { CreateQuestionDto } from './create-question.dto.js';

export class UpdateQuestionDto extends PartialType(CreateQuestionDto) {
  @ApiPropertyOptional({ description: 'Reason for this revision' })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  changeNote?: string;
}
