
import {
  IsString,
  IsOptional,
  IsEnum,
  IsEmail,
  IsMongoId,
  IsDateString,
  IsInt,
  MaxLength,
  Min,
} from 'class-validator';

import {
  StudentBloodGroup,
  StudentGender,
  StudentStatus,
} from '../schemas/student.schema.js';

export class UpdateStudentDto {
  @IsOptional()
  @IsString()
  @MaxLength(30)
  admissionNumber?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  firstName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  middleName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  lastName?: string;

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
  bloodGroup?: StudentBloodGroup | null;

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
  @IsMongoId()
  userId?: string;

  @IsOptional()
  @IsMongoId()
  currentClassId?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  rollNumber?: number | null;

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
}
