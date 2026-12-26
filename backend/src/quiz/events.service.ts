import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import { QuizEvent } from './schemas/quiz-event.schema.js';
import { Quiz } from './schemas/quiz.schema.js';
import { SchoolEvent } from '../events/schemas/school-event.schema.js';
import { ACADEMIC_STAFF_ROLES, UserRole } from '../users/schemas/user.schema.js';
import { AcademicManagementService } from '../academic-management/academic-management.service.js';
import { Student } from '../students/schemas/student.schema.js';
import { SchoolClass } from '../classes/schemas/class.schema.js';
import { House } from '../houses/schemas/house.schema.js';
import { CompetitionGroup } from '../houses/schemas/competition-group.schema.js';
import { Subject } from '../subjects/schemas/subject.schema.js';
import {
  CreateEventDto,
  EventParticipantDto,
  EventParticipantStatusDto,
  EventRoundDto,
  EventScoreDto,
  UpdateEventDto,
  UpdateEventRoundDto,
} from '../events/dto/events.dto.js';

@Injectable()
export class EventsService {
  constructor(
    @InjectModel(QuizEvent.name) private readonly eventModel: Model<QuizEvent>,
    @InjectModel(Quiz.name) private readonly quizModel: Model<Quiz>,
    @InjectModel(SchoolEvent.name) private readonly schoolEventModel: Model<SchoolEvent>,
    @InjectModel(Student.name) private readonly studentModel: Model<Student>,
    @InjectModel(SchoolClass.name) private readonly classModel: Model<SchoolClass>,
    @InjectModel(House.name) private readonly houseModel: Model<House>,
    @InjectModel(CompetitionGroup.name) private readonly groupModel: Model<CompetitionGroup>,
    @InjectModel(Subject.name) private readonly subjectModel: Model<Subject>,
    private readonly academicManagement: AcademicManagementService,
  ) {}

