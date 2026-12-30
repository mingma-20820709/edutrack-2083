import { IsArray, IsIn, IsInt, IsMongoId, IsNotEmpty, IsObject, IsOptional, IsString, Max, Min } from 'class-validator';

const levels = ['ECED', 'BASIC', 'SECONDARY'];

export class CreateLearningOutcomeDto {
  @IsString() @IsNotEmpty() outcomeCode: string;
  @IsMongoId() sourceId: string;
  @IsString() @IsNotEmpty() sourceCode: string;
  @IsString() @IsNotEmpty() sourceVersion: string;
  @IsInt() @Min(0) @Max(12) grade: number;
  @IsIn(levels) educationLevel: string;
  @IsString() @IsNotEmpty() subjectCode: string;
  @IsString() @IsNotEmpty() subjectName: string;
  @IsString() @IsNotEmpty() indicator: string;
  @IsOptional() @IsString() outcomeText?: string;
  @IsOptional() @IsString() outcomeTextNe?: string;
  @IsOptional() @IsString() unitTitle?: string;
  @IsOptional() @IsString() themeTitle?: string;
  @IsOptional() @IsString() skillArea?: string;
  @IsOptional() @IsArray() suggestedAssessmentTasks?: string[];
  @IsOptional() @IsArray() suggestedAssessmentTools?: string[];
  @IsObject() sourceLocation: { pdfPage?: number; printedPage?: number; section?: string };
}

export class UpdateLearningOutcomeDto {
  @IsOptional() @IsString() @IsNotEmpty() subjectName?: string;
  @IsOptional() @IsString() outcomeText?: string;
  @IsOptional() @IsString() outcomeTextNe?: string;
  @IsOptional() @IsString() unitTitle?: string;
  @IsOptional() @IsString() themeTitle?: string;
  @IsOptional() @IsString() skillArea?: string;
  @IsOptional() @IsString() @IsNotEmpty() indicator?: string;
  @IsOptional() @IsArray() suggestedAssessmentTasks?: string[];
  @IsOptional() @IsArray() suggestedAssessmentTools?: string[];
  @IsOptional() @IsObject() sourceLocation?: { pdfPage?: number; printedPage?: number; section?: string };
}

export class CreateLearningIndicatorDto {
  @IsMongoId() outcomeId: string;
  @IsString() @IsNotEmpty() indicatorCode: string;
  @IsInt() @Min(1) order: number;
  @IsString() @IsNotEmpty() statement: string;
  @IsOptional() @IsString() statementNe?: string;
  @IsObject() sourceLocation: { pdfPage?: number; printedPage?: number; section?: string; table?: string };
}

export class UpdateLearningIndicatorDto {
  @IsOptional() @IsInt() @Min(1) order?: number;
  @IsOptional() @IsString() @IsNotEmpty() statement?: string;
  @IsOptional() @IsString() statementNe?: string;
  @IsOptional() @IsObject() sourceLocation?: { pdfPage?: number; printedPage?: number; section?: string; table?: string };
  @IsOptional() @IsIn(['pending_review', 'document_verified', 'official_listing_only']) verificationStatus?: string;
}
