import { Type } from 'class-transformer';
import {
  IsArray, IsDateString, IsEnum, IsMongoId, IsOptional, IsString,
  MaxLength, MinLength,
} from 'class-validator';
import {
  EVENT_ACTIVITY_TYPES, EVENT_RECORD_STATUSES,
  type EventActivityType, type EventRecordStatus,
} from '../schemas/school-event.schema.js';

export class CreateSchoolEventDto {
  @IsString() @MinLength(2) @MaxLength(160) title: string;
  @IsOptional() @IsString() @MaxLength(2000) description?: string;
  @IsEnum(EVENT_ACTIVITY_TYPES) activityType: EventActivityType;
  @IsString() @MinLength(2) @MaxLength(80) moduleKey: string;
  @IsOptional() @IsMongoId() moduleRecordId?: string;
  @IsOptional() @IsMongoId() academicYearId?: string;
  @IsOptional() @IsString() @MaxLength(180) venue?: string;
  @IsDateString() startsAt: string;
  @IsOptional() @IsDateString() endsAt?: string;
  @IsOptional() @IsEnum(EVENT_RECORD_STATUSES) status?: EventRecordStatus;
  @IsOptional() @IsArray() @IsMongoId({ each: true }) organizerIds?: string[];
  @IsOptional() @IsArray() @IsString({ each: true }) tags?: string[];
}

export class ListSchoolEventsQueryDto {
  @IsOptional() @IsEnum(EVENT_ACTIVITY_TYPES) activityType?: EventActivityType;
  @IsOptional() @IsEnum(EVENT_RECORD_STATUSES) status?: EventRecordStatus;
  @IsOptional() @IsMongoId() academicYearId?: string;
}
