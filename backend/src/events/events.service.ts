import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import { QuizEvent } from './schemas/event.schema.js';
import { ACADEMIC_STAFF_ROLES, UserRole } from '../users/schemas/user.schema.js';
import { AcademicManagementService } from '../academic-management/academic-management.service.js';
import { AcademicSessionType } from '../academic-management/schemas/period.schema.js';
import { TimetableDay } from '../academic-management/schemas/timetable.schema.js';
import { Student } from '../students/schemas/student.schema.js';
import { SchoolClass } from '../classes/schemas/class.schema.js';
import { House } from '../houses/schemas/house.schema.js';
import { CompetitionGroup } from '../houses/schemas/competition-group.schema.js';
import { CreateCompetitionGroupDto } from '../houses/dto/houses-groups.dto.js';
import {
  CreateEventDto,
  EventParticipantDto,
  EventParticipantStatusDto,
  EventRoundDto,
  EventScoreDto,
  UpdateEventDto,
  UpdateEventRoundDto,
} from './dto/events.dto.js';

@Injectable()
export class EventsService {
  constructor(
    @InjectModel(QuizEvent.name) private readonly eventModel: Model<QuizEvent>,
    @InjectModel(Student.name) private readonly studentModel: Model<Student>,
    @InjectModel(SchoolClass.name) private readonly classModel: Model<SchoolClass>,
    @InjectModel(House.name) private readonly houseModel: Model<House>,
    @InjectModel(CompetitionGroup.name) private readonly groupModel: Model<CompetitionGroup>,
    private readonly academicManagement: AcademicManagementService,
  ) {}

