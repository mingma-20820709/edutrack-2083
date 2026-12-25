import { Type } from 'class-transformer';
import {
  EVENT_ANSWER_MODES,
  EVENT_QUESTION_CATEGORY_MODES,
  EVENT_ROTATION_TYPES,
  EVENT_PARTICIPATION_MODES,
  EVENT_QUESTION_FORMATS,
  EVENT_ROUND_FORMATS,
  EVENT_SCOPES,
  EVENT_TEAM_MECHANICS,
  EVENT_SELECTION_METHODS,
  type EventAnswerMode,
  type EventQuestionCategoryMode,
  type EventRotationType,
  type EventParticipationMode,
  type EventQuestionFormat,
  type EventRoundFormat,
  type EventScope,
  type EventTeamMechanic,
  type EventSelectionMethod,
} from '../schemas/event.schema.js';
import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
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
  @IsOptional() @IsEnum(EVENT_SCOPES) scope?: EventScope;
  @IsOptional() @IsEnum(EVENT_PARTICIPATION_MODES) participationMode?: EventParticipationMode;
  @IsOptional() @IsEnum(EVENT_ROTATION_TYPES) rotationType?: EventRotationType;
  @IsOptional() @IsArray() @IsMongoId({ each: true }) classIds?: string[];
  @IsOptional() @IsArray() @IsMongoId({ each: true }) subjectIds?: string[];
  @IsOptional() @IsString() @MaxLength(40) levelRange?: string;
  @IsString() @IsNotEmpty() @MaxLength(80) subject: string;
  @IsString() @IsNotEmpty() @MaxLength(40) classRange: string;
  @IsOptional() @IsString() @MaxLength(80) competitionCategory?: string;
  @IsOptional() @IsArray() @IsString({ each: true }) competitionCategories?: string[];
  @IsOptional() @IsMongoId() academicYearId?: string;
  @IsOptional() @ValidateNested() @Type(() => EventTimetableSlotDto) timetableSlot?: EventTimetableSlotDto;
  @IsIn(['easy', 'medium', 'hard', 'mixed']) difficulty: string;
  @IsInt() @Min(1) @Max(200) questionCount: number;
  @IsIn(['direct_final', 'with_selection']) competitionPath: 'direct_final' | 'with_selection';
  @IsDateString() scheduledAt: string;
  @IsOptional() @IsDateString() selectionScheduledAt?: string;
  @IsOptional() @IsInt() @Min(1) @Max(200) selectionQuestionCount?: number;
  @IsOptional() @IsInt() @Min(1) @Max(300) selectionDurationMinutes?: number;
  @IsOptional() @IsInt() @Min(1) @Max(1000) selectionTotalMarks?: number;
  @IsOptional() @IsInt() @Min(0) @Max(1000) selectionPassMarks?: number;
  @IsOptional() @IsEnum(EVENT_SELECTION_METHODS) selectionMethod?: EventSelectionMethod;
  @IsOptional() @IsInt() @Min(0) @Max(500) capacity?: number;
  @IsOptional() @IsInt() @Min(1) @Max(50) groupCount?: number;
  @IsOptional() @IsInt() @Min(1) @Max(30) membersPerGroup?: number;
  @IsOptional() @IsInt() @Min(1) @Max(30) membersPerHouse?: number;
  @IsOptional() @IsArray() @IsMongoId({ each: true }) houseIds?: string[];
  @IsOptional() @IsArray() @IsMongoId({ each: true }) groupIds?: string[];
  @IsOptional() @IsBoolean() configureGroupsLater?: boolean;
  @IsOptional() @IsArray() @IsMongoId({ each: true }) organizerIds?: string[];
}