  async create(dto: CreateEventDto, role: UserRole, userId: string, schoolId: string) {
    const participationMode = dto.participationMode ?? (dto.type === 'house' ? 'house' : dto.type === 'group' ? 'group' : 'individual');
    const competitionPath = dto.competitionPath ?? 'with_selection';
    const finalDate = new Date(dto.scheduledAt);
    const selectionDate = competitionPath === 'with_selection'
      ? (dto.selectionScheduledAt ? new Date(dto.selectionScheduledAt) : new Date(finalDate.getTime() - 24 * 60 * 60 * 1000))
      : undefined;
    // Competition dates are entered in Nepal time. Compare calendar days in
    // Asia/Kathmandu rather than UTC, which can shift dates around midnight.
    const nepalCalendarDay = (date: Date) =>
      new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Kathmandu',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).format(date);
    if (Number.isNaN(finalDate.getTime())) {
      throw new BadRequestException('Enter a valid final competition date and time');
    }
    if (competitionPath === 'with_selection') {
      const isDifferentCalendarDay = Boolean(selectionDate && nepalCalendarDay(selectionDate) !== nepalCalendarDay(finalDate));
      if (!selectionDate || Number.isNaN(selectionDate.getTime()) || selectionDate >= finalDate || !isDifferentCalendarDay) {
        throw new BadRequestException('The written selection examination and final competition must be on separate calendar days, with selection first');
      }
    }
    const selectionTotalMarks = dto.selectionTotalMarks ?? 100;
    const selectionPassMarks = dto.selectionPassMarks ?? 0;
    if (competitionPath === 'with_selection' && selectionPassMarks > selectionTotalMarks) {
      throw new BadRequestException('Selection pass marks cannot exceed the total marks');
    }
    const scope = dto.scope ?? (dto.type === 'classroom' ? 'period' : 'school');
    const requestedClassIds = [...new Set(dto.classIds ?? [])];
    if (scope === 'period' && !dto.timetableSlot) {
      throw new BadRequestException('Period-wise competitions must be linked to a specific timetable period');
    }
    if (['subject', 'class', 'level'].includes(scope) && requestedClassIds.length === 0) {
      throw new BadRequestException('Select at least one eligible class section for this competition scope');
    }
    const requestedSubjectIds = [...new Set(dto.subjectIds ?? [])];
    if (scope === 'subject' && requestedSubjectIds.length === 0) {
      throw new BadRequestException('Select at least one active subject for a subject-wise competition');
    }
    if (scope === 'level' && !dto.levelRange?.trim()) {
      throw new BadRequestException('Enter the grade range for a level-wise competition');
    }
    if (scope === 'category' && !(dto.competitionCategories?.length || dto.competitionCategory?.trim())) {
      throw new BadRequestException('Select at least one competition category for a category-wise event');
    }
    if (
      (role === UserRole.ECA_COORDINATOR || role === UserRole.QUIZ_CLUB_COACH || role === UserRole.QUIZ_COORDINATOR || role === UserRole.QUIZ_ORGANIZER)
      && (scope === 'period' || scope === 'subject')
    ) {
      throw new ForbiddenException('ECA and quiz coordinators/organizers can create class-wise, level-wise, category-wise or whole-school events, not period/subject-teacher events');
    }
    if (role === UserRole.TEACHER && scope !== 'period') {
      throw new ForbiddenException('Teachers can create competitions only for their assigned timetable periods');
    }
    if (role === UserRole.TEACHER && !dto.timetableSlot) {
      throw new BadRequestException('Choose an assigned timetable period for your subject quiz');
    }
    if (role === UserRole.TEACHER && dto.timetableSlot) {
      const { schedules } = await this.academicManagement.findMyTimetables(userId, role);
      const slot = dto.timetableSlot;
      const isAssigned = schedules.some((schedule) => {
        const classId = typeof schedule.classId === 'string' ? schedule.classId : schedule.classId._id.toString();
        const yearId = typeof schedule.academicYearId === 'string' ? schedule.academicYearId : schedule.academicYearId._id.toString();
        const classRef = typeof schedule.classId === 'string' ? null : schedule.classId;
        return classId === slot.classId && yearId === slot.academicYearId && schedule.sessionType === slot.sessionType
          && (!classRef || (classRef.className === slot.className && classRef.section === slot.section))
          && schedule.entries.some((entry) => {
            const periodRef = typeof entry.periodId === 'string' ? null : entry.periodId;
            const subjectRef = typeof entry.subjectId === 'string' ? null : entry.subjectId;
            const periodId = typeof entry.periodId === 'string' ? entry.periodId : entry.periodId._id.toString();
            const subjectId = typeof entry.subjectId === 'string' ? entry.subjectId : entry.subjectId._id.toString();
            return periodId === slot.periodId && subjectId === slot.subjectId && entry.dayOfWeek === slot.dayOfWeek
              && (!periodRef || (periodRef.periodNumber === slot.periodNumber
                && periodRef.startTime === slot.startTime && periodRef.endTime === slot.endTime))
              && (!subjectRef || subjectRef.name === slot.subjectName);
          });
      });
      if (!isAssigned) {
        throw new BadRequestException('Choose a subject and period from your published timetable');
      }
    }

    const selectedClassDocs = requestedClassIds.length
      ? await this.classModel.find({ _id: { $in: requestedClassIds }, isActive: true }).select('_id').lean()
      : [];
    if (selectedClassDocs.length !== requestedClassIds.length) {
      throw new BadRequestException('One or more selected class sections are unavailable or inactive');
    }
    const resolvedClassIds = requestedClassIds.length
      ? requestedClassIds
      : scope === 'period' && dto.timetableSlot
        ? [dto.timetableSlot.classId]
        : [];

    const selectedSubjectDocs = requestedSubjectIds.length
      ? await this.subjectModel.find({
          _id: { $in: requestedSubjectIds },
          isActive: true,
          classIds: { $in: resolvedClassIds.map((id) => new Types.ObjectId(id)) },
        }).select('_id').lean()
      : [];
    if (selectedSubjectDocs.length !== requestedSubjectIds.length) {
      throw new BadRequestException('One or more selected subjects are inactive or are not offered to the eligible class sections');
    }

    const selectedHouseIds = [...new Set(dto.houseIds ?? [])];
    if (participationMode !== 'house' && selectedHouseIds.length) {
      throw new BadRequestException('Only house events can select permanent school houses');
    }
    if (selectedHouseIds.length > 4) {
      throw new BadRequestException('A house event can include at most four permanent school houses');
    }

    const houses = selectedHouseIds.length
      ? await this.houseModel.find({ _id: { $in: selectedHouseIds }, isActive: true }).select('_id').lean()
      : participationMode === 'house'
        ? await this.houseModel.find({ isActive: true }).select('_id').sort({ color: 1 }).limit(4).lean()
        : [];
    if (houses.length !== selectedHouseIds.length && selectedHouseIds.length > 0) {
      throw new BadRequestException('One or more selected houses are unavailable');
    }
    const resolvedHouseIds = selectedHouseIds.length
      ? selectedHouseIds
      : houses.map((house) => house._id.toString());

    const requestedGroupIds = [...new Set(dto.groupIds ?? [])];
    const groupCount = dto.groupCount ?? 4;
    const membersPerGroup = dto.membersPerGroup ?? 4;
    const membersPerHouse = dto.membersPerHouse ?? membersPerGroup;
    const configureGroupsLater = dto.configureGroupsLater ?? false;
    if (participationMode !== 'group' && requestedGroupIds.length) {
      throw new BadRequestException('Existing competition groups can only be attached to group events');
    }
    if (participationMode === 'group') {
      if (requestedGroupIds.length > groupCount) {
        throw new BadRequestException(`Choose no more than the configured ${groupCount} groups`);
      }
      if (!configureGroupsLater && requestedGroupIds.length !== groupCount) {
        throw new BadRequestException('Select all configured groups or enable “configure groups later” to finish setup after creating the event');
      }
      if (requestedGroupIds.length) {
        const groups = await this.groupModel.find({
          _id: { $in: requestedGroupIds },
          isActive: true,
          $or: [{ eventId: { $exists: false } }, { eventId: null }],
        }).select('_id maxMembers').lean();
        if (groups.length !== requestedGroupIds.length) {
          throw new BadRequestException('One or more selected groups are inactive or already assigned to another event');
        }
        if (groups.some((group) => group.maxMembers > membersPerGroup)) {
          throw new BadRequestException('The event member limit cannot be lower than an existing group’s configured maximum');
        }
      }
    } else if (configureGroupsLater) {
      throw new BadRequestException('The configure-groups-later option is only available for group competitions');
    }
    if (participationMode === 'house' && resolvedHouseIds.length === 0) {
      throw new BadRequestException('Create or select at least one active school house before setting up a house competition');
    }

    const organizerIds = Array.from(
      new Set([...(dto.organizerIds ?? []), userId]),
    ).map((id) => new Types.ObjectId(id));

    if (!isValidObjectId(schoolId)) throw new BadRequestException('A valid school context is required');
    // The shared event envelope is deliberately persisted before its quiz detail.
    // If the quiz record or group reservation fails, the envelope is removed below.
    const schoolEvent = await this.schoolEventModel.create({
      title: dto.name,
      description: dto.description,
      schoolId: new Types.ObjectId(schoolId),
      activityType: 'quiz',
      moduleKey: 'quiz',
      academicYearId: dto.academicYearId ? new Types.ObjectId(dto.academicYearId) : undefined,
      startsAt: finalDate,
      status: 'scheduled',
      createdBy: new Types.ObjectId(userId),
      organizerIds,
      tags: ['quiz', participationMode, scope],
    });
    let event: QuizEvent & { _id: Types.ObjectId };
    let createdEventId: Types.ObjectId | undefined;
    try {
      event = await this.eventModel.create({
      ...dto,
      competitionPath,
      schoolEventId: schoolEvent._id,
      competitionCategories: [...new Set(dto.competitionCategories?.length ? dto.competitionCategories : dto.competitionCategory ? [dto.competitionCategory] : [])],
      houseIds: resolvedHouseIds.map((id) => new Types.ObjectId(id)),
      membersPerHouse,
      groupCount,
      membersPerGroup,
      groupIds: requestedGroupIds.map((id) => new Types.ObjectId(id)),
      configureGroupsLater,
      capacity: dto.capacity ?? 0,
      academicYearId: dto.academicYearId ? new Types.ObjectId(dto.academicYearId) : undefined,
      scope,
      participationMode,
      classIds: resolvedClassIds.map((id) => new Types.ObjectId(id)),
      subjectIds: requestedSubjectIds.map((id) => new Types.ObjectId(id)),
      createdBy: new Types.ObjectId(userId),
      organizerIds,
      scheduledAt: finalDate,
      selectionScheduledAt: selectionDate,
      selectionQuestionCount: dto.selectionQuestionCount ?? 30,
      selectionDurationMinutes: dto.selectionDurationMinutes ?? 45,
      selectionTotalMarks,
      selectionPassMarks,
      selectionMethod: dto.selectionMethod ?? (participationMode === 'house' ? 'within_house' : 'overall_rank'),
      status: 'upcoming',
      rounds: [{
        name: 'Preliminary',
        status: 'scheduled',
        questionCategoryMode: scope === 'category' ? 'category_based' : 'mixed',
        questionCategories: scope === 'category'
          ? [...new Set(dto.competitionCategories?.length ? dto.competitionCategories : dto.competitionCategory ? [dto.competitionCategory] : [])]
          : [],
        questionTopics: [],
      }],
      });
      createdEventId = event._id;

      // Reserve pre-existing groups for this event so another event cannot
      // attach the same group between creation and participant assignment.
      if (requestedGroupIds.length) {
        const reservation = await this.groupModel.updateMany(
          {
            _id: { $in: requestedGroupIds.map((id) => new Types.ObjectId(id)) },
            isActive: true,
            $or: [{ eventId: { $exists: false } }, { eventId: null }],
          },
          { $set: { eventId: event._id } },
        );
        if (reservation.modifiedCount !== requestedGroupIds.length) {
          throw new BadRequestException('One or more selected groups were attached to another event while this event was being created. Refresh the group list and try again.');
        }
      }

      const linkedCommonEvent = await this.schoolEventModel.updateOne(
        { _id: schoolEvent._id },
        { $set: { moduleRecordId: event._id, moduleKey: 'quiz' } },
      );
      if (linkedCommonEvent.matchedCount !== 1) {
        throw new Error('The common event record could not be linked to its quiz record');
      }
      return event;
    } catch (error) {
      if (createdEventId) {
        await this.groupModel.updateMany(
          { _id: { $in: requestedGroupIds.map((id) => new Types.ObjectId(id)) }, eventId: createdEventId },
          { $unset: { eventId: 1 } },
        );
        await this.eventModel.deleteOne({ _id: createdEventId });
      }
      await this.schoolEventModel.deleteOne({ _id: schoolEvent._id });
      throw error;
    }
  }

