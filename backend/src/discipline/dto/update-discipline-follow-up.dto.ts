import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { DisciplineFollowUpStatus } from '../schemas/discipline-observation.schema.js';

export class UpdateDisciplineFollowUpDto {
  @IsEnum(DisciplineFollowUpStatus)
  followUpStatus: DisciplineFollowUpStatus;

  @IsOptional()
  @IsString()
  @MaxLength(1500)
  followUpNote?: string;
}
