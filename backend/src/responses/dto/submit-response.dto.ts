import { Type } from 'class-transformer';
import {
  ArrayMaxSize, ArrayMinSize, IsArray, IsMongoId, IsNotEmpty,
  IsOptional, IsString, MaxLength, ValidateNested,
} from 'class-validator';

export class SubmitAnswerDto {
  @IsMongoId()
  questionId: string;

  @IsOptional()
  @IsString()
  @MaxLength(12000)
  answerText?: string;

  @IsOptional()
  @IsString()
  @MaxLength(12000)
  answerLatex?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  selectedOptionKeys?: string[];

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  attachmentUrl?: string;
}

export class SubmitResponseDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => SubmitAnswerDto)
  answers: SubmitAnswerDto[];
}