  async findAll() {
    return this.eventModel
      .find()
      .populate('schoolEventId')
      .populate('participants.recommendedBy', 'displayName username')
      .populate('participants.houseId', 'name color')
      .populate('houseIds', 'name color')
      .populate('groupIds', 'name color maxMembers')
      .populate('classIds', 'className section academicYear')
      .populate('subjectIds', 'name code')
      .populate('organizerIds', 'displayName username role')
      .sort({ scheduledAt: 1 })
      .lean();
  }

  async findOne(id: string) {
    if (!isValidObjectId(id)) throw new BadRequestException('Invalid event ID');
    const event = await this.eventModel
      .findById(id)
      .populate('schoolEventId')
      .populate('participants.recommendedBy', 'displayName username')
      .populate('participants.houseId', 'name color')
      .populate('houseIds', 'name color')
      .populate('groupIds', 'name color maxMembers')
      .populate('classIds', 'className section academicYear')
      .populate('subjectIds', 'name code')
      .populate('organizerIds', 'displayName username role')
      .lean();
    if (!event) throw new NotFoundException('Event not found');
    return event;
  }

  async update(id: string, dto: UpdateEventDto, userId?: string, role?: UserRole) {
    const event = await this.find(id);
    if (userId && role) {
      this.assertCanManageEvent(event, userId, role);
    }
    // Scope, audience and team identity are established at event creation.
    // Changing them later can silently widen a teacher's authority or detach
    // already-recommended students from the event's original eligibility rules.
    const immutableScopeFields: Array<keyof UpdateEventDto> = [
      'type',
      'scope',
      'participationMode',
      'classIds',
      'subjectIds',
      'houseIds',
      'groupIds',
      'configureGroupsLater',
    ];
    const attemptedScopeChange = immutableScopeFields.some((field) => dto[field] !== undefined);
    if (attemptedScopeChange) {
      throw new BadRequestException('Event scope, participation mode, eligible classes/subjects and group/house configuration cannot be changed after creation. Create a new event for a different competition scope.');
    }
    const { organizerIds, academicYearId, scheduledAt, selectionScheduledAt, classIds, subjectIds, ...rest } = dto;
    const nextFinalDate = scheduledAt ? new Date(scheduledAt) : new Date(event.scheduledAt);
    const nextSelectionDate = selectionScheduledAt
      ? new Date(selectionScheduledAt)
      : event.selectionScheduledAt
        ? new Date(event.selectionScheduledAt)
        : new Date(nextFinalDate.getTime() - 24 * 60 * 60 * 1000);
    const nepalCalendarDay = (date: Date) =>
      new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Kathmandu',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).format(date);
    const differentCalendarDay = nepalCalendarDay(nextSelectionDate) !== nepalCalendarDay(nextFinalDate);
    if (
      Number.isNaN(nextFinalDate.getTime()) ||
      Number.isNaN(nextSelectionDate.getTime()) ||
      nextSelectionDate >= nextFinalDate ||
      !differentCalendarDay
    ) {
      throw new BadRequestException('The written selection examination and final competition must be on separate calendar days, with selection first');
    }
    const nextTotalMarks = dto.selectionTotalMarks ?? event.selectionTotalMarks ?? 100;
    const nextPassMarks = dto.selectionPassMarks ?? event.selectionPassMarks ?? 0;
    if (nextPassMarks > nextTotalMarks) {
      throw new BadRequestException('Selection pass marks cannot exceed the total marks');
    }
    Object.assign(event, rest);
    event.scheduledAt = nextFinalDate;
    event.selectionScheduledAt = nextSelectionDate;
    if (academicYearId) event.academicYearId = new Types.ObjectId(academicYearId);
    if (organizerIds) event.organizerIds = organizerIds.map((oid) => new Types.ObjectId(oid));
    if (classIds) event.classIds = classIds.map((id) => new Types.ObjectId(id));
    if (subjectIds) event.subjectIds = subjectIds.map((id) => new Types.ObjectId(id));
    if ((event.participationMode === 'house' || event.type === 'house') && (dto.houseIds?.length ?? 0) > 4) {
      throw new BadRequestException('A house event can include at most four permanent school houses');
    }
    const savedEvent = await event.save();
    const commonStatus = savedEvent.status === 'live' ? 'ongoing'
      : savedEvent.status === 'completed' ? 'completed'
        : savedEvent.status === 'cancelled' ? 'cancelled'
          : savedEvent.status === 'draft' ? 'draft' : 'scheduled';
    await this.schoolEventModel.updateOne(
      { _id: savedEvent.schoolEventId },
      { $set: {
        title: savedEvent.name,
        description: savedEvent.description,
        startsAt: savedEvent.scheduledAt,
        academicYearId: savedEvent.academicYearId,
        status: commonStatus,
        organizerIds: savedEvent.organizerIds,
      } },
    );
    return savedEvent;
  }

  async linkSelectionQuiz(id: string, quizId: string, userId?: string, role?: UserRole) {
    const event = await this.find(id);
    if (userId && role) this.assertCanManageEvent(event, userId, role);
    if (!Types.ObjectId.isValid(quizId)) {
      throw new BadRequestException('Invalid selection quiz ID');
    }
    if (event.competitionPath !== 'with_selection') {
      throw new BadRequestException('A written selection quiz can only be linked to an event configured with a selection round');
    }
    const isUsedByFinalRound = event.rounds.some((round) => String(round.quizId ?? '') === quizId);
    if (isUsedByFinalRound) {
      throw new BadRequestException('The selection examination must use a different quiz from every final competition round');
    }

    const selectionQuiz = await this.quizModel.findById(new Types.ObjectId(quizId));
    if (!selectionQuiz) throw new NotFoundException('Selection quiz not found in this school');
    if (selectionQuiz.programmeType !== 'competition_event') {
      throw new BadRequestException('Choose a competition quiz for the written selection round');
    }
    if (['live', 'completed', 'cancelled'].includes(selectionQuiz.status)) {
      throw new BadRequestException('A selection quiz that has started or ended cannot be linked to an event');
    }
    if (selectionQuiz.eventId && String(selectionQuiz.eventId) !== String(event._id)) {
      throw new BadRequestException('This quiz is already linked to another competition event');
    }
    const alreadyLinkedElsewhere = await this.eventModel.findOne({
      _id: { $ne: event._id },
      selectionQuizId: selectionQuiz._id,
    }).select('_id').lean();
    if (alreadyLinkedElsewhere) {
      throw new BadRequestException('This quiz is already used as the selection round for another competition');
    }

    const previousSelectionQuizId = event.selectionQuizId ? String(event.selectionQuizId) : undefined;
    const previousQuizEventId = selectionQuiz.eventId;
    selectionQuiz.eventId = event._id as Types.ObjectId;
    try {
      await selectionQuiz.save();
      event.selectionQuizId = selectionQuiz._id as Types.ObjectId;
      const savedEvent = await event.save();

      if (previousSelectionQuizId && previousSelectionQuizId !== String(selectionQuiz._id)) {
        await this.quizModel.updateOne(
          { _id: new Types.ObjectId(previousSelectionQuizId), eventId: event._id },
          { $unset: { eventId: 1 } },
        );
      }
      return savedEvent;
    } catch (error) {
      await this.quizModel.updateOne(
        { _id: selectionQuiz._id, eventId: event._id },
        previousQuizEventId
          ? { $set: { eventId: previousQuizEventId } }
          : { $unset: { eventId: 1 } },
      );
      throw error;
    }
  }

