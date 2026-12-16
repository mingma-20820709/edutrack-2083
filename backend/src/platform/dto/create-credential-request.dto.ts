import { IsEnum, IsOptional, IsString, MaxLength, MinLength, ValidateIf } from 'class-validator';
import { CredentialRequestType } from '../schemas/credential-request.schema.js';

export class CreateCredentialRequestDto {
  @IsEnum(CredentialRequestType)
  requestType: CredentialRequestType;

  @IsString()
  @MinLength(10)
  @MaxLength(1000)
  reason: string;

  @ValidateIf((dto: CreateCredentialRequestDto) => dto.requestType !== CredentialRequestType.PASSWORD_RESET)
  @IsString()
  @MinLength(3)
  @MaxLength(254)
  proposedValue?: string;
}
