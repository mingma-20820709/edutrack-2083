import { IsDateString } from 'class-validator';
import { CreateAssignmentDto } from '../../assignments/dto/create-assignment.dto.js';

export class CreateClassworkDto extends CreateAssignmentDto {
  @IsDateString()
  sessionDate: string;
}
