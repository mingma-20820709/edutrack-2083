import { ApiProperty } from '@nestjs/swagger';
import { IsDateString } from 'class-validator';
import { CreateAssignmentDto } from '../../assignments/dto/create-assignment.dto.js';

export class CreateClassworkDto extends CreateAssignmentDto {
  @ApiProperty({ description: 'Date of the class session' })
  @IsDateString()
  override sessionDate: string;
}
