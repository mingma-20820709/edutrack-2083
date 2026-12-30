import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsEnum, IsMongoId, IsNotEmpty, IsOptional, IsString, MaxLength, ValidateNested } from 'class-validator';
import { GK_ENTITY_TYPES } from '../schemas/gk-entity.schema.js';
import { GK_DIFFICULTIES } from '../schemas/gk-question.schema.js';

export class GkQuestionPatternDto {
  @IsString() @IsNotEmpty() @MaxLength(1500) english: string;
  @IsOptional() @IsString() @MaxLength(1500) nepali?: string;
}

export class CreateGkQuestionTemplateDto {
  @IsString() @IsNotEmpty() @MaxLength(100) templateCode: string;
  @IsString() @IsNotEmpty() @MaxLength(200) name: string;
  @IsArray() @ArrayMaxSize(3) @IsEnum(['NEPAL', 'WORLD', 'IQ'], { each: true }) knowledgeScopes: Array<'NEPAL' | 'WORLD' | 'IQ'>;
  @IsArray() @ArrayMaxSize(20) @IsEnum(GK_ENTITY_TYPES, { each: true }) applicableEntityTypes: Array<typeof GK_ENTITY_TYPES[number]>;
  @IsOptional() @IsMongoId() comparisonDefinitionId?: string;
  @IsEnum(['mcq']) questionType: 'mcq';
  @ValidateNested() @Type(() => GkQuestionPatternDto) questionPattern: GkQuestionPatternDto;
  @IsEnum(['ENTITY_NAME']) answerPredicate: 'ENTITY_NAME';
  @IsArray() @ArrayMaxSize(3) @IsEnum(GK_DIFFICULTIES, { each: true }) allowedDifficulties: Array<typeof GK_DIFFICULTIES[number]>;
}
