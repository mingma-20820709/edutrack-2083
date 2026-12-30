import { IsIn, IsInt, IsMongoId, IsNotEmpty, IsObject, IsOptional, IsString, Max, Min } from 'class-validator';

export class CreateCdcStructureDto {
  @IsMongoId() sourceId: string;
  @IsString() @IsNotEmpty() sourceCode: string;
  @IsString() @IsNotEmpty() sourceVersion: string;
  @IsIn(['ECED', 'BASIC', 'SECONDARY']) educationLevel: string;
  @IsInt() @Min(0) @Max(12) grade: number;
  @IsString() @IsNotEmpty() code: string;
  @IsString() @IsNotEmpty() title: string;
  @IsOptional() @IsString() titleNe?: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsString() descriptionNe?: string;
  @IsOptional() @IsString() parentCode?: string;
  @IsOptional() @IsString() subjectCode?: string;
  @IsOptional() @IsInt() @Min(1) order?: number;
  @IsObject() sourceLocation: { page?: number; section?: string; table?: string; note?: string };
}

export class UpdateCdcStructureDto {
  @IsOptional() @IsString() @IsNotEmpty() title?: string;
  @IsOptional() @IsString() titleNe?: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsString() descriptionNe?: string;
  @IsOptional() @IsString() parentCode?: string;
  @IsOptional() @IsString() subjectCode?: string;
  @IsOptional() @IsInt() @Min(1) order?: number;
  @IsOptional() @IsObject() sourceLocation?: { page?: number; section?: string; table?: string; note?: string };
  @IsOptional() @IsIn(['pending_review', 'document_verified', 'official_listing_only']) verificationStatus?: string;
}