  async create(dto: CreateEventDto, role: UserRole, userId: string) {
    if (dto.type === 'house' && dto.groupCount > 4) {
      throw new BadRequestException('A house event can include at most the four school houses');
    }
    if (role === UserRole.TEACHER && dto.type === 'classroom' && !dto.timetableSlot) {
      throw new BadRequestException('Choose an assigned timetable period for a classroom quiz');
    }
    if (role === UserRole.TEACHER && dto.timetableSlot) {
      const { schedules } = await this.academicManagement.findMyTimetables(userId, role);
      const slot = dto.timetableSlot;
      const isAssigned = schedules.some((schedule) => {
        const classId = typeof schedule.classId === 'string' ? schedule.classId : schedule.classId._id.toString();
        const yearId = typeof schedule.academicYearId === 'string' ? schedule.academicYearId : schedule.academicYearId._id.toString();
        return classId === slot.classId && yearId === slot.academicYearId && schedule.sessionType === slot.sessionType
          && schedule.entries.some((entry) => {
            const periodId = typeof entry.periodId === 'string' ? entry.periodId : entry.periodId._id.toString();
            const subjectId = typeof entry.subjectId === 'string' ? entry.subjectId : entry.subjectId._id.toString();
            return periodId === slot.periodId && subjectId === slot.subjectId && entry.dayOfWeek === slot.dayOfWeek;
          });
      });
      if (!isAssigned) {
        throw new BadRequestException('Choose a subject and period from your published timetable');
      }
    }

    const groupSetupMode = dto.groupSetupMode ?? 'configure_later';
    const requestedGroupIds = [...new Set(dto.groupIds ?? [])];
    const requestedHouseIds = [...new Set(dto.houseIds ?? [])];
    const newGroupNames = [...new Set((dto.newGroupNames ?? []).map((name) => name.trim()).filter(Boolean))];
    if (dto.type !== 'house' && requestedHouseIds.length) {
      throw new BadRequestException('Existing houses can only be selected for house events');
    }
    if (requestedHouseIds.length > dto.groupCount) {
      throw new BadRequestException('Selected houses exceed the configured maximum group count');
    }
    if (requestedHouseIds.length) {
      const selectedHouses = await this.houseModel.find({
        _id: { $in: requestedHouseIds.map((id) => new Types.ObjectId(id)) },
        isActive: true,
      }).lean();
      if (selectedHouses.length !== requestedHouseIds.length) {
        throw new BadRequestException('One or more selected houses are inactive or unavailable');
      }
    }

    if (dto.type !== 'group' && (requestedGroupIds.length || newGroupNames.length || groupSetupMode !== 'configure_later')) {
      throw new BadRequestException('Competition groups can only be configured for group events');
    }
    if (groupSetupMode === 'select_existing') {
      if (!requestedGroupIds.length) throw new BadRequestException('Select at least one existing competition group');
      if (requestedGroupIds.length > dto.groupCount) throw new BadRequestException('Selected groups exceed the configured maximum group count');
      const existingGroups = await this.groupModel.find({
        _id: { $in: requestedGroupIds.map((id) => new Types.ObjectId(id)) },
        isActive: true,
        $or: [{ eventId: { $exists: false } }, { eventId: null }],
      }).lean();
      if (existingGroups.length !== requestedGroupIds.length) {
        throw new BadRequestException('One or more groups are inactive, unavailable, or already assigned to another event');
      }
      if (existingGroups.some((group) => group.applicants.filter((applicant) => applicant.status === 'selected').length > dto.membersPerGroup)) {
        throw new BadRequestException('Configured members per group is lower than the number of members already selected in an existing group');
      }
    } else if (requestedGroupIds.length) {
      throw new BadRequestException('Existing group IDs are allowed only when selecting existing groups');
    }
    if (groupSetupMode === 'create_new') {
      if (!newGroupNames.length) throw new BadRequestException('Enter at least one name for the new competition groups');
      if (newGroupNames.length > dto.groupCount) throw new BadRequestException('New group names exceed the configured maximum group count');
    } else if (newGroupNames.length) {
      throw new BadRequestException('New group names are allowed only when create new groups is selected');
    }

    const organizerIds = Array.from(
      new Set([...(dto.organizerIds ?? []), userId]),
    ).map((id) => new Types.ObjectId(id));

    const event = await this.eventModel.create({
      ...dto,
      groupSetupMode,
      groupIds: [],
      houseIds: requestedHouseIds.map((id) => new Types.ObjectId(id)),
      academicYearId: dto.academicYearId
        ? new Types.ObjectId(dto.academicYearId)
        : dto.timetableSlot?.academicYearId
          ? new Types.ObjectId(dto.timetableSlot.academicYearId)
          : undefined,
      createdBy: new Types.ObjectId(userId),
      organizerIds,
      scheduledAt: new Date(dto.scheduledAt),
      status: 'upcoming',
      rounds: [{ name: 'Preliminary', status: 'scheduled' }],
    });

    if (groupSetupMode === 'select_existing') {
      await this.groupModel.updateMany(
        { _id: { $in: requestedGroupIds.map((id) => new Types.ObjectId(id)) } },
        { $set: { eventId: event._id, academicYearId: event.academicYearId, maxMembers: event.membersPerGroup } },
      );
      event.groupIds = requestedGroupIds.map((id) => new Types.ObjectId(id));
    } else if (groupSetupMode === 'create_new') {
      const createdGroups = await this.groupModel.insertMany(newGroupNames.map((name, index) => ({
        name,
        code: `EVT-${String(event._id).slice(-6)}-${index + 1}`,
        eventId: event._id,
        academicYearId: event.academicYearId,
        competitionCategory: event.competitionCategory,
        minMembers: 1,
        maxMembers: event.membersPerGroup,
        selectionMethod: 'teacher_selection',
        autoSelect: false,
        createdBy: new Types.ObjectId(userId),
        applicants: [],
      })));
      event.groupIds = createdGroups.map((group) => group._id);
    }
    return event.save();
  }

  async findAll() {
    return this.eventModel
      .find()
      .populate('participants.recommendedBy', 'displayName username')
      .populate('participants.studentId', 'firstName middleName lastName admissionNumber profileImage currentClassId')
      .populate('participants.houseId', 'name color')
      .populate('groupIds', 'name code maxMembers applicants captainId')
      .populate('houseIds', 'name color')
      .populate('groupIds.applicants.studentId', 'firstName middleName lastName admissionNumber profileImage currentClassId')
      .populate('organizerIds', 'displayName username role')
      .sort({ scheduledAt: 1 })
      .lean();
  }