  async addRound(id: string, dto: EventRoundDto, userId?: string, role?: UserRole) {
    const event = await this.find(id);
    if (userId && role) this.assertCanManageEvent(event, userId, role);
    if (dto.questionCategoryMode === 'category_based' && !dto.questionCategories?.length) {
      throw new BadRequestException('Choose at least one question category for a category-based round');
    }
    event.rounds.push({
      name: dto.name.trim(),
      status: 'scheduled',
      format: dto.format ?? 'standard_qa',
      questionFormat: dto.questionFormat ?? 'mixed',
      answerMode: dto.answerMode ?? 'direct',
      questionCategoryMode: dto.questionCategoryMode ?? 'mixed',
      questionCategories: dto.questionCategories ?? [],
      questionTopics: dto.questionTopics ?? [],
      teamMechanics: dto.teamMechanics ?? [],
      timeLimitSeconds: dto.timeLimitSeconds ?? 30,
      correctPoints: dto.correctPoints ?? 10,
      wrongPenalty: dto.wrongPenalty ?? 0,
      timeBonusPoints: dto.timeBonusPoints ?? 0,
      negativeMarkingEnabled: dto.negativeMarkingEnabled ?? false,
      allowPass: dto.allowPass ?? false,
      allowSteal: dto.allowSteal ?? false,
      maxAttempts: dto.maxAttempts ?? 1,
      questionCount: dto.questionCount ?? 10,
      ...(dto.scheduledAt ? { scheduledAt: new Date(dto.scheduledAt) } : {}),
      ...(dto.quizId ? { quizId: new Types.ObjectId(dto.quizId) } : {}),
    } as never);
    return event.save();
  }

  async updateRound(id: string, roundIndex: number, dto: UpdateEventRoundDto, userId?: string, role?: UserRole) {
    const event = await this.find(id);
    if (userId && role) this.assertCanManageEvent(event, userId, role);
    if (!Number.isInteger(roundIndex) || roundIndex < 0 || roundIndex >= event.rounds.length) {
      throw new NotFoundException('Round not found');
    }
    const { status, scheduledAt, quizId, ...roundConfig } = dto;
    const nextCategoryMode = dto.questionCategoryMode ?? event.rounds[roundIndex].questionCategoryMode;
    const nextCategories = dto.questionCategories ?? event.rounds[roundIndex].questionCategories ?? [];
    if (nextCategoryMode === 'category_based' && !nextCategories.length) {
      throw new BadRequestException('Choose at least one question category for a category-based round');
    }
    if (status) event.rounds[roundIndex].status = status;
    if (scheduledAt) event.rounds[roundIndex].scheduledAt = new Date(scheduledAt);
    if (quizId) event.rounds[roundIndex].quizId = new Types.ObjectId(quizId);
    Object.assign(event.rounds[roundIndex], roundConfig);
    return event.save();
  }

  async addParticipant(id: string, dto: EventParticipantDto, recommendedBy: string, role: UserRole) {
    const event = await this.find(id);
    if (!event.applicationsOpen) throw new BadRequestException('Applications are closed for this event');
    if (event.participants.some((p) => p.status !== 'withdrawn' && p.name.toLowerCase() === dto.name.trim().toLowerCase())) {
      throw new BadRequestException('Participant is already registered');
    }
    const withdrawnExistingParticipant = dto.studentId
      ? event.participants.find((participant) => String(participant.studentId || '') === dto.studentId && participant.status === 'withdrawn')
      : undefined;
    if (event.participationMode === 'individual' && dto.type === 'student' && event.capacity > 0) {
      const activeStudents = event.participants.filter((participant) => participant.studentId && participant.status !== 'withdrawn').length;
      if (activeStudents >= event.capacity) {
        throw new BadRequestException(`This individual quiz is limited to ${event.capacity} students`);
      }
    }
    if (role === UserRole.HOUSE_COORDINATOR && event.participationMode === 'house') {
      throw new ForbiddenException('House competition candidates must be recommended by their class teachers before house selection');
    }
    if (role === UserRole.TEACHER && dto.type !== 'student') {
      throw new BadRequestException('Class teachers can recommend students only');
    }
    if (event.participationMode === 'individual' && dto.type !== 'student') {
      throw new BadRequestException('Individual quizzes accept student participants only');
    }
    if ((event.participationMode === 'house' || event.type === 'house') && dto.type !== 'student') {
      throw new BadRequestException('House events select student members from each house');
    }
    if ((event.participationMode === 'group' || event.type === 'group') && dto.type !== 'student') {
      throw new BadRequestException('Group competitions are formed from selected students');
    }
    if (dto.houseId) {
      const house = await this.houseModel.findOne({ _id: dto.houseId, isActive: true }).lean();
      if (!house) throw new BadRequestException('Choose an active school house');
      if ((event.participationMode === 'house' || event.type === 'house')
        && event.houseIds?.length
        && !event.houseIds.some((houseId) => String(houseId) === String(house._id))) {
        throw new ForbiddenException('This house is not participating in this event');
      }
    }
    let studentHouseId: Types.ObjectId | undefined;
    let studentClassId: Types.ObjectId | undefined;
    let studentClassName: string | undefined;
    let studentSection: string | undefined;
    if (dto.studentId) {
      if (event.participants.some((participant) => String(participant.studentId) === dto.studentId && participant.status !== 'withdrawn')) {
        throw new BadRequestException('This student has already been recommended');
      }
      const student = await this.studentModel.findById(dto.studentId).lean();
      if (!student || student.status !== 'active' || !student.currentClassId) {
        throw new BadRequestException('Choose an active student assigned to a class section');
      }
      if (event.scope === 'period' && event.timetableSlot && String(student.currentClassId) !== String(event.timetableSlot.classId)) {
        throw new ForbiddenException('Only students from the class section assigned to this period can participate');
      }
      if (event.classIds?.length && !event.classIds.some((classId) => String(classId) === String(student.currentClassId))) {
        throw new ForbiddenException('This student is not in an eligible class section for the competition');
      }
      if ((event.participationMode === 'house' || event.type === 'house') && !student.houseId) {
        throw new BadRequestException('Assign the student to a house before recommending them for a house event');
      }
      if (event.participationMode === 'house' || event.type === 'house') {
        const studentHouse = await this.houseModel.findOne({ _id: student.houseId, isActive: true }).select('_id').lean();
        if (!studentHouse) {
          throw new BadRequestException('The student must belong to an active school house');
        }
        if (dto.houseId && String(dto.houseId) !== String(student.houseId)) {
          throw new BadRequestException('A student must compete for their currently assigned school house');
        }
        if (!event.houseIds?.some((houseId) => String(houseId) === String(student.houseId))) {
          throw new ForbiddenException('This student belongs to a house that is not participating in this event');
        }
      }
      if (role === UserRole.TEACHER) {
        if (event.scope !== 'period') {
          const schoolClass = await this.classModel.findById(student.currentClassId).select('classTeacherId').lean();
          if (!schoolClass || String(schoolClass.classTeacherId || '') !== recommendedBy) {
            throw new ForbiddenException('Only the class teacher assigned to this section can recommend its students');
          }
        } else if (event.scope === 'period') {
          const slot = event.timetableSlot;
          if (!slot) {
            throw new ForbiddenException('Teachers can recommend students only for their assigned timetable period');
          }
          if (String(student.currentClassId) !== String(slot.classId)) {
            throw new ForbiddenException('You can recommend only students from the class-section assigned to this period');
          }
          const { schedules } = await this.academicManagement.findMyTimetables(recommendedBy, role);
          const hasExactAssignment = schedules.some((schedule) => {
            const classId = typeof schedule.classId === 'string' ? schedule.classId : schedule.classId._id.toString();
            const yearId = typeof schedule.academicYearId === 'string' ? schedule.academicYearId : schedule.academicYearId._id.toString();
            return classId === slot.classId
              && yearId === slot.academicYearId
              && schedule.sessionType === slot.sessionType
              && schedule.entries.some((entry) => {
                const periodId = typeof entry.periodId === 'string' ? entry.periodId : entry.periodId._id.toString();
                const subjectId = typeof entry.subjectId === 'string' ? entry.subjectId : entry.subjectId._id.toString();
                return periodId === slot.periodId
                  && subjectId === slot.subjectId
                  && entry.dayOfWeek === slot.dayOfWeek;
              });
          });
          if (!hasExactAssignment) {
            throw new ForbiddenException('Your timetable assignment for this subject and period could not be verified');
          }
        }
      }
      if (role === UserRole.HOUSE_COORDINATOR) {
        const assignedHouse = await this.houseModel.findOne({ coordinatorId: recommendedBy }).lean();
        if (!assignedHouse || String(student.houseId || '') !== String(assignedHouse._id)) {
          throw new BadRequestException('House coordinators can recommend only students in their assigned house');
        }
      }
      studentHouseId = student.houseId;
      if (student.currentClassId) {
        studentClassId = new Types.ObjectId(String(student.currentClassId));
        const studentClass = await this.classModel.findById(studentClassId).select('className section').lean();
        studentClassName = studentClass?.className;
        studentSection = studentClass?.section;
      }
    }

    const participantDetails = {
      name: dto.name.trim(),
      type: dto.type,
      studentId: dto.studentId ? new Types.ObjectId(dto.studentId) : undefined,
      classId: studentClassId,
      className: studentClassName,
      section: studentSection,
      houseId: dto.houseId ? new Types.ObjectId(dto.houseId) : studentHouseId,
      recommendedBy: new Types.ObjectId(recommendedBy),
      score: 0,
      selectionScore: 0,
      selectionScoreRecorded: false,
      status: 'registered',
      groupNumber: undefined,
      isCaptain: false,
      isViceCaptain: false,
    };
    if (withdrawnExistingParticipant) {
      Object.assign(withdrawnExistingParticipant, participantDetails);
    } else {
      event.participants.push(participantDetails as never);
    }
    return event.save();
  }

