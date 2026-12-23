import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsMongoId, IsOptional, Max, Min } from 'class-validator';
import { ProjectActivityStatus } from '../schemas/project-activity.schema.js';
export class QueryProjectActivitiesDto {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page = 1;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit = 20;
  @IsOptional() @IsMongoId() classId?: string;
  @IsOptional() @IsMongoId() subjectId?: string;
  @IsOptional() @IsEnum(['practical', 'project']) activityType?: 'practical' | 'project';
  @IsOptional() @IsEnum(ProjectActivityStatus) status?: ProjectActivityStatus;
}