import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class ReviewCredentialRequestDto {
  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(1000)
  reviewNote?: string;
}