  async selectRankedIndividualParticipants(id: string, userId: string, role: UserRole) {
    const event = await this.find(id);
    this.assertCanManageEvent(event, userId, role);
    if (event.participationMode !== 'individual') throw new BadRequestException('Automatic individual selection is available only for individual competitions');
    if (event.applicationsOpen) throw new BadRequestException('Close recommendations before confirming individual qualification');
    const candidates = event.participants
      .filter((participant) => participant.studentId && participant.status !== 'withdrawn')
      .sort((a, b) => (b.selectionScore ?? 0) - (a.selectionScore ?? 0));
    if (!candidates.length) throw new BadRequestException('Add candidates and record their written selection scores first');
    if (candidates.some((participant) => !participant.selectionScoreRecorded)) {
      throw new BadRequestException('Record a written selection score for every individual candidate before qualification');
    }
    const passing = candidates.filter((participant) => (participant.selectionScore ?? 0) >= (event.selectionPassMarks ?? 0));
    const capacity = event.capacity > 0 ? event.capacity : passing.length;
    if (passing.length > capacity && (passing[capacity - 1]?.selectionScore ?? 0) === (passing[capacity]?.selectionScore ?? 0)) {
      throw new BadRequestException('A tie exists at the individual qualification cutoff. Review tied candidates manually before confirming selection.');
    }
    const selected = new Set(passing.slice(0, capacity));
    event.participants.forEach((participant) => {
      if (participant.status === 'withdrawn') return;
      participant.status = selected.has(participant) ? 'selected' : 'registered';
      participant.groupNumber = undefined;
      participant.isCaptain = false;
      participant.isViceCaptain = false;
    });
    event.qualificationConfirmed = false;
    return event.save();
  }

