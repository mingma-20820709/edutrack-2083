import { BadRequestException, Body, Controller, Get, NotFoundException, Param, Patch, Query, UseGuards } from '@nestjs/common';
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
  @Patch('quiz/round-library/:code')
  @Roles(...academicRoles)
  async updateRoundTemplate(
    @Param('code') code: string,
    @Body() body: Record<string, unknown>,
  ) {
    const db = this.connection.db;
    if (!db) throw new BadRequestException('Database is unavailable');
    const allowed = ['name', 'rules', 'format', 'questionFormat', 'answerMode', 'questionCount', 'timeLimitSeconds', 'correctPoints', 'passPoints'];
    const updates: Record<string, unknown> = {};
    for (const key of allowed) {
      if (body[key] !== undefined) updates[key] = body[key];
    }
    if (!Object.keys(updates).length) throw new BadRequestException('No round defaults were provided');
    updates.updatedAt = new Date();
    const result = await db.collection('quiz_round_templates').updateOne(
      { code, scope: 'global', isActive: true },
      { $set: updates },
    );
    if (!result.matchedCount) throw new NotFoundException('Round template not found');
    return db.collection('quiz_round_templates').findOne({ code, scope: 'global' });
  }

}
