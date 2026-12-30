import { Type } from 'class-transformer';
import { PartialType } from '@nestjs/swagger';
import { ArrayMaxSize, IsArray, IsBoolean, IsDate, IsEnum, IsMongoId, IsNotEmpty, IsNumber, IsOptional, IsString, IsUrl, MaxLength, ValidateNested } from 'class-validator';
import { GK_ATTRIBUTE_SEMANTIC_TYPES, GK_ATTRIBUTE_TYPES, GK_KNOWLEDGE_SCOPES, GK_KNOWLEDGE_STATUSES, GK_VERIFICATION_STATES } from '../schemas/gk-knowledge-record.schema.js';

export class GkKnowledgeAttributeDto {
  @IsString() @IsNotEmpty() @MaxLength(80) key: string;
  @IsEnum(GK_ATTRIBUTE_TYPES) valueType: typeof GK_ATTRIBUTE_TYPES[number];
  @IsOptional() @IsEnum(GK_ATTRIBUTE_SEMANTIC_TYPES) semanticType?: typeof GK_ATTRIBUTE_SEMANTIC_TYPES[number];
  @IsOptional() @IsString() @MaxLength(3000) textValue?: string;
  @IsOptional() @Type(() => Number) @IsNumber() numberValue?: number;
  @IsOptional() @Type(() => Date) @IsDate() dateValue?: Date;
  @IsOptional() @Type(() => Date) @IsDate() dateRangeStart?: Date;
  @IsOptional() @Type(() => Date) @IsDate() dateRangeEnd?: Date;
  @IsOptional() @IsString() @MaxLength(300) locationName?: string;
  @IsOptional() @IsString() @MaxLength(300) locationAddress?: string;
  @IsOptional() @IsString() @MaxLength(120) locationCountry?: string;
  @IsOptional() @Type(() => Number) @IsNumber() latitude?: number;
  @IsOptional() @Type(() => Number) @IsNumber() longitude?: number;
  @IsOptional() @IsBoolean() booleanValue?: boolean;
  @IsOptional() @IsMongoId() recordValue?: string;
  @IsOptional() @IsString() @MaxLength(300) displayValue?: string;
  @IsOptional() @IsString() @MaxLength(300) displayValueNepali?: string;
}
export class GkKnowledgeRelationshipDto {
  @IsString() @IsNotEmpty() @MaxLength(80) relationType: string;
  @IsMongoId() targetRecordId: string;
  @IsOptional() @Type(() => Date) @IsDate() validFrom?: Date;
  @IsOptional() @Type(() => Date) @IsDate() validUntil?: Date;
  @IsOptional() @IsString() @MaxLength(500) note?: string;
}
export class GkKnowledgeSourceDto {
  @IsString() @IsNotEmpty() @MaxLength(200) name: string;
  @IsOptional() @IsString() @IsUrl({ protocols: ['http', 'https'], require_protocol: true }) @MaxLength(1500) url?: string;
  @IsOptional() @Type(() => Date) @IsDate() publishedAt?: Date;
  @IsOptional() @IsString() @MaxLength(1000) locator?: string;
}
export class GkKnowledgeMeasurementDto {
  @IsString() @IsNotEmpty() @MaxLength(80) metric: string;
  @Type(() => Number) @IsNumber() value: number;
  @IsString() @IsNotEmpty() @MaxLength(40) unit: string;
  @IsOptional() @Type(() => Number) @IsNumber() normalizedValue?: number;
  @IsOptional() @IsString() @MaxLength(40) normalizedUnit?: string;
  @IsOptional() @IsString() @MaxLength(500) measurementMethod?: string;
  @IsOptional() @IsString() @MaxLength(1000) measurementContext?: string;
  @IsOptional() @Type(() => Date) @IsDate() referenceDate?: Date;
}

export class GkKnowledgeGeographicScopeDto {
  @IsOptional() @IsMongoId() continentEntityId?: string;
  @IsOptional() @IsMongoId() countryEntityId?: string;
  @IsOptional() @IsMongoId() administrativeAreaEntityId?: string;
  @IsOptional() @IsMongoId() locationEntityId?: string;
}