  async randomizeGroups(id: string, userId?: string, role?: UserRole) {
    const event = await this.find(id);
    if (userId && role) this.assertCanManageEvent(event, userId, role);
    if (event.participationMode === 'house' || event.type === 'house') {
      throw new BadRequestException('House events select ranked members separately within each existing house');
    }
    if (event.participationMode !== 'group' && event.type !== 'group') {
      throw new BadRequestException('Automatic group assignment is available only for group competitions');
    }
    if (event.applicationsOpen) {
      throw new BadRequestException('Close recommendations before assigning ranked groups');
    }
    const candidates = event.participants
      .filter((participant) => participant.studentId && participant.status !== 'withdrawn')
      .sort((a, b) => (b.selectionScore ?? 0) - (a.selectionScore ?? 0));
    if (!candidates.length) throw new BadRequestException('Add candidates and record their selection-round scores first');
    if (candidates.some((participant) => !participant.selectionScoreRecorded)) {
      throw new BadRequestException('Record a selection-round score for every group candidate before automatic assignment');
    }
    const activeGroupCount = Number(event.groupCount ?? 0);
    const membersPerGroup = Number(event.membersPerGroup ?? 0);
    if (!Number.isInteger(activeGroupCount) || activeGroupCount < 1
      || !Number.isInteger(membersPerGroup) || membersPerGroup < 1) {
      throw new BadRequestException('Configure a positive group count and maximum members per group before automatic assignment');
    }
    if (event.groupIds?.length && event.groupIds.length !== activeGroupCount) {
      throw new BadRequestException('The configured group count must match the number of linked competition groups');
    }
    const capacity = activeGroupCount * membersPerGroup;
    const passMark = event.selectionPassMarks ?? 0;
    const passingCandidates = candidates.filter((participant) => (participant.selectionScore ?? 0) >= passMark);
    if (!passingCandidates.length) {
      throw new BadRequestException(`No candidates reached the selection pass mark of ${passMark}`);
    }

    let selected = passingCandidates.slice(0, capacity);
    if (event.selectionMethod === 'section_quota') {
      // Give each represented class section an equal first allocation, then
      // distribute unused places by score across the remaining candidates.
      const sectionKey = (participant: (typeof passingCandidates)[number]) =>
        String(participant.classId || `${participant.className || 'Unknown'}-${participant.section || 'Unknown'}`);
      const sections = new Map<string, typeof passingCandidates>();
      for (const participant of passingCandidates) {
        const key = sectionKey(participant);
        const sectionCandidates = sections.get(key) ?? [];
        sectionCandidates.push(participant);
        sections.set(key, sectionCandidates);
      }

      const quota = Math.floor(capacity / sections.size);
      const quotaSelected: typeof passingCandidates = [];
      const quotaSelectedSet = new Set<(typeof passingCandidates)[number]>();
      if (quota > 0) {
        for (const sectionCandidates of sections.values()) {
          sectionCandidates.sort((a, b) => (b.selectionScore ?? 0) - (a.selectionScore ?? 0));
          const sectionSelected = sectionCandidates.slice(0, quota);
          if (
            sectionCandidates.length > quota &&
            (sectionCandidates[quota - 1]?.selectionScore ?? 0) === (sectionCandidates[quota]?.selectionScore ?? 0)
          ) {
            throw new BadRequestException('A tie exists at a class-section quota cutoff. Review the tied candidates manually before assigning groups.');
          }
          for (const participant of sectionSelected) {
            quotaSelected.push(participant);
            quotaSelectedSet.add(participant);
          }
        }
      }

      const remainingSlots = Math.max(0, capacity - quotaSelected.length);
      const remainingCandidates = passingCandidates
        .filter((participant) => !quotaSelectedSet.has(participant))
        .sort((a, b) => (b.selectionScore ?? 0) - (a.selectionScore ?? 0));
      if (
        remainingSlots > 0 &&
        remainingCandidates.length > remainingSlots &&
        (remainingCandidates[remainingSlots - 1]?.selectionScore ?? 0) === (remainingCandidates[remainingSlots]?.selectionScore ?? 0)
      ) {
        throw new BadRequestException('A tie exists at the remaining group qualification cutoff. Review the tied candidates manually before assigning groups.');
      }
      selected = [...quotaSelected, ...remainingCandidates.slice(0, remainingSlots)];
    } else if (
      passingCandidates.length > capacity &&
      (passingCandidates[capacity - 1]?.selectionScore ?? 0) === (passingCandidates[capacity]?.selectionScore ?? 0)
    ) {
      throw new BadRequestException('A tie exists at the group qualification cutoff. Review the tied candidates manually before assigning groups.');
    }
    const selectedSet = new Set(selected);
    event.participants.forEach((participant) => {
      if (participant.status === 'withdrawn') return;
      participant.status = selectedSet.has(participant) ? 'selected' : 'registered';
      participant.groupNumber = undefined;
      participant.isCaptain = false;
      participant.isViceCaptain = false;
    });
    // Shuffle qualified students before round-robin distribution so final group membership
    // is not predictable from written-exam rank, while preserving balanced group sizes.
    for (let index = selected.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(Math.random() * (index + 1));
      [selected[index], selected[swapIndex]] = [selected[swapIndex], selected[index]];
    }
    selected.forEach((participant, index) => {
      participant.groupNumber = (index % activeGroupCount) + 1;
    });

    // When the event uses pre-created CompetitionGroup records, synchronize
    // the ranked event roster into those event-specific group rosters.
    if (event.groupIds?.length) {
      const groups = await this.groupModel.find({ _id: { $in: event.groupIds } });
      const groupById = new Map(groups.map((group) => [String(group._id), group]));
      if (groups.length !== event.groupIds.length) {
        throw new BadRequestException('One or more linked competition groups could not be found');
      }
      for (let groupIndex = 0; groupIndex < event.groupIds.length; groupIndex += 1) {
        const group = groupById.get(String(event.groupIds[groupIndex]));
        if (!group) continue;
        const groupMembers = selected.filter((participant) => participant.groupNumber === groupIndex + 1);
        const globalRankByParticipant = new Map(selected.map((participant, index) => [participant, index + 1]));
        group.applicants = groupMembers.map((participant) => ({
          studentId: participant.studentId!,
          studentName: participant.name,
          className: `${participant.className || ''} ${participant.section || ''}`.trim() || undefined,
          appliedAt: new Date(),
          score: participant.selectionScore,
          rank: globalRankByParticipant.get(participant),
          status: 'selected',
          isCaptain: false,
          isViceCaptain: false,
        })) as never;
        group.captainId = undefined;
        group.viceCaptainId = undefined;
        await group.save();
      }
    }
    event.qualificationConfirmed = false;
    return event.save();
  }

  async selectRankedHouseMembers(id: string, userId: string, role: UserRole) {
    const event = await this.find(id);
    if (event.participationMode !== 'house') {
      throw new BadRequestException('Ranked house selection is available only for house competitions');
    }
    if (event.applicationsOpen) {
      throw new BadRequestException('Close recommendations before final house selection');
    }
    let eligibleHouseIds: string[];
    if (role === UserRole.HOUSE_COORDINATOR) {
      const assignedHouse = await this.houseModel.findOne({ coordinatorId: userId }).select('_id').lean();
      if (!assignedHouse) throw new ForbiddenException('No house is assigned to your coordinator account');
      if (event.houseIds?.length && !event.houseIds.some((houseId) => String(houseId) === String(assignedHouse._id))) {
        throw new ForbiddenException('Your house is not participating in this event');
      }
      eligibleHouseIds = [String(assignedHouse._id)];
    } else {
      this.assertCanManageEvent(event, userId, role);
      eligibleHouseIds = (event.houseIds || []).map((houseId) => String(houseId));
    }
    if (!eligibleHouseIds.length) throw new BadRequestException('No houses are configured for this event');
    const houseCandidates = event.participants.filter(
      (participant) => eligibleHouseIds.includes(String(participant.houseId || ''))
        && participant.studentId
        && participant.status !== 'withdrawn',
    );
    if (!houseCandidates.length) throw new BadRequestException('No recommended candidates are available for house selection');
    if (houseCandidates.some((participant) => !participant.selectionScoreRecorded)) {
      throw new BadRequestException('Record a selection-round score for every eligible house candidate before final selection');
    }

    for (const houseId of eligibleHouseIds) {
      const candidates = event.participants
        .filter((participant) => String(participant.houseId || '') === houseId && participant.studentId && participant.status !== 'withdrawn')
        .sort((a, b) => (b.selectionScore ?? 0) - (a.selectionScore ?? 0));
      const passMark = event.selectionPassMarks ?? 0;
      const passingCandidates = candidates.filter((participant) => (participant.selectionScore ?? 0) >= passMark);
      const memberLimit = Number(event.membersPerHouse || event.membersPerGroup || 0);
      if (!Number.isInteger(memberLimit) || memberLimit < 1) {
        throw new BadRequestException('Configure a positive maximum number of members per house before final selection');
      }
      if (
        passingCandidates.length > memberLimit &&
        (passingCandidates[memberLimit - 1]?.selectionScore ?? 0) === (passingCandidates[memberLimit]?.selectionScore ?? 0)
      ) {
        throw new BadRequestException('A tie exists at the house qualification cutoff. Review the tied candidates manually before confirming house members.');
      }
      const selectedCandidates = new Set(passingCandidates.slice(0, memberLimit));
      candidates.forEach((participant) => {
        participant.status = selectedCandidates.has(participant) ? 'selected' : 'registered';
        participant.groupNumber = undefined;
        participant.isCaptain = false;
      });
    }
    event.qualificationConfirmed = false;
    return event.save();
  }

