import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
export class SubmitProjectDto {
 @IsString() @IsNotEmpty() @MaxLength(10000) description:string;
 @IsOptional() @IsString() @MaxLength(1000) resourceUrl?:string;
}