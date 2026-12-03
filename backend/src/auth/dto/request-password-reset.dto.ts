import {
  IsEnum,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export enum PasswordRecoveryChannel {
  EMAIL = 'email',
  SMS = 'sms',
}

export class RequestPasswordResetDto {
  @IsString()
  @MinLength(3)
  @MaxLength(20)
  schoolCode: string;

  @IsString()
  @MinLength(3)
  @MaxLength(254)
  identifier: string;

  @IsEnum(PasswordRecoveryChannel)
  channel: PasswordRecoveryChannel;
}

export class CompletePasswordResetDto {
  @IsString()
  @MinLength(6)
  @MaxLength(128)
  token: string;

  @IsString()
  @MinLength(8)
  @MaxLength(72)
  newPassword: string;
}