  async confirmQualification(id: string, userId: string, role: UserRole) {
    const event = await this.find(id);
    this.assertCanManageEvent(event, userId, role);
    if (event.competitionPath !== 'with_selection') {
      throw new BadRequestException('Direct-final events do not require written-selection qualification');
    }
    if (event.applicationsOpen) {
      throw new BadRequestException('Close recommendations before confirming the final roster');
    }
    const candidates = event.participants.filter((participant) =>
      participant.studentId && participant.status !== 'withdrawn',
    );
    if (!candidates.length || candidates.some((participant) => !participant.selectionScoreRecorded)) {
      throw new BadRequestException('Every candidate must have a recorded written-selection score before qualification can be confirmed');
    }
    const selected = candidates.filter((participant) => participant.status === 'selected');
    if (!selected.length) throw new BadRequestException('Select at least one qualified participant before confirming');
    if (event.participationMode === 'individual') {
      if (event.capacity > 0 && selected.length > event.capacity) {
        throw new BadRequestException(`The individual roster exceeds its capacity of ${event.capacity}`);
      }
    } else if (event.participationMode === 'group') {
      const capacity = Number(event.groupCount) * Number(event.membersPerGroup);
      if (!Number.isInteger(capacity) || capacity < 1 || selected.length > capacity) {
        throw new BadRequestException('The selected group roster exceeds the configured group capacity');
      }
      if (selected.some((participant) => !participant.groupNumber || participant.groupNumber > event.groupCount)) {
        throw new BadRequestException('Assign every selected student to a valid group before confirming qualification');
      }
      const counts = new Map<number, number>();
      selected.forEach((participant) => counts.set(participant.groupNumber!, (counts.get(participant.groupNumber!) ?? 0) + 1));
      if ([...counts.values()].some((count) => count > event.membersPerGroup)) {
        throw new BadRequestException('A group exceeds its configured member limit');
      }
    } else if (event.participationMode === 'house') {
      const limit = Number(event.membersPerHouse || event.membersPerGroup);
      for (const houseId of event.houseIds ?? []) {
        const houseMembers = selected.filter((participant) => String(participant.houseId || '') === String(houseId));
        if (!houseMembers.length || houseMembers.length > limit) {
          throw new BadRequestException('Every participating house must have at least one selected member and stay within its member limit');
        }
      }
    }
    event.qualificationConfirmed = true;
    return event.save();
  }

  async updateScore(id: string, participantIndex: number, dto: EventScoreDto, userId?: string, role?: UserRole) {
    const event = await this.find(id);
    if (userId && role === UserRole.HOUSE_COORDINATOR) {
      if (event.participationMode !== 'house') throw new ForbiddenException('House coordinators can score only house competitions');
      const assignedHouse = await this.houseModel.findOne({ coordinatorId: userId }).select('_id').lean();
      const participantHouseId = event.participants[participantIndex]?.houseId;
      if (!assignedHouse || String(participantHouseId || '') !== String(assignedHouse._id)) {
        throw new ForbiddenException('You can score candidates only in your assigned house');
      }
    } else if (userId && role) {
      this.assertCanManageEvent(event, userId, role);
    }
    if (!Number.isInteger(participantIndex) || participantIndex < 0 || participantIndex >= event.participants.length) {
      throw new NotFoundException('Participant not found');
    }
    if (dto.score > (event.selectionTotalMarks ?? 100)) {
      throw new BadRequestException(`Selection score cannot exceed the configured total of ${event.selectionTotalMarks ?? 100} marks`);
    }
    event.participants[participantIndex].selectionScore = dto.score;
    event.participants[participantIndex].selectionScoreRecorded = true;
    event.qualificationConfirmed = false;
    return event.save();
  }

