
import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsEnum,
  IsEmail,
  IsMongoId,
  IsDateString,
  IsBoolean,
  IsInt,
  MaxLength,
  Min,
} from 'class-validator';

import {
  StudentBloodGroup,
  StudentGender,
  StudentStatus,
} from '../schemas/student.schema.js';
import { ParentRelationship } from '../../parent-students/schemas/parent-student.schema.js';

export class CreateStudentDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(30)
  admissionNumber: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  firstName: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  middleName?: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  lastName: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  nameNepali?: string;

  @IsOptional()
  @IsEnum(StudentGender)
  gender?: StudentGender;

  @IsOptional()
  @IsDateString()
  dateOfBirth?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  guardianName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  guardianNameNepali?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  guardianPhone?: string;

  @IsOptional()
  @IsEmail()
  @MaxLength(100)
  guardianEmail?: string;

  @IsOptional()
  @IsString()
  @MaxLength(250)
  address?: string;

  @IsOptional()
  @IsEnum(StudentBloodGroup)
  bloodGroup?: StudentBloodGroup;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  hobbies?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  physicalConditions?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  mentalHealthConditions?: string;

  @IsOptional()
  @IsString()
  @MaxLength(250)
  permanentAddress?: string;

  @IsOptional()
  @IsString()
  @MaxLength(250)
  temporaryAddress?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  livesWith?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  parentOccupation?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  parentEmployerName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(250)
  parentWorkplaceAddress?: string;

  @IsOptional()
  @IsString()
  @MaxLength(250)
  parentPermanentAddress?: string;

  @IsOptional()
  @IsString()
  @MaxLength(250)
  parentTemporaryAddress?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  spouseName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  spousePhoneNumber?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  spouseOccupation?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  spouseEmployerName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(250)
  spouseWorkplaceAddress?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  parentProfileImage?: string;

  @IsOptional()
  @IsMongoId()
  userId?: string;

  @IsOptional()
  @IsMongoId()
  currentClassId?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  rollNumber?: number;

  @IsOptional()
  @IsEnum(StudentStatus)
  status?: StudentStatus;

  @IsOptional()
  @IsDateString()
  admissionDate?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  profileImage?: string;

  // Defaults to true in StudentsService.
  @IsOptional()
  @IsBoolean()
  createAccount?: boolean;

  @IsOptional()
  @IsBoolean()
  createParentAccount?: boolean;

  @IsOptional()
  @IsEnum(ParentRelationship)
  parentRelationship?: ParentRelationship;
}
