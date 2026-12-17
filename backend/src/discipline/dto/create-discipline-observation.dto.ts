import { IsBoolean, IsDateString, IsMongoId, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateDisciplineObservationDto {
  @IsMongoId()
  studentId: string;

  @IsMongoId()
  classId: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  category: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(1500)
  observation: string;

  @IsOptional()
  @IsBoolean()
  positive?: boolean;

  @IsOptional()
  @IsDateString()
  observedAt?: string;
}