  async updateParticipantStatus(
    id: string,
    participantIndex: number,
    dto: EventParticipantStatusDto,
    userId?: string,
    role?: UserRole,
  ) {
    const event = await this.find(id);
    if (!Number.isInteger(participantIndex) || participantIndex < 0 || participantIndex >= event.participants.length) {
      throw new NotFoundException('Participant not found');
    }
    const participant = event.participants[participantIndex];
    if (userId && role === UserRole.HOUSE_COORDINATOR) {
      if (event.participationMode !== 'house') throw new ForbiddenException('House coordinators can manage only house event participants');
      const assignedHouse = await this.houseModel.findOne({ coordinatorId: userId }).select('_id').lean();
      if (!assignedHouse || String(participant.houseId || '') !== String(assignedHouse._id)) {
        throw new ForbiddenException('You can manage only candidates in your assigned house');
      }
    } else if (userId && role) {
      this.assertCanManageEvent(event, userId, role);
    }
    const previousGroupNumber = participant.groupNumber;
    const nextStatus = dto.status ?? participant.status;
    const activeGroupCount = event.groupCount;
    const totalPlaces = event.participationMode === 'individual'
      ? (event.capacity > 0 ? event.capacity : Number.POSITIVE_INFINITY)
      : activeGroupCount * event.membersPerGroup;
    const selectedCount = event.participants.filter((item, index) => index !== participantIndex && item.status === 'selected').length;

    if (nextStatus === 'selected' && participant.status !== 'selected' && event.participationMode !== 'house' && event.type !== 'house' && selectedCount >= totalPlaces) {
      throw new BadRequestException('All group places have been filled');
    }
    if (nextStatus === 'selected' && participant.status !== 'selected' && (event.participationMode === 'house' || event.type === 'house')) {
      if (!participant.houseId) {
        throw new BadRequestException('Assign this student to a house before selecting them');
      }
      const participatingHouse = event.houseIds?.some((houseId) => String(houseId) === String(participant.houseId));
      if (!participatingHouse) {
        throw new BadRequestException('This student is assigned to a house that is not participating in this event');
      }
      const activeHouse = await this.houseModel.findOne({ _id: participant.houseId, isActive: true }).select('_id').lean();
      if (!activeHouse) {
        throw new BadRequestException('The student’s assigned house is inactive or unavailable');
      }
      const houseMemberCount = event.participants.filter(
        (item, index) => index !== participantIndex && item.status === 'selected' && String(item.houseId) === String(participant.houseId),
      ).length;
      if (houseMemberCount >= (event.membersPerHouse || event.membersPerGroup)) {
        throw new BadRequestException('This house has reached its configured member limit');
      }
    }

    const isHouseEvent = event.participationMode === 'house' || event.type === 'house';
    const isGroupEvent = event.participationMode === 'group' || event.type === 'group';

    // A student's permanent house assignment may change after recommendation.
    // Never let an old event snapshot select or appoint leadership for the
    // wrong house; event rosters remain separate from permanent house records.
    if (isHouseEvent && (nextStatus === 'selected' || dto.isCaptain === true || dto.isViceCaptain === true)) {
      if (!participant.studentId || !participant.houseId) {
        throw new BadRequestException('A house competition member must have a student and an assigned house');
      }
      const student = await this.studentModel.findById(participant.studentId).select('houseId status').lean();
      if (!student || student.status !== 'active' || String(student.houseId || '') !== String(participant.houseId)) {
        throw new BadRequestException('The student’s house assignment has changed. Refresh the participant roster before selecting this student');
      }
      const activeHouse = await this.houseModel.findOne({ _id: participant.houseId, isActive: true }).select('_id').lean();
      if (!activeHouse || !event.houseIds?.some((houseId) => String(houseId) === String(participant.houseId))) {
        throw new BadRequestException('The student’s assigned house is inactive or is not participating in this event');
      }
    }

    if (dto.groupNumber !== undefined) {
      if (!isGroupEvent) throw new BadRequestException('Group numbers can be assigned only in group competitions');
      if (dto.groupNumber !== null && participant.status !== 'selected' && nextStatus !== 'selected') {
        throw new BadRequestException('Select the participant before assigning them to a competition group');
      }
      if (dto.groupNumber !== null && (dto.groupNumber < 1 || dto.groupNumber > activeGroupCount)) {
        throw new BadRequestException('Choose a group within the configured group limit');
      }
      if (dto.groupNumber !== null) {
        const groupMemberCount = event.participants.filter(
          (item, index) => index !== participantIndex && item.status === 'selected' && item.groupNumber === dto.groupNumber,
        ).length;
        const configuredGroup = event.groupIds?.[dto.groupNumber - 1]
          ? await this.groupModel.findById(event.groupIds[dto.groupNumber - 1]).select('maxMembers').lean()
          : null;
        const effectiveLimit = Math.min(event.membersPerGroup, configuredGroup?.maxMembers ?? event.membersPerGroup);
        if (groupMemberCount >= effectiveLimit) {
          throw new BadRequestException(`This group has reached its member limit of ${effectiveLimit}`);
        }
      }
      if (participant.groupNumber !== dto.groupNumber) {
        participant.isCaptain = false;
        participant.isViceCaptain = false;
      }
      participant.groupNumber = dto.groupNumber ?? undefined;
    }
    if (dto.status !== undefined) participant.status = dto.status;
    event.qualificationConfirmed = false;
    const leadershipChanges = dto.isCaptain !== undefined || dto.isViceCaptain !== undefined;
    if (leadershipChanges && nextStatus !== 'selected') {
      throw new BadRequestException('Only selected participants can be assigned as captain or vice-captain');
    }
    if (leadershipChanges && !isHouseEvent && !isGroupEvent) {
      throw new BadRequestException('Leadership assignment is available only for group or house competitions');
    }
    if (leadershipChanges && isGroupEvent && !participant.groupNumber) {
      throw new BadRequestException('Assign this student to a group before assigning team leadership');
    }
    if (leadershipChanges && isHouseEvent && !participant.houseId) {
      throw new BadRequestException('This student must belong to a house before assigning house leadership');
    }
    if (dto.isCaptain === true || dto.isViceCaptain === true) {
      const assigningCaptain = dto.isCaptain === true;
      event.participants.forEach((item, index) => {
        if (index === participantIndex) return;
        const sameTeam = isHouseEvent
          ? String(item.houseId || '') === String(participant.houseId || '')
          : item.groupNumber === participant.groupNumber;
        if (!sameTeam) return;
        if (assigningCaptain) item.isCaptain = false;
        else item.isViceCaptain = false;
      });
      if (assigningCaptain) {
        participant.isViceCaptain = false;
        participant.isCaptain = true;
      } else {
        participant.isCaptain = false;
        participant.isViceCaptain = true;
      }
    }
    if (dto.isCaptain === false) participant.isCaptain = false;
    if (dto.isViceCaptain === false) participant.isViceCaptain = false;
    if (nextStatus !== 'selected') {
      participant.isCaptain = false;
      participant.isViceCaptain = false;
      participant.groupNumber = undefined;
    }
    const savedEvent = await event.save();
    if (isGroupEvent && event.groupIds?.length && participant.studentId) {
      const syncGroup = async (groupNumber: number, shouldInclude: boolean) => {
        const groupId = event.groupIds[groupNumber - 1];
        if (!groupId) return;
        const group = await this.groupModel.findById(groupId);
        if (!group) return;
        const applicant = group.applicants.find((item) => String(item.studentId) === String(participant.studentId));
        if (!shouldInclude) {
          if (applicant) group.applicants = group.applicants.filter((item) => String(item.studentId) !== String(participant.studentId)) as never;
          if (String(group.captainId || '') === String(participant.studentId)) group.captainId = undefined;
          if (String(group.viceCaptainId || '') === String(participant.studentId)) group.viceCaptainId = undefined;
          await group.save();
          return;
        }
        if (!applicant) {
          group.applicants.push({
            studentId: participant.studentId,
            studentName: participant.name,
            className: `${participant.className || ''} ${participant.section || ''}`.trim() || undefined,
            appliedAt: new Date(),
            score: participant.selectionScore,
            status: 'selected',
            isCaptain: Boolean(participant.isCaptain),
            isViceCaptain: Boolean(participant.isViceCaptain),
          } as never);
        } else {
          applicant.status = participant.status === 'selected' ? 'selected' : 'waitlisted';
          applicant.score = participant.selectionScore;
          applicant.isCaptain = Boolean(participant.isCaptain && participant.status === 'selected');
          applicant.isViceCaptain = Boolean(participant.isViceCaptain && participant.status === 'selected');
        }
        if (participant.isCaptain && participant.status === 'selected') {
          group.applicants.forEach((item) => {
            if (String(item.studentId) !== String(participant.studentId)) item.isCaptain = false;
          });
          group.captainId = participant.studentId;
        } else if (String(group.captainId || '') === String(participant.studentId)) {
          group.captainId = undefined;
        }
        if (participant.isViceCaptain && participant.status === 'selected') {
          group.applicants.forEach((item) => {
            if (String(item.studentId) !== String(participant.studentId)) item.isViceCaptain = false;
          });
          group.viceCaptainId = participant.studentId;
        } else if (String(group.viceCaptainId || '') === String(participant.studentId)) {
          group.viceCaptainId = undefined;
        }
        await group.save();
      };
      if (previousGroupNumber && previousGroupNumber !== participant.groupNumber) {
        await syncGroup(previousGroupNumber, false);
      }
      if (participant.groupNumber) {
        await syncGroup(participant.groupNumber, participant.status === 'selected');
      }
    }
    return savedEvent;
  }

  private assertCanManageEvent(event: QuizEvent, userId: string, role: UserRole) {
    if ((ACADEMIC_STAFF_ROLES as readonly UserRole[]).includes(role)) return;
    if (role === UserRole.ECA_COORDINATOR || role === UserRole.QUIZ_CLUB_COACH || role === UserRole.QUIZ_COORDINATOR || role === UserRole.QUIZ_ORGANIZER) {
      if (event.scope === 'period' || event.scope === 'subject') {
        throw new ForbiddenException('ECA and quiz coordinators/organizers cannot manage period/subject-teacher events');
      }
      return;
    }
    if (String(event.createdBy || '') === userId) return;
    if (event.organizerIds?.some((id) => String(id) === userId)) return;
    throw new ForbiddenException('You are not an assigned organizer for this event');
  }

  private async find(id: string) {
    if (!isValidObjectId(id)) throw new BadRequestException('Invalid event ID');
    const event = await this.eventModel.findById(id);
    if (!event) throw new NotFoundException('Event not found');
    return event;
  }
}