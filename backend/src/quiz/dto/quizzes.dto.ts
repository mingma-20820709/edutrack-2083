import { Transform, Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsIn,
  IsMongoId,
  IsNotEmpty,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

import {
  QUIZ_ANSWER_MODES,
  QUIZ_QUESTION_CATEGORY_MODES,
  QUIZ_QUESTION_FORMATS,
  QUIZ_ROTATION_TYPES,
  QUIZ_ROUND_FORMATS,
  type QuizAnswerMode,
  type QuizQuestionCategoryMode,
  type QuizQuestionFormat,
  type QuizRotationType,
  type QuizRoundFormat,
  QUIZ_DELIVERY_MODES,
  QUIZ_PARTICIPATION_MODES,
  QUIZ_PROGRAMME_TYPES,
  QUIZ_PURPOSES,
  QUIZ_QUESTION_SOURCES,
  type QuizPurpose,
  QUIZ_STATUSES,
  type QuizDeliveryMode,
  type QuizParticipationMode,
  type QuizProgrammeType,
  type QuizStatus,
} from '../schemas/quiz.schema.js';
import { GK_DIFFICULTIES, GK_QUESTION_TYPES } from '../../gk/schemas/gk-question.schema.js';
import {
  QUESTION_CATEGORIES,
  QUESTION_TYPES,
  QUESTION_DIFFICULTIES,
  type QuestionCategory,
  type QuestionType,
  type QuestionDifficulty,
} from '../schemas/question.schema.js';

export class QuizQuestionConfigDto {
  @IsMongoId()
  questionId: string;

  @IsOptional()
  @IsNumber()
  @Min(0.25)
  @Max(100)
  marks?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(50)
  negativeMarks?: number;

  @IsOptional()
  @IsInt()
  @Min(5)
  @Max(3600)
  timeLimitSeconds?: number;
}

export class AutoPickQuestionsDto {
  @IsOptional() @IsString() subject?: string;
  @IsOptional() @IsString() classLevel?: string;
  @IsOptional() @IsEnum(QUESTION_DIFFICULTIES) difficulty?: QuestionDifficulty;
  @IsOptional() @IsEnum(QUESTION_CATEGORIES) category?: QuestionCategory;
  @IsOptional() @IsArray() @IsEnum(QUESTION_CATEGORIES, { each: true }) categories?: QuestionCategory[];
  @IsOptional() @IsArray() @IsString({ each: true }) topics?: string[];
  @IsOptional() @IsArray() @IsString({ each: true }) curriculumUnits?: string[];
  @IsOptional() @IsArray() @IsString({ each: true }) curriculumLessons?: string[];
  @IsOptional() @IsArray() @IsString({ each: true }) curriculumChapters?: string[];
  @IsOptional() @IsEnum(QUIZ_ROUND_FORMATS) roundFormat?: QuizRoundFormat;
  @IsOptional() @IsArray() @IsEnum(QUESTION_TYPES, { each: true }) types?: QuestionType[];
  @IsInt() @Min(1) @Max(100) count: number;
  @IsOptional() @IsBoolean() includeEventSpecific?: boolean;
  @IsOptional() @IsMongoId() eventId?: string;
  @IsOptional() @IsArray() @IsMongoId({ each: true }) excludeQuestionIds?: string[];
}

export class AutoPickGkQuestionsDto {
  @IsInt() @Min(1) @Max(100) count: number;
  @IsOptional() @IsArray() @IsMongoId({ each: true }) excludeQuestionIds?: string[];
  @IsOptional() @IsArray() @IsMongoId({ each: true }) categoryIds?: string[];
  @IsOptional() @IsArray() @IsMongoId({ each: true }) subcategoryIds?: string[];
  @IsOptional() @IsArray() @IsMongoId({ each: true }) subtopicIds?: string[];
  @IsOptional() @IsIn([...GK_DIFFICULTIES, 'mixed']) difficulty?: (typeof GK_DIFFICULTIES)[number] | 'mixed';
  @IsOptional() @IsArray() @IsEnum(GK_QUESTION_TYPES, { each: true }) types?: (typeof GK_QUESTION_TYPES)[number][];
}

export class QuizTimetableSlotDto {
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
  @IsString() @IsNotEmpty() startTime: string;
  @IsString() @IsNotEmpty() endTime: string;
}

export class CreateQuizDto {
  @IsOptional() @IsEnum(QUIZ_QUESTION_SOURCES) questionSource?: 'academic_bank' | 'shared_academic' | 'independent_gk';
  @IsString()
  @IsNotEmpty()
  @MaxLength(140)
  title: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;

  @IsEnum(QUIZ_PROGRAMME_TYPES)
  programmeType: QuizProgrammeType;

  @IsOptional() @IsEnum(QUIZ_PURPOSES) purpose?: QuizPurpose;

  @IsOptional()
  @IsEnum(QUIZ_PARTICIPATION_MODES)
  participationMode?: QuizParticipationMode;
  @IsOptional() @IsInt() @Min(1) @Max(30) noOfRounds?: number;
  @IsOptional() @IsInt() @Min(0) @Max(10000) participantCount?: number;
  @IsOptional() @IsInt() @Min(0) @Max(1000) groupCount?: number;
  @IsOptional() @IsInt() @Min(0) @Max(100) membersPerGroup?: number;
  @IsOptional() @IsInt() @Min(0) @Max(20) extraQuestionsPerRound?: number;
  @IsOptional() @IsString() @MaxLength(100) category?: string;
  @IsOptional() @IsArray() @IsString({ each: true }) topics?: string[];
  @IsOptional() @IsArray() @IsString({ each: true }) curriculumUnits?: string[];
  @IsOptional() @IsArray() @IsString({ each: true }) curriculumLessons?: string[];
  @IsOptional() @IsArray() @IsString({ each: true }) curriculumChapters?: string[];
  @IsOptional() @IsArray() @IsObject({ each: true }) curriculumDetails?: Array<{ unitTitle: string; unitOrder?: number; lessonTitle: string; topics: string[] }>;
  @IsOptional() @IsIn(['easy', 'medium', 'hard', 'mixed']) difficulty?: 'easy' | 'medium' | 'hard' | 'mixed';
  @IsOptional() @IsInt() @Min(5) @Max(3600) regularQuestionSeconds?: number;
  @IsOptional() @IsInt() @Min(5) @Max(3600) passQuestionSeconds?: number;
  @IsOptional() @IsInt() @Min(5) @Max(3600) audienceAnswerSeconds?: number;
  @IsOptional() @IsDateString() selectionDate?: string;
  @IsOptional() @IsDateString() finalCompetitionDate?: string;

  @IsOptional() @IsEnum(QUIZ_ROTATION_TYPES) rotationType?: QuizRotationType;
  @IsOptional() @IsEnum(QUIZ_ROUND_FORMATS) roundFormat?: QuizRoundFormat;
  @IsOptional() @IsEnum(QUIZ_QUESTION_FORMATS) questionFormat?: QuizQuestionFormat;
  @IsOptional() @IsEnum(QUIZ_ANSWER_MODES) answerMode?: QuizAnswerMode;
  @IsOptional() @IsInt() @Min(0) @Max(1000) correctPoints?: number;
  @IsOptional() @IsInt() @Min(0) @Max(1000) passPoints?: number;
  @IsOptional() @IsBoolean() allowPass?: boolean;
  @IsOptional() @IsInt() @Min(0) @Max(50) maxPassesPerQuestion?: number;
  @IsOptional() @IsInt() @Min(1) @Max(100) roundQuestionLimit?: number;
  @IsOptional() @IsInt() @Min(5) @Max(3600) roundTimeLimitSeconds?: number;
  @IsOptional() @IsEnum(QUIZ_QUESTION_CATEGORY_MODES) questionCategoryMode?: QuizQuestionCategoryMode;
  @IsOptional() @IsArray() @IsEnum(QUESTION_CATEGORIES, { each: true }) questionCategories?: QuestionCategory[];

  @IsOptional() @IsString() @MaxLength(80) subject?: string;
  @IsOptional() @IsMongoId() subjectId?: string;
  @IsOptional() @IsMongoId() academicYearId?: string;
  @IsOptional() @IsMongoId() classId?: string;
  @IsOptional() @IsString() @MaxLength(60) className?: string;
  @IsOptional() @IsString() @MaxLength(20) section?: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => QuizTimetableSlotDto)
  timetableSlot?: QuizTimetableSlotDto;

  @IsOptional() @IsBoolean() adminException?: boolean;

  @IsOptional() @IsMongoId() eventId?: string;
  @IsOptional() @IsInt() @Min(0) roundIndex?: number;
  @IsOptional() @IsString() @MaxLength(80) roundName?: string;

  @IsOptional() @IsArray() @IsMongoId({ each: true }) studentIds?: string[];
  @IsOptional() @IsArray() @IsMongoId({ each: true }) houseIds?: string[];
  @IsOptional() @IsArray() @IsMongoId({ each: true }) groupIds?: string[];
  @IsOptional() @IsArray() @IsMongoId({ each: true }) organizerIds?: string[];

  @IsOptional() @IsInt() @Min(1) @Max(300) durationMinutes?: number;
  @IsOptional() @IsInt() @Min(5) @Max(600) perQuestionSeconds?: number;
  @IsOptional() @IsNumber() @Min(0) passingMarks?: number;
  @IsOptional() @IsBoolean() negativeMarkingEnabled?: boolean;
  @IsOptional() @IsBoolean() shuffleQuestions?: boolean;
  @IsOptional() @IsBoolean() shuffleOptions?: boolean;
  @IsOptional() @IsBoolean() showLeaderboardLive?: boolean;
  @IsOptional() @IsEnum(QUIZ_DELIVERY_MODES) liveDeliveryMode?: QuizDeliveryMode;

  @IsOptional() @IsDateString() scheduledAt?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => QuizQuestionConfigDto)
  questions?: QuizQuestionConfigDto[];

  @IsOptional()
  @ValidateNested()
  @Type(() => AutoPickQuestionsDto)
  autoPick?: AutoPickQuestionsDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => AutoPickGkQuestionsDto)
  autoPickGk?: AutoPickGkQuestionsDto;
}

