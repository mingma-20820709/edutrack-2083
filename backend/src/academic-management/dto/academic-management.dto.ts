import { Transform, Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsIn,
  IsMongoId,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsDateString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { BookDesignation } from '../schemas/book.schema.js';
import { TimetableDay } from '../schemas/timetable.schema.js';
import { AcademicSessionType } from '../schemas/period.schema.js';
import { SubjectType } from '../../subjects/schemas/subject.schema.js';
import { TeacherGender } from '../../teachers/schemas/teacher.schema.js';

const gradeNames = [
  'Nursery',
  'LKG',
  'UKG',
  'Class 1',
  'Class 2',
  'Class 3',
  'Class 4',
  'Class 5',
  'Class 6',
  'Class 7',
  'Class 8',
  'Class 9',
  'Class 10',
] as const;

export class CreateSubjectDto {
  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name: string;

  @Transform(({ value }) => typeof value === 'string' ? value.trim().toUpperCase() : value)
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  code: string;

  @IsEnum(SubjectType)
  subjectType: SubjectType;

  @IsArray()
  @ArrayMinSize(1)
  @IsMongoId({ each: true })
  classIds: string[];

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;
}

export class UpdateSubjectDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  code?: string;

  @IsOptional()
  @IsEnum(SubjectType)
  subjectType?: SubjectType;

  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @IsMongoId({ each: true })
  classIds?: string[];

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class CreateBookDto {
  @IsMongoId()
  subjectId: string;

  @IsArray()
  @ArrayMinSize(1)
  @IsMongoId({ each: true })
  classIds: string[];

  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  title: string;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  author?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  publisher?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  edition?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1000)
  @Max(9999)
  publicationYear?: number;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  isbn?: string;

  @IsEnum(BookDesignation)
  designation: BookDesignation;
}

export class UpdateBookDto {
  @IsOptional()
  @IsMongoId()
  subjectId?: string;

  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @IsMongoId({ each: true })
  classIds?: string[];

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  title?: string;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  author?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  publisher?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  edition?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1000)
  @Max(9999)
  publicationYear?: number;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  isbn?: string;

  @IsOptional()
  @IsEnum(BookDesignation)
  designation?: BookDesignation;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class CreateTeacherProfileDto {
  @IsMongoId()
  userId: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(30)
  employeeId: string;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  qualification?: string;

  @IsOptional()
  @IsEnum(TeacherGender)
  gender?: TeacherGender;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  birthplace?: string;

  @IsOptional()
  @IsString()
  @MaxLength(250)
  permanentAddress?: string;

  @IsOptional()
  @IsDateString({ strict: true })
  dateOfBirth?: string;
}

export class UpdateTeacherProfileDto {
  @IsOptional()
  @IsEnum(TeacherGender)
  gender?: TeacherGender;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  birthplace?: string;

  @IsOptional()
  @IsString()
  @MaxLength(250)
  permanentAddress?: string;

  @IsOptional()
  @IsDateString({ strict: true })
  dateOfBirth?: string;
}

export class CreatePeriodDto {
  @IsMongoId()
  academicYearId: string;

  @IsOptional()
  @IsEnum(AcademicSessionType)
  sessionType?: AcademicSessionType;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(20)
  periodNumber: number;

  @IsString()
  @Matches(/^(?:[01]\d|2[0-3]):[0-5]\d$/)
  startTime: string;

  @IsString()
  @Matches(/^(?:[01]\d|2[0-3]):[0-5]\d$/)
  endTime: string;
}

export class UpdatePeriodDto {
  @IsOptional()
  @IsEnum(AcademicSessionType)
  sessionType?: AcademicSessionType;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(20)
  periodNumber?: number;

  @IsOptional()
  @IsString()
  @Matches(/^(?:[01]\d|2[0-3]):[0-5]\d$/)
  startTime?: string;

  @IsOptional()
  @IsString()
  @Matches(/^(?:[01]\d|2[0-3]):[0-5]\d$/)
  endTime?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class ClassPeriodCountDto {
  @IsString()
  @IsIn(gradeNames)
  className: string;

  @Type(() => Number)
  @IsInt()
  @Min(5)
  @Max(7)
  periodCount: number;
}

export class UpdatePeriodSettingsDto {
  @IsMongoId()
  academicYearId: string;

  @IsOptional()
  @IsEnum(AcademicSessionType)
  sessionType?: AcademicSessionType;

  @IsArray()
  @ArrayMinSize(gradeNames.length)
  @ValidateNested({ each: true })
  @Type(() => ClassPeriodCountDto)
  settings: ClassPeriodCountDto[];
}

export class CreateScheduleBreakDto {
  @IsMongoId()
  academicYearId: string;

  @IsOptional()
  @IsEnum(AcademicSessionType)
  sessionType?: AcademicSessionType;

  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  name: string;

  @IsString()
  @Matches(/^(?:[01]\d|2[0-3]):[0-5]\d$/)
  startTime: string;

  @IsString()
  @Matches(/^(?:[01]\d|2[0-3]):[0-5]\d$/)
  endTime: string;
}

export class UpdateScheduleBreakDto {
  @IsOptional()
  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  name?: string;

  @IsOptional()
  @IsString()
  @Matches(/^(?:[01]\d|2[0-3]):[0-5]\d$/)
  startTime?: string;

  @IsOptional()
  @IsString()
  @Matches(/^(?:[01]\d|2[0-3]):[0-5]\d$/)
  endTime?: string;
}

export class SaveTeacherAssignmentDto {
  @IsMongoId()
  classId: string;

  @IsMongoId()
  subjectId: string;

  @IsMongoId()
  teacherId: string;
}

export class TimetableEntryDto {
  @IsEnum(TimetableDay)
  dayOfWeek: TimetableDay;

  @IsMongoId()
  periodId: string;

  @IsMongoId()
  subjectId: string;

  @IsMongoId()
  teacherId: string;
}

export class SaveTimetableDto {
  @IsMongoId()
  academicYearId: string;

  @IsOptional()
  @IsEnum(AcademicSessionType)
  sessionType?: AcademicSessionType;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => TimetableEntryDto)
  entries: TimetableEntryDto[];
}
