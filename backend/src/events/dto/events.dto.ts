import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsIn,
  IsInt,
  IsMongoId,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';

export class EventTimetableSlotDto {
  @IsMongoId() classId: string;
  @IsString() @IsNotEmpty() @MaxLength(50) className: string;
  @IsString() @IsNotEmpty() @MaxLength(20) section: string;
  @IsMongoId() academicYearId: string;
  @IsIn(['regular', 'morning_coaching', 'evening_coaching']) sessionType: string;
  @IsMongoId() subjectId: string;
  @IsString() @IsNotEmpty() @MaxLength(80) subjectName: string;
  @IsMongoId() periodId: string;
  @IsInt() @Min(1) @Max(20) periodNumber: number;
  @IsIn(['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']) dayOfWeek: string;
  @IsString() startTime: string;
  @IsString() endTime: string;
}

export class CreateEventDto {
  @IsString() @IsNotEmpty() @MaxLength(120) name: string;
  @IsOptional() @IsString() @MaxLength(1000) description?: string;
  @IsIn(['classroom', 'house', 'group', 'teacher', 'school', 'inter_school']) type: string;
  @IsString() @IsNotEmpty() @MaxLength(80) subject: string;
  @IsString() @IsNotEmpty() @MaxLength(40) classRange: string;
  @IsOptional() @IsString() @MaxLength(80) competitionCategory?: string;
  @IsOptional() @IsMongoId() academicYearId?: string;
  @IsOptional() @ValidateNested() @Type(() => EventTimetableSlotDto) timetableSlot?: EventTimetableSlotDto;
  @IsIn(['easy', 'medium', 'hard', 'mixed']) difficulty: string;
  @IsInt() @Min(1) @Max(200) questionCount: number;
  @IsDateString() scheduledAt: string;
  @IsOptional() @IsInt() @Min(0) capacity?: number;
  @IsInt() @Min(1) @Max(50) groupCount: number;
  @IsInt() @Min(1) @Max(30) membersPerGroup: number;
  @IsOptional() @IsIn(['select_existing', 'create_new', 'configure_later'])
  groupSetupMode?: 'select_existing' | 'create_new' | 'configure_later';
  @IsOptional() @IsArray() @IsMongoId({ each: true }) groupIds?: string[];
  @IsOptional() @IsArray() @IsMongoId({ each: true }) houseIds?: string[];
  @IsOptional() @IsArray() @IsString({ each: true }) @MaxLength(100, { each: true }) newGroupNames?: string[];
  @IsOptional() @IsArray() @IsMongoId({ each: true }) organizerIds?: string[];
}

export class UpdateEventDto {
  @IsOptional() @IsString() @IsNotEmpty() @MaxLength(120) name?: string;
  @IsOptional() @IsString() @MaxLength(1000) description?: string;
  @IsOptional() @IsIn(['classroom', 'house', 'group', 'teacher', 'school', 'inter_school']) type?: string;
  @IsOptional() @IsString() @MaxLength(80) subject?: string;
  @IsOptional() @IsString() @MaxLength(40) classRange?: string;
  @IsOptional() @IsString() @MaxLength(80) competitionCategory?: string;
  @IsOptional() @IsMongoId() academicYearId?: string;
  @IsOptional() @IsIn(['easy', 'medium', 'hard', 'mixed']) difficulty?: string;
  @IsOptional() @IsInt() @Min(1) @Max(200) questionCount?: number;
  @IsOptional() @IsDateString() scheduledAt?: string;
  @IsOptional() @IsInt() @Min(0) capacity?: number;
  @IsOptional() @IsInt() @Min(1) @Max(50) groupCount?: number;
  @IsOptional() @IsInt() @Min(1) @Max(30) membersPerGroup?: number;
  @IsOptional() @IsIn(['select_existing', 'create_new', 'configure_later'])
  groupSetupMode?: 'select_existing' | 'create_new' | 'configure_later';
  @IsOptional() @IsArray() @IsMongoId({ each: true }) groupIds?: string[];
  @IsOptional() @IsArray() @IsMongoId({ each: true }) houseIds?: string[];
  @IsOptional() @IsArray() @IsString({ each: true }) newGroupNames?: string[];
  @IsOptional() @IsBoolean() applicationsOpen?: boolean;
  @IsOptional() @IsIn(['draft', 'upcoming', 'live', 'completed', 'cancelled']) status?: string;
  @IsOptional() @IsArray() @IsMongoId({ each: true }) organizerIds?: string[];
}

export class EventRoundDto {
  @IsString() @IsNotEmpty() @MaxLength(80) name: string;
  @IsOptional() @IsDateString() scheduledAt?: string;
  @IsOptional() @IsMongoId() quizId?: string;
}

export class UpdateEventRoundDto {
  @IsOptional() @IsIn(['scheduled', 'live', 'completed']) status?: string;
  @IsOptional() @IsDateString() scheduledAt?: string;
  @IsOptional() @IsMongoId() quizId?: string;
}

export class EventParticipantDto {
  @IsString() @IsNotEmpty() @MaxLength(120) name: string;
  @IsIn(['student', 'house', 'group', 'teacher', 'school']) type: string;
  @ValidateIf((dto: EventParticipantDto) => dto.type === 'student') @IsMongoId() studentId?: string;
  @ValidateIf((dto: EventParticipantDto) => dto.type === 'house') @IsMongoId() houseId?: string;
  @IsOptional() @ValidateNested() @Type(() => EventTimetableSlotDto) timetableSlot?: EventTimetableSlotDto;
}

export class EventScoreDto {
  @IsInt() @Min(0) score: number;
}

export class EventParticipantStatusDto {
  @IsOptional() @IsIn(['registered', 'selected', 'withdrawn']) status?: string;
  @IsOptional() @IsBoolean() isCaptain?: boolean;
  @IsOptional() @IsInt() @Min(1) groupNumber?: number;
}
