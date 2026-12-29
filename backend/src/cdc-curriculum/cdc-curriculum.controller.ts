import { BadRequestException, Controller, Get, Query } from '@nestjs/common';
import { CdcCurriculumService } from './cdc-curriculum.service.js';

@Controller('cdc-curriculum')
export class CdcCurriculumController {
  constructor(private readonly service: CdcCurriculumService) {}

  private filters(query: Record<string, string | undefined>) {
    let grade: number | undefined;
    if (query.grade !== undefined) {
      grade = Number(query.grade);
      if (!Number.isInteger(grade) || grade < 0 || grade > 12) {
        throw new BadRequestException('grade must be an integer between 0 and 12 (0 is reserved for ECED).');
      }
    }

    let limit: number | undefined;
    if (query.limit !== undefined) {
      limit = Number(query.limit);
      if (!Number.isInteger(limit) || limit < 1 || limit > 5000) {
        throw new BadRequestException('limit must be an integer between 1 and 5000.');
      }
    }

    const educationLevel = query.educationLevel?.toUpperCase();
    if (educationLevel && !['ECED', 'BASIC', 'SECONDARY'].includes(educationLevel)) {
      throw new BadRequestException('educationLevel must be ECED, BASIC, or SECONDARY.');
    }
    if (grade === 0 && educationLevel && educationLevel !== 'ECED') {
      throw new BadRequestException('grade 0 can only be queried with educationLevel=ECED.');
    }
    if (grade !== undefined && grade > 0 && educationLevel === 'ECED') {
      throw new BadRequestException('ECED curriculum uses grade 0.');
    }

    return {
      grade,
      subjectCode: query.subjectCode?.trim() || undefined,
      unitCode: query.unitCode?.trim() || undefined,
      lessonCode: query.lessonCode?.trim() || undefined,
      sourceCode: query.sourceCode?.trim() || undefined,
      sourceVersion: query.sourceVersion?.trim() || undefined,
      educationLevel,
      limit,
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

  @Get('domains')\n  domains(@Query() query: Record<string, string | undefined>) {\n    return this.service.listDomains(this.filters(query));\n  }\n\n  @Get('competencies')\n  competencies(@Query() query: Record<string, string | undefined>) {\n    return this.service.listCompetencies(this.filters(query));\n  }\n\n  @Get('themes')\n  themes(@Query() query: Record<string, string | undefined>) {\n    return this.service.listThemes(this.filters(query));\n  }\n\n  @Get('topics')
  topics(@Query() query: Record<string, string | undefined>) {
    return this.service.listTopics(this.filters(query));
  }
}
