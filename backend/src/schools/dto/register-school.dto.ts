import {
  IsEmail,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export class RegisterSchoolDto {
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  schoolName: string;

  @IsString()
  @MinLength(2)
  @MaxLength(100)
  administratorName: string;

  @IsEmail()
  @MaxLength(254)
  email: string;

  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(30)
  @Matches(/^[a-zA-Z0-9._-]+$/)
  username?: string;

  @IsOptional()
  @IsString()
  @Matches(/^\+[1-9]\d{7,14}$/)
  phoneNumber?: string;

  @IsString()
  @MinLength(12)
  @MaxLength(72)
  password: string;
}
