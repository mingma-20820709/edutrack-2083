import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsMongoId,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { CreateStudentDto } from '../../students/dto/create-student.dto.js';
import { ParentRelationship } from '../schemas/parent-student.schema.js';
import { EnrollmentType } from '../../enrollments/schemas/enrollment.schema.js';

export class ParentStudentWorkflowDto {
  @IsOptional()
  @IsMongoId()
  existingStudentId?: string;

  @ValidateIf((dto: ParentStudentWorkflowDto) => dto.student !== undefined)
  @ValidateNested()
  @Type(() => CreateStudentDto)
  student?: CreateStudentDto;

  @IsEnum(ParentRelationship)
  relationship: ParentRelationship;

  @IsOptional()
  @IsBoolean()
  isPrimaryContact?: boolean;

  @IsOptional()
  @IsMongoId()
  classId?: string;

  @IsOptional()
  @IsMongoId()
  academicYearId?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  rollNumber?: number;

  @IsOptional()
  @IsEnum(EnrollmentType)
  enrollmentType?: EnrollmentType;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  remarks?: string;
}

export class UpdateParentStudentLinkDto {
  @IsOptional()
  @IsEnum(ParentRelationship)
  relationship?: ParentRelationship;

  @IsOptional()
  @IsBoolean()
  isPrimaryContact?: boolean;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsBoolean()
  canViewResults?: boolean;

  @IsOptional()
  @IsBoolean()
  canViewAttendance?: boolean;

  @IsOptional()
  @IsBoolean()
  canReceiveNotifications?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(250)
  remarks?: string;
}