export class CreateGkKnowledgeRecordDto {
  @IsEnum(GK_KNOWLEDGE_SCOPES) knowledgeScope: typeof GK_KNOWLEDGE_SCOPES[number];
  @IsOptional() @IsMongoId() subjectEntityId?: string;
  @IsOptional() @IsString() @MaxLength(100) predicate?: string;
  @IsOptional() @IsMongoId() objectEntityId?: string;
  @IsOptional() @ValidateNested() @Type(() => GkKnowledgeMeasurementDto) measurement?: GkKnowledgeMeasurementDto;
  @IsOptional() @ValidateNested() @Type(() => GkKnowledgeGeographicScopeDto) geographicScope?: GkKnowledgeGeographicScopeDto;
  @IsMongoId() categoryId: string;
  @IsOptional() @IsMongoId() subcategoryId?: string;
  @IsOptional() @IsMongoId() topicId?: string;
  @IsString() @IsNotEmpty() @MaxLength(80) recordType: string;
  @IsString() @IsNotEmpty() @MaxLength(300) title: string;
  @IsOptional() @IsString() @MaxLength(300) titleNepali?: string;
  @IsOptional() @IsString() @MaxLength(3000) description?: string;
  @IsOptional() @IsString() @MaxLength(3000) descriptionNepali?: string;
  @IsOptional() @IsArray() @IsString({ each: true }) aliases?: string[];
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => GkKnowledgeAttributeDto) attributes?: GkKnowledgeAttributeDto[];
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => GkKnowledgeRelationshipDto) relationships?: GkKnowledgeRelationshipDto[];
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => GkKnowledgeSourceDto) sources?: GkKnowledgeSourceDto[];
  @IsOptional() @IsEnum(GK_VERIFICATION_STATES) verificationStatus?: typeof GK_VERIFICATION_STATES[number];
  @IsOptional() @IsEnum(GK_KNOWLEDGE_STATUSES) status?: typeof GK_KNOWLEDGE_STATUSES[number];
  @IsOptional() @Type(() => Date) @IsDate() validFrom?: Date;
  @IsOptional() @Type(() => Date) @IsDate() validUntil?: Date;
  @IsOptional() @IsArray() @IsString({ each: true }) tags?: string[];
  @IsOptional() @IsString() @MaxLength(80) seedSource?: string;
}
export class UpdateGkKnowledgeRecordDto extends PartialType(CreateGkKnowledgeRecordDto) {}

export class ImportGkKnowledgeRecordsDto {
  @IsEnum(['preview', 'apply']) mode: 'preview' | 'apply';
  @IsArray() @ValidateNested({ each: true }) @Type(() => CreateGkKnowledgeRecordDto)
  @ArrayMaxSize(100)
  items: CreateGkKnowledgeRecordDto[];
}
export class QueryGkKnowledgeRecordsDto {
  @IsOptional() @IsEnum(GK_KNOWLEDGE_SCOPES) knowledgeScope?: typeof GK_KNOWLEDGE_SCOPES[number];
  @IsOptional() @IsString() recordType?: string;
  @IsOptional() @IsMongoId() categoryId?: string;
  @IsOptional() @IsMongoId() subcategoryId?: string;
  @IsOptional() @IsMongoId() topicId?: string;
  @IsOptional() @IsEnum(GK_KNOWLEDGE_STATUSES) status?: typeof GK_KNOWLEDGE_STATUSES[number];
  @IsOptional() @IsEnum(GK_VERIFICATION_STATES) verificationStatus?: typeof GK_VERIFICATION_STATES[number];
  @IsOptional() @Type(() => Date) @IsDate() asOf?: Date;
  @IsOptional() @IsString() search?: string;
  @IsOptional() @Type(() => Number) page = 1;
  @IsOptional() @Type(() => Number) limit = 20;
}
export class GenerateGkQuestionFromKnowledgeDto {
  @IsMongoId() knowledgeRecordId: string;
  @IsString() @IsNotEmpty() @MaxLength(80) attributeKey: string;
  @IsOptional() @IsEnum(['english', 'nepali', 'bilingual']) language?: 'english' | 'nepali' | 'bilingual';
  @IsOptional() @IsEnum(['easy', 'medium', 'hard']) difficulty?: 'easy' | 'medium' | 'hard';
}

export class ReviewGkKnowledgeRecordDto {
  @IsEnum(['approved', 'rejected']) status: 'approved' | 'rejected';
}