export class UpdateEventDto {
  @IsOptional() @IsString() @IsNotEmpty() @MaxLength(120) name?: string;
  @IsOptional() @IsString() @MaxLength(1000) description?: string;
  @IsOptional() @IsIn(['classroom', 'house', 'group', 'teacher', 'school', 'inter_school']) type?: string;
  @IsOptional() @IsEnum(EVENT_SCOPES) scope?: EventScope;
  @IsOptional() @IsEnum(EVENT_PARTICIPATION_MODES) participationMode?: EventParticipationMode;
  @IsOptional() @IsEnum(EVENT_ROTATION_TYPES) rotationType?: EventRotationType;
  @IsOptional() @IsArray() @IsMongoId({ each: true }) classIds?: string[];
  @IsOptional() @IsArray() @IsMongoId({ each: true }) subjectIds?: string[];
  @IsOptional() @IsString() @MaxLength(40) levelRange?: string;
  @IsOptional() @IsString() @MaxLength(80) subject?: string;
  @IsOptional() @IsString() @MaxLength(40) classRange?: string;
  @IsOptional() @IsString() @MaxLength(80) competitionCategory?: string;
  @IsOptional() @IsArray() @IsString({ each: true }) competitionCategories?: string[];
  @IsOptional() @IsMongoId() academicYearId?: string;
  @IsOptional() @IsIn(['easy', 'medium', 'hard', 'mixed']) difficulty?: string;
  @IsOptional() @IsInt() @Min(1) @Max(200) questionCount?: number;
  @IsOptional() @IsDateString() scheduledAt?: string;
  @IsOptional() @IsDateString() selectionScheduledAt?: string;
  @IsOptional() @IsInt() @Min(1) @Max(200) selectionQuestionCount?: number;
  @IsOptional() @IsInt() @Min(1) @Max(300) selectionDurationMinutes?: number;
  @IsOptional() @IsInt() @Min(1) @Max(1000) selectionTotalMarks?: number;
  @IsOptional() @IsInt() @Min(0) @Max(1000) selectionPassMarks?: number;
  @IsOptional() @IsEnum(EVENT_SELECTION_METHODS) selectionMethod?: EventSelectionMethod;
  @IsOptional() @IsInt() @Min(0) capacity?: number;
  @IsOptional() @IsInt() @Min(1) @Max(50) groupCount?: number;
  @IsOptional() @IsInt() @Min(1) @Max(30) membersPerGroup?: number;
  @IsOptional() @IsInt() @Min(1) @Max(30) membersPerHouse?: number;
  @IsOptional() @IsArray() @IsMongoId({ each: true }) houseIds?: string[];
  @IsOptional() @IsArray() @IsMongoId({ each: true }) groupIds?: string[];
  @IsOptional() @IsBoolean() configureGroupsLater?: boolean;
  @IsOptional() @IsBoolean() applicationsOpen?: boolean;
  @IsOptional() @IsIn(['draft', 'upcoming', 'live', 'completed', 'cancelled']) status?: string;
  @IsOptional() @IsArray() @IsMongoId({ each: true }) organizerIds?: string[];
}

export class LinkSelectionQuizDto {
  @IsMongoId() quizId: string;
}

