import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import type { Connection } from 'mongoose';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { UserRole } from '../users/schemas/user.schema.js';

const academicRoles = [UserRole.ADMIN, UserRole.ACADEMIC_COORDINATOR, UserRole.ACADEMIC_HEAD, UserRole.PRINCIPAL, UserRole.EXAM_COORDINATOR, UserRole.TEACHER];
const quizRoles = [...academicRoles, UserRole.ECA_COORDINATOR, UserRole.QUIZ_CLUB_COACH, UserRole.QUIZ_COORDINATOR, UserRole.QUIZ_ORGANIZER, UserRole.HOUSE_COORDINATOR, UserRole.DANCE_COACH, UserRole.SPORTS_COACH];

@ApiTags('Quiz reference data')
@ApiBearerAuth()
@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
export class QuizReferenceDataController {
  constructor(@InjectConnection() private readonly connection: Connection) {}

  @Get('curriculum/reference')
  @Roles(...academicRoles)
  async curriculum(
    @Query('classLevel') classLevel = '10',
    @Query('subjectCode') subjectCode?: string,
    @Query('curriculumVersion') curriculumVersion?: string,
  ) {
    const db = this.connection.db;
    if (!db) return { units: [], lessons: [], topics: [] };
    const filter: Record<string, unknown> = { classLevel, scope: 'national', isActive: true };
    if (subjectCode) filter.subjectCode = subjectCode;
    if (curriculumVersion) filter.curriculumVersion = curriculumVersion;
    const [units, lessons, topics] = await Promise.all([
      db.collection('curriculum_units').find(filter).sort({ subjectCode: 1, order: 1 }).toArray(),
      db.collection('curriculum_lessons').find(filter).sort({ subjectCode: 1, order: 1 }).toArray(),
      db.collection('curriculum_topics').find(filter).sort({ subjectCode: 1, order: 1 }).toArray(),
    ]);
    return { units, lessons, topics };
  }

  @Get('quiz/round-library')
  @Roles(...quizRoles)
  async roundLibrary() {
    const db = this.connection.db;
    if (!db) return { templates: [], examples: [] };
    const [templates, examples] = await Promise.all([
      db.collection('quiz_round_templates').find({ scope: 'global', isActive: true }).sort({ name: 1 }).toArray(),
      db.collection('quiz_round_question_examples').find({ scope: 'public_reference', isActive: true }).sort({ subject: 1, topic: 1 }).toArray(),
    ]);
    return { templates, examples };
  }
}
