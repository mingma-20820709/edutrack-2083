import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { UserRole } from '../users/schemas/user.schema.js';
import {
  CreateEventDto,
  EventParticipantDto,
  LinkSelectionQuizDto,
  EventParticipantStatusDto,
  EventRoundDto,
  EventScoreDto,
  UpdateEventDto,
  UpdateEventRoundDto,
} from '../events/dto/events.dto.js';
import { EventsService } from './events.service.js';

const organizers = [
  UserRole.ADMIN,
  UserRole.ACADEMIC_COORDINATOR,
  UserRole.ACADEMIC_HEAD,
  UserRole.PRINCIPAL,
  UserRole.EXAM_COORDINATOR,
  UserRole.ECA_COORDINATOR,
  UserRole.QUIZ_CLUB_COACH,
  UserRole.QUIZ_COORDINATOR,
  UserRole.QUIZ_ORGANIZER,
  UserRole.TEACHER,
];

@ApiTags('Quiz events')
@ApiBearerAuth()
@Controller('events')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(...organizers, UserRole.HOUSE_COORDINATOR, UserRole.STUDENT, UserRole.PARENT)
export class EventsController {
  constructor(private readonly events: EventsService) {}

  @Roles(...organizers)
  @Post()
  create(
    @Body() dto: CreateEventDto,
    @CurrentUser('role') role: UserRole,
    @CurrentUser('userId') userId: string,
    @CurrentUser('schoolId') schoolId: string,
  ) {
    return this.events.create(dto, role, userId, schoolId);
  }

  @Roles(...organizers, UserRole.HOUSE_COORDINATOR)
  @Get()
  findAll() {
    return this.events.findAll();
  }

  @Roles(...organizers, UserRole.HOUSE_COORDINATOR)
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.events.findOne(id);
  }

  @Roles(...organizers)
  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateEventDto,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.events.update(id, dto, userId, role);
  }

  @Roles(...organizers)
  @Patch(':id/selection-quiz')
  linkSelectionQuiz(
    @Param('id') id: string,
    @Body() dto: LinkSelectionQuizDto,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.events.linkSelectionQuiz(id, dto.quizId, userId, role);
  }

  @Roles(...organizers)
  @Post(':id/rounds')
  addRound(
    @Param('id') id: string,
    @Body() dto: EventRoundDto,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.events.addRound(id, dto, userId, role);
  }

  @Roles(...organizers)
  @Patch(':id/rounds/:roundIndex')
  updateRound(
    @Param('id') id: string,
    @Param('roundIndex', ParseIntPipe) index: number,
    @Body() dto: UpdateEventRoundDto,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.events.updateRound(id, index, dto, userId, role);
  }

  @Roles(...organizers)
  @Post(':id/participants')
  addParticipant(
    @Param('id') id: string,
    @Body() dto: EventParticipantDto,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.events.addParticipant(id, dto, userId, role);
  }

  @Roles(...organizers)
  @Post(':id/select-ranked-individuals')
  selectRankedIndividualParticipants(
    @Param('id') id: string,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.events.selectRankedIndividualParticipants(id, userId, role);
  }

  @Roles(...organizers)
  @Post(':id/confirm-qualification')
  confirmQualification(
    @Param('id') id: string,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.events.confirmQualification(id, userId, role);
  }

  @Roles(...organizers)
  @Post(':id/randomize-groups')
  randomizeGroups(
    @Param('id') id: string,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.events.randomizeGroups(id, userId, role);
  }

  @Roles(...organizers, UserRole.HOUSE_COORDINATOR)
  @Patch(':id/participants/:participantIndex')
  updateParticipantStatus(
    @Param('id') id: string,
    @Param('participantIndex', ParseIntPipe) index: number,
    @Body() dto: EventParticipantStatusDto,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.events.updateParticipantStatus(id, index, dto, userId, role);
  }

  @Roles(...organizers, UserRole.HOUSE_COORDINATOR)
  @Post(':id/select-ranked-house')
  selectRankedHouseMembers(
    @Param('id') id: string,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.events.selectRankedHouseMembers(id, userId, role);
  }

  @Roles(...organizers, UserRole.HOUSE_COORDINATOR)
  @Patch(':id/participants/:participantIndex/score')
  score(
    @Param('id') id: string,
    @Param('participantIndex', ParseIntPipe) index: number,
    @Body() dto: EventScoreDto,
    @CurrentUser('userId') userId: string,
    @CurrentUser('role') role: UserRole,
  ) {
    return this.events.updateScore(id, index, dto, userId, role);
  }
}