export class EventRoundDto {
  @IsString() @IsNotEmpty() @MaxLength(80) name: string;
  @IsOptional() @IsEnum(EVENT_ROUND_FORMATS) format?: EventRoundFormat;
  @IsOptional() @IsEnum(EVENT_QUESTION_FORMATS) questionFormat?: EventQuestionFormat;
  @IsOptional() @IsEnum(EVENT_ANSWER_MODES) answerMode?: EventAnswerMode;
  @IsOptional() @IsEnum(EVENT_QUESTION_CATEGORY_MODES) questionCategoryMode?: EventQuestionCategoryMode;
  @IsOptional() @IsArray() @IsString({ each: true }) questionCategories?: string[];
  @IsOptional() @IsArray() @IsString({ each: true }) questionTopics?: string[];
  @IsOptional() @IsArray() @IsEnum(EVENT_TEAM_MECHANICS, { each: true }) teamMechanics?: EventTeamMechanic[];
  @IsOptional() @IsInt() @Min(1) @Max(3600) timeLimitSeconds?: number;
  @IsOptional() @IsInt() @Min(0) @Max(1000) correctPoints?: number;
  @IsOptional() @IsInt() @Min(0) @Max(1000) wrongPenalty?: number;
  @IsOptional() @IsInt() @Min(0) @Max(1000) timeBonusPoints?: number;
  @IsOptional() @IsBoolean() negativeMarkingEnabled?: boolean;
  @IsOptional() @IsBoolean() allowPass?: boolean;
  @IsOptional() @IsEnum(EVENT_ROTATION_TYPES) rotationType?: EventRotationType;
  @IsOptional() @IsInt() @Min(0) @Max(1000) passPoints?: number;
  @IsOptional() @IsInt() @Min(0) @Max(1000) noPassPoints?: number;
  @IsOptional() @IsBoolean() allowSteal?: boolean;
  @IsOptional() @IsInt() @Min(1) @Max(20) maxAttempts?: number;
  @IsOptional() @IsInt() @Min(0) @Max(200) questionCount?: number;
  @IsOptional() @IsDateString() scheduledAt?: string;
  @IsOptional() @IsMongoId() quizId?: string;
}

export class UpdateEventRoundDto {
  @IsOptional() @IsIn(['scheduled', 'live', 'completed']) status?: string;
  @IsOptional() @IsEnum(EVENT_ROUND_FORMATS) format?: EventRoundFormat;
  @IsOptional() @IsEnum(EVENT_QUESTION_FORMATS) questionFormat?: EventQuestionFormat;
  @IsOptional() @IsEnum(EVENT_ANSWER_MODES) answerMode?: EventAnswerMode;
  @IsOptional() @IsEnum(EVENT_QUESTION_CATEGORY_MODES) questionCategoryMode?: EventQuestionCategoryMode;
  @IsOptional() @IsArray() @IsString({ each: true }) questionCategories?: string[];
  @IsOptional() @IsArray() @IsString({ each: true }) questionTopics?: string[];
  @IsOptional() @IsArray() @IsEnum(EVENT_TEAM_MECHANICS, { each: true }) teamMechanics?: EventTeamMechanic[];
  @IsOptional() @IsInt() @Min(1) @Max(3600) timeLimitSeconds?: number;
  @IsOptional() @IsInt() @Min(0) @Max(1000) correctPoints?: number;
  @IsOptional() @IsInt() @Min(0) @Max(1000) wrongPenalty?: number;
  @IsOptional() @IsInt() @Min(0) @Max(1000) timeBonusPoints?: number;
  @IsOptional() @IsBoolean() negativeMarkingEnabled?: boolean;
  @IsOptional() @IsBoolean() allowPass?: boolean;
  @IsOptional() @IsBoolean() allowSteal?: boolean;
  @IsOptional() @IsInt() @Min(1) @Max(20) maxAttempts?: number;
  @IsOptional() @IsInt() @Min(0) @Max(200) questionCount?: number;
  @IsOptional() @IsDateString() scheduledAt?: string;
  @IsOptional() @IsMongoId() quizId?: string;
}

export class EventParticipantDto {
  @IsString() @IsNotEmpty() @MaxLength(120) name: string;
  @IsIn(['student', 'house', 'group', 'teacher', 'school']) type: string;
  @ValidateIf((dto: EventParticipantDto) => dto.type === 'student') @IsMongoId() studentId?: string;
  @ValidateIf((dto: EventParticipantDto) => dto.type === 'house') @IsMongoId() houseId?: string;
}

export class EventScoreDto {
  @IsInt() @Min(0) score: number;
}

export class EventParticipantStatusDto {
  @IsOptional() @IsIn(['registered', 'selected', 'withdrawn']) status?: string;
  @IsOptional() @IsBoolean() isCaptain?: boolean;
  @IsOptional() @IsBoolean() isViceCaptain?: boolean;
  @IsOptional() @ValidateIf((dto: EventParticipantStatusDto) => dto.groupNumber !== null) @IsInt() @Min(1) groupNumber?: number | null;
}