export class UpdateQuizDto {
  @IsOptional() @IsString() @IsNotEmpty() @MaxLength(140) title?: string;
  @IsOptional() @IsString() @MaxLength(1000) description?: string;
  @IsOptional() @IsEnum(QUIZ_PARTICIPATION_MODES) participationMode?: QuizParticipationMode;
  @IsOptional() @IsEnum(QUIZ_QUESTION_SOURCES) questionSource?: 'academic_bank' | 'shared_academic' | 'independent_gk';
  @IsOptional() @IsEnum(QUIZ_PURPOSES) purpose?: QuizPurpose;
  @IsOptional() @IsInt() @Min(1) @Max(30) noOfRounds?: number;
  @IsOptional() @IsInt() @Min(0) @Max(10000) participantCount?: number;
  @IsOptional() @IsInt() @Min(0) @Max(1000) groupCount?: number;
  @IsOptional() @IsInt() @Min(0) @Max(100) membersPerGroup?: number;
  @IsOptional() @IsInt() @Min(0) @Max(20) extraQuestionsPerRound?: number;
  @IsOptional() @IsDateString() selectionDate?: string;
  @IsOptional() @IsDateString() finalCompetitionDate?: string;
  @IsOptional() @IsArray() @IsString({ each: true }) topics?: string[];
  @IsOptional() @IsArray() @IsString({ each: true }) curriculumUnits?: string[];
  @IsOptional() @IsArray() @IsString({ each: true }) curriculumLessons?: string[];
  @IsOptional() @IsArray() @IsString({ each: true }) curriculumChapters?: string[];
  @IsOptional() @IsArray() @IsObject({ each: true }) curriculumDetails?: Array<{ unitTitle: string; unitOrder?: number; lessonTitle: string; topics: string[] }>;
  @IsOptional() @IsEnum(QUIZ_ROTATION_TYPES) rotationType?: QuizRotationType;
  @IsOptional() @IsEnum(QUIZ_ROUND_FORMATS) roundFormat?: QuizRoundFormat;
  @IsOptional() @IsEnum(QUIZ_QUESTION_FORMATS) questionFormat?: QuizQuestionFormat;
  @IsOptional() @IsEnum(QUIZ_ANSWER_MODES) answerMode?: QuizAnswerMode;
  @IsOptional() @IsInt() @Min(0) @Max(1000) correctPoints?: number;
  @IsOptional() @IsInt() @Min(0) @Max(1000) passPoints?: number;
  @IsOptional() @IsBoolean() allowPass?: boolean;
  @IsOptional() @IsInt() @Min(0) @Max(50) maxPassesPerQuestion?: number;
  @IsOptional() @IsInt() @Min(1) @Max(100) roundQuestionLimit?: number;
  @IsOptional() @IsInt() @Min(5) @Max(3600) roundTimeLimitSeconds?: number;
  @IsOptional() @IsEnum(QUIZ_QUESTION_CATEGORY_MODES) questionCategoryMode?: QuizQuestionCategoryMode;
  @IsOptional() @IsArray() @IsEnum(QUESTION_CATEGORIES, { each: true }) questionCategories?: QuestionCategory[];
  @IsOptional() @IsString() @MaxLength(80) subject?: string;
  @IsOptional() @IsMongoId() classId?: string;
  @IsOptional() @IsString() @MaxLength(60) className?: string;
  @IsOptional() @IsString() @MaxLength(20) section?: string;
  @IsOptional() @IsBoolean() adminException?: boolean;
  @IsOptional() @IsMongoId() eventId?: string;
  @IsOptional() @IsInt() @Min(0) roundIndex?: number;
  @IsOptional() @IsString() @MaxLength(80) roundName?: string;
  @IsOptional() @IsArray() @IsMongoId({ each: true }) houseIds?: string[];
  @IsOptional() @IsArray() @IsMongoId({ each: true }) groupIds?: string[];
  @IsOptional() @IsArray() @IsMongoId({ each: true }) candidateStudentIds?: string[];
  @IsOptional() @IsArray() @IsMongoId({ each: true }) organizerIds?: string[];
  @IsOptional() @IsInt() @Min(1) @Max(300) durationMinutes?: number;
  @IsOptional() @IsInt() @Min(5) @Max(600) perQuestionSeconds?: number;
  @IsOptional() @IsNumber() @Min(0) passingMarks?: number;
  @IsOptional() @IsBoolean() negativeMarkingEnabled?: boolean;
  @IsOptional() @IsBoolean() shuffleQuestions?: boolean;
  @IsOptional() @IsBoolean() shuffleOptions?: boolean;
  @IsOptional() @IsBoolean() showLeaderboardLive?: boolean;
  @IsOptional() @IsEnum(QUIZ_DELIVERY_MODES) liveDeliveryMode?: QuizDeliveryMode;
  @IsOptional() @IsDateString() scheduledAt?: string;
  @IsOptional() @IsEnum(QUIZ_STATUSES) status?: QuizStatus;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => QuizQuestionConfigDto)
  questions?: QuizQuestionConfigDto[];
}

