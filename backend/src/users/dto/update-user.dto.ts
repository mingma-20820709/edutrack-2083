
import {
  IsBoolean,
  IsEmail,
  IsEnum,
  IsOptional,
  IsString,
  MinLength,
  MaxLength,
  Matches,
} from 'class-validator';

import { AttendanceLevel, UserRole } from '../schemas/user.schema.js';

export class UpdateUserDto {
  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsEnum(UserRole)
  role?: UserRole;

  @IsOptional()
  @IsEnum(AttendanceLevel)
  attendanceLevel?: AttendanceLevel;

  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(30)
  @Matches(/^[a-zA-Z0-9._-]+$/)
  username?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  displayName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  displayNameNepali?: string;

  @IsOptional()
  @IsString()
  @Matches(/^\+[1-9]\d{7,14}$/)
  phoneNumber?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  spouseName?: string;

  @IsOptional()
  @IsString()
  @Matches(/^\+[1-9]\d{7,14}$/)
  spousePhoneNumber?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  occupation?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  employerName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(250)
  workplaceAddress?: string;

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
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsBoolean()
  isEmailVerified?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  profileImage?: string;
}
