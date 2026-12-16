import { IsDateString } from 'class-validator';
import { CreateAssignmentDto } from '../../assignments/dto/create-assignment.dto.js';

export class CreateHomeworkDto extends CreateAssignmentDto {
  @IsDateString()
  dueAt: string;
}