export class QueryQuizzesDto {
  @IsOptional() @IsEnum(QUIZ_PROGRAMME_TYPES) programmeType?: QuizProgrammeType;
  @IsOptional() @IsEnum(QUIZ_STATUSES) status?: QuizStatus;
  @IsOptional() @IsMongoId() classId?: string;
  @IsOptional() @IsMongoId() eventId?: string;
  @IsOptional() @IsString() subject?: string;
  @IsOptional() @IsString() search?: string;
  @IsOptional() @Transform(({ value }) => value === true || value === 'true') @IsBoolean() archived?: boolean;

  @IsOptional()
  @Transform(({ value }) => parseInt(String(value), 10))
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Transform(({ value }) => parseInt(String(value), 10))
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
}

export class ApproveQuizDto {
  @IsEnum(['approved', 'rejected', 'pending'])
  approvalStatus: 'approved' | 'rejected' | 'pending';
}

export class JoinQuizDto {
  @IsOptional() @IsString() @MaxLength(12) pin?: string;
  @IsOptional() @IsEnum(['student', 'house', 'group', 'team']) participantType?: 'student' | 'house' | 'group' | 'team';
  @IsOptional() @IsMongoId() studentId?: string;
  @IsOptional() @IsMongoId() houseId?: string;
  @IsOptional() @IsMongoId() groupId?: string;
  @IsOptional() @IsString() @MaxLength(140) participantName?: string;
}

export class SubmitAnswerDto {
  @IsOptional() @IsMongoId() attemptId?: string;
  @IsMongoId() questionId: string;
  @IsOptional() @IsString() @MaxLength(2000) answer?: string;
  @IsOptional() @IsArray() @IsString({ each: true }) selectedOptions?: string[];
  @IsOptional() @IsNumber() @Min(0) timeTakenSeconds?: number;
  // Only quiz hosts may pass a team question to the next participant.
  @IsOptional() @IsBoolean() passed?: boolean;
}

export class FinishAttemptDto {
  @IsOptional() @IsMongoId() attemptId?: string;
}

export class GradeAnswerItemDto {
  @IsMongoId() questionId: string;
  @IsNumber() @Min(-50) @Max(100) marksAwarded: number;
  @IsOptional() @IsBoolean() isCorrect?: boolean;
  @IsOptional() @IsString() @MaxLength(300) feedback?: string;
}

export class GradeAttemptDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => GradeAnswerItemDto)
  grades: GradeAnswerItemDto[];
}


export class SubmitAudienceAnswerDto {
  @IsString() @MaxLength(1000) answer: string;
  @IsBoolean() isCorrect: boolean;
}
