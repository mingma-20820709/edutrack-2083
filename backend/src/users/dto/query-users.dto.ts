
import {
  IsEnum,
  IsOptional,
  IsString,
  IsInt,
  Min,
  Max,
  IsBoolean,
} from 'class-validator';

import { Type, Transform } from 'class-transformer';
import { UserRole } from '../schemas/user.schema.js';

export class QueryUsersDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 10;

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsEnum(UserRole)
  role?: UserRole;

    @IsOptional()
    @Transform(({ value }) => {
    if (value === 'true') return true;
    if (value === 'false') return false;
    return value;
    })
    @IsBoolean()
    isActive?: boolean;
}
