import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsMongoId,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  ValidateNested,
} from 'class-validator';

export class DailyDisciplineObservationDto {
  @IsString()
  @MaxLength(80)
  category: string;

  @IsString()
  @MaxLength(1200)
  observation: string;

  @IsOptional()
  @IsBoolean()
  positive?: boolean;
}

export class SaveDailyStudentNoteDto {
  @IsMongoId()
  studentId: string;

  @IsString()
  @Matches(/^\\d{4}-\\d{2}-\\d{2}$/)
  date: string;

  @IsOptional()
  @IsString()
  @MaxLength(3000)
  teacherRemarks?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => DailyDisciplineObservationDto)
  disciplineObservations?: DailyDisciplineObservationDto[];
}

export class DailyLearningRecordQueryDto {
  @IsString()
  @Matches(/^\\d{4}-\\d{2}-\\d{2}$/)
  date: string;
}
