import { ArrayMaxSize, ArrayMinSize, ArrayUnique, IsArray, IsMongoId } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { GenerateQuestionSetDto } from './generate-question-set.dto.js';

export class GenerateForStudentsDto extends GenerateQuestionSetDto {
  @ApiProperty({ type: [String], description: 'Students in the selected class section' })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(20)
  @ArrayUnique()
  @IsMongoId({ each: true })
  studentIds: string[];
}
