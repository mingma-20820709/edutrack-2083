import { Controller, Get, Query } from '@nestjs/common';
import { CdcCurriculumService } from './cdc-curriculum.service.js';

@Controller('cdc-curriculum')
export class CdcCurriculumController {
  constructor(private readonly service: CdcCurriculumService) {}

  private filters(query: Record<string, string | undefined>) {
    return {
      grade: query.grade ? Number(query.grade) : undefined,
      subjectCode: query.subjectCode,
      unitCode: query.unitCode,
      lessonCode: query.lessonCode,
      sourceCode: query.sourceCode,
      sourceVersion: query.sourceVersion,
      educationLevel: query.educationLevel,
      limit: query.limit ? Number(query.limit) : undefined,
    };
  }

  @Get('subjects')
  subjects(@Query() query: Record<string, string | undefined>) {
    return this.service.listSubjects(this.filters(query));
  }

  @Get('units')
  units(@Query() query: Record<string, string | undefined>) {
    return this.service.listUnits(this.filters(query));
  }

  @Get('lessons')
  lessons(@Query() query: Record<string, string | undefined>) {
    return this.service.listLessons(this.filters(query));
  }

  @Get('topics')
  topics(@Query() query: Record<string, string | undefined>) {
    return this.service.listTopics(this.filters(query));
  }
}
