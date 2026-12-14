import { ApiProperty } from '@nestjs/swagger';
import { IsDateString } from 'class-validator';
import { CreateAssignmentDto } from '../../assignments/dto/create-assignment.dto.js';

export class CreateHomeworkDto extends CreateAssignmentDto {
  @ApiProperty({ description: 'Homework submission deadline' })
  @IsDateString()
  override dueAt: string;
}
