import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsDateString, IsEnum, IsMongoId, IsNotEmpty, IsOptional, IsString, MaxLength, ValidateNested } from 'class-validator';
import { AcademicSessionType } from '../../academic-management/schemas/period.schema.js';
import { TimetableDay } from '../../academic-management/schemas/timetable.schema.js';

class ProjectResourceDto {
  @IsString() @IsNotEmpty() @MaxLength(120) label: string;
  @IsString() @IsNotEmpty() @MaxLength(1000) url: string;
}
export class CreateProjectActivityDto {
  @IsOptional() @IsEnum(['practical', 'project']) activityType?: 'practical' | 'project';
  @IsString() @IsNotEmpty() @MaxLength(180) title: string;
  @IsString() @IsNotEmpty() @MaxLength(10000) instructions: string;
  @IsMongoId() classId: string;
  @IsMongoId() subjectId: string;
  @IsOptional() @IsMongoId() topicId?: string;
  @IsMongoId() academicYearId: string;
  @IsMongoId() periodId: string;
  @IsEnum(AcademicSessionType) sessionType: AcademicSessionType;
  @IsEnum(TimetableDay) dayOfWeek: TimetableDay;
  @IsDateString() dueAt: string;
  @IsOptional() @IsDateString() assignedAt?: string;
  @IsOptional() @IsArray() @ArrayMaxSize(10) @ValidateNested({ each: true }) @Type(() => ProjectResourceDto)
  resources?: ProjectResourceDto[];
  @IsOptional() @IsArray() @ArrayMaxSize(500) @IsMongoId({ each: true }) studentIds?: string[];
}