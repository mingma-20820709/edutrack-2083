import { IsBoolean, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class ApproveQuestionDto {
  @IsBoolean()
  @IsNotEmpty()
  isApproved: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  rejectionReason?: string;
}
