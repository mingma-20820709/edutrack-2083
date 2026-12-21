import { Type } from 'class-transformer';
import { IsInt, IsMongoId, IsOptional, IsString, Matches, Max, MaxLength, Min } from 'class-validator';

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
}

export class DailyLearningRecordQueryDto {
  @IsString()
  @Matches(/^\\d{4}-\\d{2}-\\d{2}$/)
  date: string;
}

export class ClassDailyLearningQueryDto {
  @IsString()
  @Matches(/^\\d{4}-\\d{2}-\\d{2}$/)
  date: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 50;
}
