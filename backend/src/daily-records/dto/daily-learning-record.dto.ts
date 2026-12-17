import { IsMongoId, IsOptional, IsString, Matches, MaxLength } from 'class-validator';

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
