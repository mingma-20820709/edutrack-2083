import { Type } from 'class-transformer';
import {
  IsDateString, IsMongoId, IsNumber, IsOptional, IsString,
  Max, MaxLength, Min, MinLength,
} from 'class-validator';
import { BasicSkillLevel } from '../schemas/basic-skill-record.schema.js';

export class CreateBasicSkillRecordDto {
  @IsMongoId()
  studentId: string;

  @IsMongoId()
  classId: string;

  @IsMongoId()
  subjectId: string;

  @IsString()
  @MinLength(2)
  @MaxLength(80)
  skillKey: string;

  @IsString()
  @MinLength(2)
  @MaxLength(160)
  skillName: string;

  @Type(() => Number)
  @IsNumber()
  @Min(BasicSkillLevel.NOT_DEMONSTRATED)
  @Max(BasicSkillLevel.INDEPENDENT)
  level: BasicSkillLevel;

  @IsOptional()
  @IsDateString()
  observedAt?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  evidence?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  nextStep?: string;
}
