import { Type } from 'class-transformer';
import { IsIn, IsNumber, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
export class ReviewProjectDto {
 @IsIn(['reviewed','returned']) status:'reviewed'|'returned';
 @IsOptional() @IsString() @MaxLength(3000) teacherFeedback?:string;
 @IsOptional() @Type(()=>Number) @IsNumber() @Min(0) @Max(100) score?:number;
}