  async findOne(id: string) {
    if (!isValidObjectId(id)) throw new BadRequestException('Invalid event ID');
    const event = await this.eventModel
      .findById(id)
      .populate('participants.recommendedBy', 'displayName username')
      .populate('participants.studentId', 'firstName middleName lastName admissionNumber profileImage currentClassId')
      .populate('participants.houseId', 'name color')
      .populate('groupIds', 'name code maxMembers applicants captainId')
      .populate('houseIds', 'name color')
      .populate('groupIds.applicants.studentId', 'firstName middleName lastName admissionNumber profileImage currentClassId')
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
    if ((dto.type ?? event.type) === 'house' && (dto.groupCount ?? event.groupCount) > 4) {
      throw new BadRequestException('A house event can include at most the four school houses');
    }
    const { organizerIds, academicYearId, scheduledAt, groupIds, houseIds, newGroupNames, ...rest } = dto;
    Object.assign(event, rest);
    if (scheduledAt) event.scheduledAt = new Date(scheduledAt);
    if (academicYearId) event.academicYearId = new Types.ObjectId(academicYearId);
    if (organizerIds) event.organizerIds = organizerIds.map((oid) => new Types.ObjectId(oid));
    if (houseIds !== undefined) {
      if (event.type !== 'house' && houseIds.length) throw new BadRequestException('Existing houses can only be selected for house events');
      if (houseIds.length > event.groupCount) throw new BadRequestException('Selected houses exceed the configured maximum group count');
      const uniqueHouseIds = [...new Set(houseIds)];
      const selectedHouses = uniqueHouseIds.length ? await this.houseModel.find({
        _id: { $in: uniqueHouseIds.map((id) => new Types.ObjectId(id)) },
        isActive: true,
      }).lean() : [];
      if (selectedHouses.length !== uniqueHouseIds.length) throw new BadRequestException('One or more selected houses are unavailable');
      event.houseIds = uniqueHouseIds.map((id) => new Types.ObjectId(id));
    }

    if (event.houseIds?.length && event.groupCount < event.houseIds.length) {
      throw new BadRequestException('Maximum group count cannot be lower than the number of selected houses');
    }
    if (groupIds === undefined && event.groupIds?.length && event.groupCount < event.groupIds.length) {
      throw new BadRequestException('Maximum group count cannot be lower than the number of groups already assigned');
    }
    if (dto.membersPerGroup !== undefined && event.groupIds?.length) {
      const selectedGroupIds = event.groupIds.map((id) => new Types.ObjectId(String(id)));
      const selectedGroups = await this.groupModel.find({ _id: { $in: selectedGroupIds } }).lean();
      if (selectedGroups.some((group) => group.applicants.filter((applicant) => applicant.status === 'selected').length > dto.membersPerGroup)) {
        throw new BadRequestException('Members per group cannot be reduced below the current selected member count');
      }
      await this.groupModel.updateMany({ _id: { $in: selectedGroupIds } }, { $set: { maxMembers: dto.membersPerGroup } });
    }

    if (groupIds !== undefined || newGroupNames !== undefined || dto.groupSetupMode !== undefined) {
      const previousGroupIds = (event.groupIds ?? []).map((id) => new Types.ObjectId(String(id)));
      const mode = dto.groupSetupMode ?? event.groupSetupMode ?? 'configure_later';
      const ids = [...new Set(groupIds ?? [])];
      const names = [...new Set((newGroupNames ?? []).map((name) => name.trim()).filter(Boolean))];
      if (event.type !== 'group' && (ids.length || names.length || mode !== 'configure_later')) {
        throw new BadRequestException('Competition groups can only be configured for group events');
      }
      if (mode === 'select_existing') {
        if (!ids.length) throw new BadRequestException('Select at least one existing competition group');
        if (ids.length > event.groupCount) throw new BadRequestException('Selected groups exceed the configured maximum group count');
        const groups = await this.groupModel.find({
          _id: { $in: ids.map((id) => new Types.ObjectId(id)) },
          isActive: true,
          $or: [{ eventId: { $exists: false } }, { eventId: null }, { eventId: event._id }],
        }).lean();
        if (groups.length !== ids.length) throw new BadRequestException('One or more selected groups are unavailable');
        const retained = new Set(ids);
        const released = previousGroupIds.filter((id) => !retained.has(id.toString()));
        if (released.length) {
          await this.groupModel.updateMany(
            { _id: { $in: released }, eventId: event._id },
            { $unset: { eventId: 1 } },
          );
        }
        await this.groupModel.updateMany({ _id: { $in: ids.map((id) => new Types.ObjectId(id)) } }, {
          $set: { eventId: event._id, academicYearId: event.academicYearId, maxMembers: event.membersPerGroup },
        });
        event.groupIds = ids.map((id) => new Types.ObjectId(id));
      } else if (mode === 'create_new') {
        if (!names.length) throw new BadRequestException('Enter at least one name for the new competition groups');
        if (names.length > event.groupCount) throw new BadRequestException('New group names exceed the configured maximum group count');
        if (previousGroupIds.length) {
          await this.groupModel.updateMany(
            { _id: { $in: previousGroupIds }, eventId: event._id },
            { $unset: { eventId: 1 } },
          );
        }
        const createdGroups = await this.groupModel.insertMany(names.map((name, index) => ({
          name, code: `EVT-${String(event._id).slice(-6)}-${Date.now().toString().slice(-4)}-${index + 1}`,
          eventId: event._id, academicYearId: event.academicYearId, competitionCategory: event.competitionCategory,
          minMembers: 1, maxMembers: event.membersPerGroup, selectionMethod: 'teacher_selection',
          autoSelect: false, createdBy: new Types.ObjectId(userId), applicants: [],
        })));
        event.groupIds = createdGroups.map((group) => group._id);
      } else {
        if (previousGroupIds.length) {
          await this.groupModel.updateMany(
            { _id: { $in: previousGroupIds }, eventId: event._id },
            { $unset: { eventId: 1 } },
          );
        }
        event.groupIds = [];
      }
      event.groupSetupMode = mode;
    }
    return event.save();
  }

