import { Type } from 'class-transformer';
import { QuestionAssessmentCriterion, QuestionAssessmentMode, QuestionDifficulty, QuestionType } from '../../questions/schemas/question.schema.js';
import { AcademicSessionType } from '../../academic-management/schemas/period.schema.js';
import { TimetableDay } from '../../academic-management/schemas/timetable.schema.js';
import {
  ArrayMaxSize, ArrayMinSize, IsArray, IsBoolean, IsDateString,
  IsEnum, IsInt, IsMongoId, IsNotEmpty, IsOptional, IsString, Max,
  MaxLength, Min, ValidateNested,
} from 'class-validator';

export class ManualAssignmentQuestionDto {
  @IsEnum(QuestionType)
  questionType: QuestionType;

  @IsString()
  @IsNotEmpty()
  @MaxLength(4000)
  questionText: string;

  @IsOptional()
  @IsString()
  @MaxLength(8000)
  questionLatex?: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(1000)
  marks: number;

  @IsOptional()
  @IsEnum(QuestionDifficulty)
  difficulty?: QuestionDifficulty;

  @IsOptional()
  @IsEnum(QuestionAssessmentMode)
  assessmentMode?: QuestionAssessmentMode;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(13)
  @IsEnum(QuestionAssessmentCriterion, { each: true })
  assessmentCriteria?: QuestionAssessmentCriterion[];
}

export class CreateAssignmentDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(180)
  title: string;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  instructions?: string;

  @IsMongoId()
  classId: string;

  @IsMongoId()
  subjectId: string;

  @IsOptional()
  @IsMongoId()
  topicId?: string;

  @IsOptional()
  @IsMongoId()
  supportWeaknessId?: string;

  @IsOptional()
  @IsMongoId()
  supportInterventionId?: string;

  @IsMongoId()
  periodId: string;

  @IsEnum(AcademicSessionType)
  sessionType: AcademicSessionType;

  @IsEnum(TimetableDay)
  dayOfWeek: TimetableDay;

  @IsMongoId()
  academicYearId: string;

  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  @IsMongoId({ each: true })
  questionIds?: string[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => ManualAssignmentQuestionDto)
  manualQuestions?: ManualAssignmentQuestionDto[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(500)
  @IsMongoId({ each: true })
  studentIds?: string[];

  @IsOptional()
  @IsDateString()
  assignedAt?: string;

  @IsOptional()
  @IsBoolean()
  allowLateSubmission?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(10)
  maxAttempts?: number;
}