  async createGroupForEvent(id: string, dto: CreateCompetitionGroupDto, userId: string, role: UserRole) {
    const event = await this.find(id);
    this.assertCanManageEvent(event, userId, role);
    if (event.type !== 'group') throw new BadRequestException('Competition groups can only be added to group events');
    const currentCount = await this.groupModel.countDocuments({ eventId: event._id, isActive: true });
    if (currentCount >= event.groupCount) throw new BadRequestException(`This event allows a maximum of ${event.groupCount} groups`);
    if ((dto.minMembers ?? 1) > event.membersPerGroup) {
      throw new BadRequestException(`Minimum group size cannot exceed the event limit of ${event.membersPerGroup} members`);
    }

    const group = await this.groupModel.create({
      name: dto.name.trim(),
      code: dto.code?.trim().toUpperCase(),
      description: dto.description?.trim(),
      color: dto.color,
      eventId: event._id,
      academicYearId: event.academicYearId,
      competitionCategory: event.competitionCategory,
      minMembers: dto.minMembers ?? 1,
      maxMembers: event.membersPerGroup,
      selectionMethod: dto.selectionMethod ?? 'teacher_selection',
      tieBreakerRule: dto.tieBreakerRule ?? 'earliest_submission',
      minQualifyingMarks: dto.minQualifyingMarks ?? 0,
      autoSelect: dto.autoSelect ?? false,
      selectionQuizId: dto.selectionQuizId ? new Types.ObjectId(dto.selectionQuizId) : undefined,
      createdBy: new Types.ObjectId(userId),
      applicants: [],
    });
    event.groupIds = [...(event.groupIds ?? []), group._id];
    event.groupSetupMode = 'create_new';
    await event.save();
    return group;
  }

  async addRound(id: string, dto: EventRoundDto, userId?: string, role?: UserRole) {
    const event = await this.find(id);
    if (userId && role) this.assertCanManageEvent(event, userId, role);
    event.rounds.push({
      name: dto.name.trim(),
      status: 'scheduled',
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
    if (dto.status) event.rounds[roundIndex].status = dto.status;
    if (dto.scheduledAt) event.rounds[roundIndex].scheduledAt = new Date(dto.scheduledAt);
    if (dto.quizId) event.rounds[roundIndex].quizId = new Types.ObjectId(dto.quizId);
    return event.save();
  }

  async addParticipant(id: string, dto: EventParticipantDto, recommendedBy: string, role: UserRole) {
    const event = await this.find(id);
    if (!event.applicationsOpen) throw new BadRequestException('Applications are closed for this event');
    if (event.capacity > 0 && event.participants.filter((p) => p.status !== 'withdrawn').length >= event.capacity) {
      throw new BadRequestException('Event capacity has been reached');
    }
    if (event.participants.some((p) => p.name.toLowerCase() === dto.name.trim().toLowerCase())) {
      throw new BadRequestException('Participant is already registered');
    }
    if (role === UserRole.TEACHER && dto.type !== 'student') {
      throw new BadRequestException('Class teachers can recommend students only');
    }
    if (event.type === 'house' && dto.type !== 'student') {
      throw new BadRequestException('House events select student members from each house');
    }
    if (event.type === 'group') {
      throw new BadRequestException('Recommend students directly to a competition group');
    }
    if (dto.houseId) {
      const house = await this.houseModel.findById(dto.houseId).lean();
      if (!house) throw new BadRequestException('Choose an existing school house');
    }
    let studentHouseId: Types.ObjectId | undefined;
    if (dto.studentId) {
      if (event.participants.some((participant) => String(participant.studentId) === dto.studentId)) {
        throw new BadRequestException('This student has already been recommended');
      }
      const student = await this.studentModel.findById(dto.studentId).lean();
      if (!student || student.status !== 'active' || !student.currentClassId) {
        throw new BadRequestException('Choose an active student assigned to a class section');
      }
      if (event.type === 'house' && !student.houseId) {
        throw new BadRequestException('Assign the student to a house before recommending them for a house event');
      }
      if (event.type === 'house' && event.houseIds?.length && !event.houseIds.some((houseId) => String(houseId) === String(student.houseId))) {
        throw new BadRequestException('This student belongs to a house that was not selected for the event');
      }
      const participantSlot = dto.timetableSlot ?? event.timetableSlot;
      if (role === UserRole.TEACHER && event.type === 'classroom') {
        if (!participantSlot || String(student.currentClassId) !== participantSlot.classId) {
          throw new BadRequestException('Choose a student from the class section assigned to the selected timetable period');
        }
        if (event.academicYearId && String(event.academicYearId) !== participantSlot.academicYearId) {
          throw new BadRequestException('The selected timetable period must belong to this event academic year');
        }
        const { schedules } = await this.academicManagement.findMyTimetables(
          recommendedBy,
          role,
          participantSlot.academicYearId,
          participantSlot.sessionType as AcademicSessionType,
          participantSlot.dayOfWeek as TimetableDay,
        );
        const isAssigned = schedules.some((schedule) => {
          const classId = typeof schedule.classId === 'string' ? schedule.classId : schedule.classId._id.toString();
          const yearId = typeof schedule.academicYearId === 'string' ? schedule.academicYearId : schedule.academicYearId._id.toString();
          return classId === participantSlot.classId && yearId === participantSlot.academicYearId
            && schedule.sessionType === participantSlot.sessionType
            && schedule.entries.some((entry) => {
              const periodId = typeof entry.periodId === 'string' ? entry.periodId : entry.periodId._id.toString();
              const subjectId = typeof entry.subjectId === 'string' ? entry.subjectId : entry.subjectId._id.toString();
              return periodId === participantSlot.periodId && subjectId === participantSlot.subjectId
                && entry.dayOfWeek === participantSlot.dayOfWeek;
            });
        });
        if (!isAssigned) {
          throw new ForbiddenException('You can recommend students only from your assigned subject and period');
        }
      } else if (role === UserRole.TEACHER) {
        const schoolClass = await this.classModel.findById(student.currentClassId).lean();
        if (!schoolClass || String(schoolClass.classTeacherId) !== recommendedBy) {
          throw new BadRequestException('Class teachers can recommend only students from their assigned sections');
        }
      }
      if (role === UserRole.HOUSE_COORDINATOR) {
        const assignedHouse = await this.houseModel.findOne({ coordinatorId: recommendedBy }).lean();
        if (!assignedHouse || String(student.houseId || '') !== String(assignedHouse._id)) {
          throw new BadRequestException('House coordinators can recommend only students in their assigned house');
        }
      }
      studentHouseId = student.houseId;
    }

    event.participants.push({
      name: dto.name.trim(),
      type: dto.type,
      studentId: dto.studentId ? new Types.ObjectId(dto.studentId) : undefined,
      houseId: dto.houseId ? new Types.ObjectId(dto.houseId) : studentHouseId,
      timetableSlot: dto.timetableSlot ?? (event.type === 'classroom' ? event.timetableSlot : undefined),
      recommendedBy: new Types.ObjectId(recommendedBy),
      score: 0,
      status: 'registered',
    } as never);
    return event.save();
  }

  async selectRecommendedParticipants(id: string, userId: string, role: UserRole) {
    const event = await this.find(id);
    this.assertCanManageEvent(event, userId, role);
    if (event.type === 'group') throw new BadRequestException('Use the selection workflow on each competition group');
    if (!event.applicationsOpen) throw new BadRequestException('Close recommendations before running automatic selection');

    const candidates = event.participants.filter(
      (participant) => participant.status === 'registered' && participant.type === 'student' && participant.studentId,
    );
    const alreadySelected = event.participants.filter((participant) => participant.status === 'selected');
    const selectedByGroup = new Map<number, number>();
    const selectedByHouse = new Map<string, number>();
    const selectedHouseIds = new Set<string>();

    for (const participant of alreadySelected) {
      if (participant.groupNumber) selectedByGroup.set(participant.groupNumber, (selectedByGroup.get(participant.groupNumber) ?? 0) + 1);
      if (participant.houseId) {
        const houseId = String(participant.houseId);
        selectedHouseIds.add(houseId);
        selectedByHouse.set(houseId, (selectedByHouse.get(houseId) ?? 0) + 1);
      }
    }

    let selectedCount = 0;
    for (const participant of candidates) {
      if (event.type === 'house') {
        if (!participant.houseId) continue;
        const houseId = String(participant.houseId);
        if (event.houseIds?.length && !event.houseIds.some((selectedHouseId) => String(selectedHouseId) === houseId)) continue;
        if (!selectedHouseIds.has(houseId) && selectedHouseIds.size >= event.groupCount) continue;
        const count = selectedByHouse.get(houseId) ?? 0;
        if (count >= event.membersPerGroup) continue;
        participant.status = 'selected';
        selectedHouseIds.add(houseId);
        selectedByHouse.set(houseId, count + 1);
        if (!event.participants.some((other) => other !== participant && other.status === 'selected'
          && String(other.houseId || '') === houseId && other.isCaptain)) participant.isCaptain = true;
        selectedCount += 1;
        continue;
      }
      if (event.type === 'group') {
        let assignedGroup: number | undefined;
        for (let groupNumber = 1; groupNumber <= event.groupCount; groupNumber += 1) {
          if ((selectedByGroup.get(groupNumber) ?? 0) < event.membersPerGroup) { assignedGroup = groupNumber; break; }
        }
        if (!assignedGroup) continue;
        participant.status = 'selected';
        participant.groupNumber = assignedGroup;
        selectedByGroup.set(assignedGroup, (selectedByGroup.get(assignedGroup) ?? 0) + 1);
        if (!event.participants.some((other) => other !== participant && other.status === 'selected'
          && other.groupNumber === assignedGroup && other.isCaptain)) participant.isCaptain = true;
        selectedCount += 1;
        continue;
      }
      if (event.capacity > 0 && alreadySelected.length + selectedCount >= event.capacity) continue;
      participant.status = 'selected';
      selectedCount += 1;
    }

    await event.save();
    return {
      message: 'Recommended participants processed',
      selectedCount,
      remainingApplicants: candidates.length - selectedCount,
      totalSelected: alreadySelected.length + selectedCount,
    };
  }

  async randomizeGroups(id: string, userId?: string, role?: UserRole) {
    const event = await this.find(id);
    if (userId && role) this.assertCanManageEvent(event, userId, role);
    if (event.type === 'house') {
      throw new BadRequestException('House events use each student’s assigned house instead of random groups');
    }
    if (event.type === 'group') {
      throw new BadRequestException('Group competitions use their assigned CompetitionGroup rosters');
    }
    if (event.applicationsOpen) {
      throw new BadRequestException('Close recommendations before assigning groups');
    }
    const selected = event.participants.filter((participant) => participant.status === 'selected' && participant.studentId);
    const allSelected = event.participants.filter((participant) => participant.status === 'selected');
    if (selected.length !== allSelected.length) {
      throw new BadRequestException('Only selected students can be assigned to random groups');
    }
    if (!selected.length) throw new BadRequestException('Select students before assigning groups');
    if (selected.length > event.groupCount * event.membersPerGroup) {
      throw new BadRequestException('Selected students exceed the configured group capacity');
    }
    for (let index = selected.length - 1; index > 0; index -= 1) {
      const randomIndex = Math.floor(Math.random() * (index + 1));
      [selected[index], selected[randomIndex]] = [selected[randomIndex], selected[index]];
    }
    event.participants
      .filter((participant) => participant.status !== 'selected' || !participant.studentId)
      .forEach((participant) => {
        participant.groupNumber = undefined;
        participant.isCaptain = false;
      });
    selected.forEach((participant, index) => {
      participant.groupNumber = (index % event.groupCount) + 1;
      participant.isCaptain = false;
    });
    return event.save();
  }

  async updateScore(id: string, participantIndex: number, dto: EventScoreDto, userId?: string, role?: UserRole) {
    const event = await this.find(id);
    if (userId && role) this.assertCanManageEvent(event, userId, role);
    if (!Number.isInteger(participantIndex) || participantIndex < 0 || participantIndex >= event.participants.length) {
      throw new NotFoundException('Participant not found');
    }
    event.participants[participantIndex].score = dto.score;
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
    if (userId && role) this.assertCanManageEvent(event, userId, role);
    if (!Number.isInteger(participantIndex) || participantIndex < 0 || participantIndex >= event.participants.length) {
      throw new NotFoundException('Participant not found');
    }
    const participant = event.participants[participantIndex];
    const nextStatus = dto.status ?? participant.status;
    const totalPlaces = event.groupCount * event.membersPerGroup;
    const selectedCount = event.participants.filter((item, index) => index !== participantIndex && item.status === 'selected').length;

    if (nextStatus === 'selected' && participant.status !== 'selected' && event.type !== 'house' && selectedCount >= totalPlaces) {
      throw new BadRequestException('All group places have been filled');
    }
    if (nextStatus === 'selected' && participant.status !== 'selected' && event.type === 'house') {
      if (!participant.houseId) {
        throw new BadRequestException('Assign this student to a house before selecting them');
      }
      const houseMemberCount = event.participants.filter(
        (item, index) => index !== participantIndex && item.status === 'selected' && String(item.houseId) === String(participant.houseId),
      ).length;
      if (houseMemberCount >= event.membersPerGroup) {
        throw new BadRequestException('This house has reached its member limit');
      }
      const selectedHouseIds = new Set(
        event.participants
          .filter((item, index) => index !== participantIndex && item.status === 'selected' && item.houseId)
          .map((item) => String(item.houseId)),
      );
      if (!selectedHouseIds.has(String(participant.houseId)) && selectedHouseIds.size >= event.groupCount) {
        throw new BadRequestException('The configured number of houses has been reached');
      }
    }

    if (dto.status !== undefined) participant.status = dto.status;
    if (dto.groupNumber !== undefined) participant.groupNumber = dto.groupNumber;
    if (dto.isCaptain !== undefined) {
      if (dto.isCaptain && participant.groupNumber) {
        event.participants.forEach((p, idx) => {
          if (idx !== participantIndex && p.groupNumber === participant.groupNumber) {
            p.isCaptain = false;
          }
        });
      }
      participant.isCaptain = dto.isCaptain;
    }
    if (nextStatus !== 'selected') {
      participant.isCaptain = false;
      participant.groupNumber = undefined;
    }
    return event.save();
  }

  private assertCanManageEvent(event: QuizEvent, userId: string, role: UserRole) {
    if ((ACADEMIC_STAFF_ROLES as readonly UserRole[]).includes(role)) return;
    if (role === UserRole.ECA_COORDINATOR || role === UserRole.QUIZ_CLUB_COACH) return;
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