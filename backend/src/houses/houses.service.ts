import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { HydratedDocument, isValidObjectId, Model, Types } from 'mongoose';
import { House } from './schemas/house.schema.js';
import { HouseRecommendation } from './schemas/house-recommendation.schema.js';
import { CompetitionGroup } from './schemas/competition-group.schema.js';
import { QuizEvent } from '../quiz/schemas/quiz-event.schema.js';
import { Student, StudentStatus } from '../students/schemas/student.schema.js';
import { SchoolClass } from '../classes/schemas/class.schema.js';
import { ACADEMIC_STAFF_ROLES, User, UserRole } from '../users/schemas/user.schema.js';
import {
  CreateCompetitionGroupDto,
  CreateHouseRecommendationDto,
  DecideGroupApplicantDto,
  ReviewHouseRecommendationDto,
  ScoreGroupApplicantsDto,
  UpdateCompetitionGroupDto,
  UpdateHouseSettingsDto,
} from './dto/houses-groups.dto.js';

const defaultHouses = [
  { color: 'red', name: 'Red House', code: 'RED' },
  { color: 'blue', name: 'Blue House', code: 'BLUE' },
  { color: 'green', name: 'Green House', code: 'GREEN' },
  { color: 'yellow', name: 'Yellow House', code: 'YELLOW' },
] as const;

export interface AutoAllocateOptions {
  membersPerHouse: number;
  studentIds?: string[];
  classId?: string;
  gender?: 'male' | 'female';
}

export interface AllocationResult {
  houseId: string;
  houseName: string;
  houseColor: string;
  allocatedStudents: Array<{
    studentId: string;
    admissionNumber: string;
    firstName: string;
    lastName: string;
    gender?: string;
  }>;
  totalAllocated: number;
}

@Injectable()
export class HousesService {
  constructor(
    @InjectModel(House.name) private readonly houseModel: Model<House>,
    @InjectModel(HouseRecommendation.name) private readonly recommendationModel: Model<HouseRecommendation>,
    @InjectModel(CompetitionGroup.name) private readonly groupModel: Model<CompetitionGroup>,
    @InjectModel(Student.name) private readonly studentModel: Model<Student>,
    @InjectModel(SchoolClass.name) private readonly classModel: Model<SchoolClass>,
    @InjectModel(User.name) private readonly userModel: Model<User>,
    @InjectModel(QuizEvent.name) private readonly eventModel: Model<QuizEvent>,
  ) {}

  async findAll() {
    for (const house of defaultHouses) {
      await this.houseModel.findOneAndUpdate(
        { color: house.color },
        { $setOnInsert: house },
        { upsert: true, new: true, setDefaultsOnInsert: true },
      );
    }
    const houses = await this.houseModel
      .find()
      .populate('coordinatorId', 'displayName username')
      .populate('captainId', 'firstName lastName admissionNumber')
      .populate('viceCaptainId', 'firstName lastName admissionNumber')
      .sort({ color: 1 })
      .lean();
    return Promise.all(
      houses.map(async (house) => ({
        ...house,
        studentCount: await this.studentModel.countDocuments({
          houseId: house._id,
          status: StudentStatus.ACTIVE,
        } as never),
      })),
    );
  }

  async updateHouseSettings(houseId: string, dto: UpdateHouseSettingsDto) {
    if (!isValidObjectId(houseId)) throw new BadRequestException('Invalid house ID');
    const house = await this.houseModel.findById(houseId);
    if (!house) throw new NotFoundException('House not found');
    const min = dto.minMembers ?? house.minMembers ?? 0;
    const max = dto.maxMembers ?? house.maxMembers ?? 100;
    if (min > max) throw new BadRequestException('Minimum members cannot exceed maximum members');

    const activeMemberCount = await this.studentModel.countDocuments({
      houseId: house._id,
      status: StudentStatus.ACTIVE,
    } as never);
    if (max < activeMemberCount) {
      throw new BadRequestException(`The house currently has ${activeMemberCount} active students. Increase the maximum or reassign students before reducing its capacity.`);
    }

    const { captainId, viceCaptainId, ...rest } = dto;
    const nextCaptainId = captainId !== undefined
      ? captainId
      : house.captainId?.toString();
    const nextViceCaptainId = viceCaptainId !== undefined
      ? viceCaptainId
      : house.viceCaptainId?.toString();
    if (nextCaptainId && nextViceCaptainId && nextCaptainId === nextViceCaptainId) {
      throw new BadRequestException('The same student cannot be both captain and vice-captain');
    }
    const leadershipIds = [...new Set([nextCaptainId, nextViceCaptainId].filter((value): value is string => Boolean(value)))];
    if (leadershipIds.length) {
      const eligibleLeaders = await this.studentModel.find({
        _id: { $in: leadershipIds },
        houseId: house._id,
        status: StudentStatus.ACTIVE,
      } as never).select('_id').lean();
      if (eligibleLeaders.length !== leadershipIds.length) {
        throw new BadRequestException('House captain and vice-captain must be active students currently assigned to this house');
      }
    }

    Object.assign(house, rest);
    if (captainId !== undefined) {
      house.captainId = captainId ? new Types.ObjectId(captainId) : undefined;
    }
    if (viceCaptainId !== undefined) {
      house.viceCaptainId = viceCaptainId ? new Types.ObjectId(viceCaptainId) : undefined;
    }
    await house.save();
    return this.findAll();
  }

  findCoordinators() {
    return this.userModel
      .find({ role: UserRole.HOUSE_COORDINATOR, isActive: true })
      .select('displayName username email')
      .sort({ displayName: 1, username: 1 })
      .lean();
  }

  async findMembers(houseId: string, userId?: string, role?: UserRole) {
    const house = await this.houseModel.findById(houseId).lean();
    if (!house) throw new NotFoundException('House not found');
    this.assertCoordinatorAccess(house, userId, role);
    return this.studentModel
      .find({ houseId, status: StudentStatus.ACTIVE } as never)
      .select('admissionNumber firstName middleName lastName currentClassId houseId')
      .populate('currentClassId', 'className section academicYear')
      .sort({ firstName: 1, lastName: 1 })
      .lean();
  }

  async assignStudents(houseId: string, studentIds: string[], userId: string, role: UserRole) {
    const house = await this.houseModel.findById(houseId).lean();
    if (!house) throw new NotFoundException('House not found');
    this.assertCoordinatorAccess(house, userId, role);
    const uniqueIds = [...new Set(studentIds)];
    if (house.maxMembers && uniqueIds.length > house.maxMembers) {
      throw new BadRequestException(`House capacity limit (${house.maxMembers}) exceeded`);
    }
    if (!uniqueIds.length) {
      await this.studentModel.updateMany({ houseId: house._id }, { $unset: { houseId: 1 } });
      return this.findMembers(houseId, userId, role);
    }
    const students = await this.studentModel
      .find({ _id: { $in: uniqueIds }, status: StudentStatus.ACTIVE } as never)
      .select('_id')
      .lean();
    if (students.length !== uniqueIds.length) {
      throw new BadRequestException('One or more selected students are unavailable');
    }
    await this.studentModel.updateMany({ houseId: house._id, _id: { $nin: uniqueIds } }, { $unset: { houseId: 1 } });
    await this.studentModel.updateMany({ _id: { $in: uniqueIds } }, { $set: { houseId: house._id } });

    // Permanent house leadership must always reference a current active member.
    const retainedLeaderIds = [house.captainId, house.viceCaptainId]
      .filter((leaderId): leaderId is Types.ObjectId => Boolean(leaderId))
      .filter((leaderId) => uniqueIds.includes(leaderId.toString()));
    if (retainedLeaderIds.length !== Number(Boolean(house.captainId)) + Number(Boolean(house.viceCaptainId))) {
      await this.houseModel.updateOne(
        { _id: house._id },
        {
          ...(house.captainId && !uniqueIds.includes(house.captainId.toString()) ? { $unset: { captainId: 1 } } : {}),
          ...(house.viceCaptainId && !uniqueIds.includes(house.viceCaptainId.toString()) ? { $unset: { viceCaptainId: 1 } } : {}),
        },
      );
    }
    return this.findMembers(houseId, userId, role);
  }

  async assignCoordinator(houseId: string, coordinatorId: string | null) {
    const house = await this.houseModel.findById(houseId);
    if (!house) throw new NotFoundException('House not found');
    if (coordinatorId) {
      const coordinator = await this.userModel
        .findOne({ _id: coordinatorId, role: UserRole.HOUSE_COORDINATOR, isActive: true })
        .lean();
      if (!coordinator) throw new BadRequestException('Choose an active house coordinator account');
      const existingHouse = await this.houseModel.findOne({ coordinatorId, _id: { $ne: house._id } }).lean();
      if (existingHouse) throw new ConflictException('A house coordinator can be assigned to one house');
      house.coordinatorId = coordinator._id;
    } else {
      house.coordinatorId = undefined;
    }
    await house.save();
    return this.findAll();
  }

  private assertCoordinatorAccess(house: { coordinatorId?: unknown }, userId?: string, role?: UserRole) {
    if (role === UserRole.HOUSE_COORDINATOR && String(house.coordinatorId || '') !== userId) {
      throw new ForbiddenException('You can manage students only in your assigned house');
    }
  }

  async autoAllocateStudents(options: AutoAllocateOptions, _userId: string, _role: UserRole) {
    const { membersPerHouse, studentIds, classId, gender } = options;

    if (!membersPerHouse || membersPerHouse < 1) {
      throw new BadRequestException('Members per house must be at least 1');
    }

    const houses = await this.houseModel.find().sort({ color: 1 }).lean();
    if (houses.length === 0) {
      throw new NotFoundException('No houses found. Please create houses first.');
    }

    const totalCapacity = houses.length * membersPerHouse;

    let eligibleStudents: Array<{
      _id: Types.ObjectId;
      admissionNumber: string;
      firstName: string;
      middleName: string;
      lastName: string;
      gender?: string;
      currentClassId?: Types.ObjectId;
    }>;

    if (studentIds && studentIds.length > 0) {
      const uniqueIds = [...new Set(studentIds.map((id) => new Types.ObjectId(id)))];
      eligibleStudents = await this.studentModel
        .find({
          _id: { $in: uniqueIds },
          status: StudentStatus.ACTIVE,
          houseId: { $exists: false },
        })
        .select('admissionNumber firstName middleName lastName gender currentClassId')
        .lean();
    } else {
      const filter: Record<string, unknown> = {
        status: StudentStatus.ACTIVE,
        houseId: { $exists: false },
      };
      if (classId) filter.currentClassId = new Types.ObjectId(classId);
      if (gender) filter.gender = gender;
      eligibleStudents = await this.studentModel
        .find(filter)
        .select('admissionNumber firstName middleName lastName gender currentClassId')
        .lean();
    }

    if (eligibleStudents.length === 0) {
      throw new BadRequestException('No eligible students found for allocation');
    }

    if (eligibleStudents.length < totalCapacity) {
      throw new BadRequestException(
        `Not enough eligible students. Need ${totalCapacity} students, but only ${eligibleStudents.length} available.`,
      );
    }

    const shuffled = this.shuffleArray([...eligibleStudents]);
    const selectedStudents = shuffled.slice(0, totalCapacity);

    const results: AllocationResult[] = [];

    for (let i = 0; i < houses.length; i++) {
      const house = houses[i];
      const startIdx = i * membersPerHouse;
      const endIdx = startIdx + membersPerHouse;
      const houseStudents = selectedStudents.slice(startIdx, endIdx);
      const studentIdsToAssign = houseStudents.map((s) => s._id);

      await this.studentModel.updateMany(
        { _id: { $in: studentIdsToAssign } },
        { $set: { houseId: house._id } },
      );

      results.push({
        houseId: house._id.toString(),
        houseName: house.name,
        houseColor: house.color,
        allocatedStudents: houseStudents.map((s) => ({
          studentId: s._id.toString(),
          admissionNumber: s.admissionNumber,
          firstName: s.firstName,
          lastName: s.lastName,
          gender: s.gender,
        })),
        totalAllocated: houseStudents.length,
      });
    }

    return {
      message: `Successfully allocated ${selectedStudents.length} students across ${houses.length} houses`,
      totalStudentsAllocated: selectedStudents.length,
      houses: results,
    };
  }

  // ---------------------------------------------------------------------------
  // House-wise Student Selection / Recommendation Workflow
  // ---------------------------------------------------------------------------

  async recommendForHouse(dto: CreateHouseRecommendationDto, userId: string, role: UserRole) {
    const [student, house] = await Promise.all([
      this.studentModel.findById(dto.studentId).lean(),
      this.houseModel.findById(dto.houseId).lean(),
    ]);
    if (!student || student.status !== StudentStatus.ACTIVE) {
      throw new BadRequestException('Choose an active student');
    }
    if (!house) throw new NotFoundException('House not found');

    if (role === UserRole.TEACHER) {
      if (!student.currentClassId) {
        throw new BadRequestException('Student is not assigned to a class section');
      }
      const schoolClass = await this.classModel.findById(student.currentClassId).lean();
      if (!schoolClass || String(schoolClass.classTeacherId) !== userId) {
        throw new ForbiddenException('Class teachers can recommend only students from their assigned class section');
      }
    }

    if (student.houseId && String(student.houseId) === dto.houseId) {
      throw new ConflictException('Student is already a member of this house');
    }
    if (student.houseId) {
      throw new ConflictException('Student already belongs to another permanent house');
    }

    const existingPending = await this.recommendationModel
      .findOne({
        studentId: student._id,
        status: { $in: ['pending', 'reviewed'] },
      })
      .lean();
    if (existingPending) {
      throw new ConflictException('This student already has a pending house recommendation');
    }

    return this.recommendationModel.create({
      studentId: student._id,
      houseId: house._id,
      classId: dto.classId ? new Types.ObjectId(dto.classId) : student.currentClassId,
      recommendedBy: new Types.ObjectId(userId),
      academicYear: dto.academicYear,
      competitionCategory: dto.competitionCategory,
      note: dto.note,
      status: 'pending',
    });
  }

  async findRecommendations(userId: string, role: UserRole) {
    const filter: Record<string, unknown> = {};
    if (role === UserRole.TEACHER) {
      filter.recommendedBy = new Types.ObjectId(userId);
    } else if (role === UserRole.HOUSE_COORDINATOR) {
      const assigned = await this.houseModel.findOne({ coordinatorId: new Types.ObjectId(userId) }).lean();
      if (!assigned) return [];
      filter.houseId = assigned._id;
    }

    return this.recommendationModel
      .find(filter)
      .populate('studentId', 'firstName middleName lastName admissionNumber currentClassId houseId')
      .populate('houseId', 'name color maxMembers')
      .populate('classId', 'className section academicYear')
      .populate('recommendedBy', 'displayName username')
      .populate('reviewedBy', 'displayName username')
      .populate('approvedBy', 'displayName username')
      .sort({ createdAt: -1 })
      .lean();
  }

  async reviewRecommendation(
    id: string,
    dto: ReviewHouseRecommendationDto,
    userId: string,
    role: UserRole,
  ) {
    if (!isValidObjectId(id)) throw new BadRequestException('Invalid recommendation ID');
    const rec = await this.recommendationModel.findById(id);
    if (!rec) throw new NotFoundException('Recommendation not found');

    const house = await this.houseModel.findById(rec.houseId).lean();
    if (!house) throw new NotFoundException('House not found');

    if (role === UserRole.HOUSE_COORDINATOR && String(house.coordinatorId || '') !== userId) {
      throw new ForbiddenException('You can review recommendations only for your assigned house');
    }

    if (dto.status === 'approved') {
      if (!(ACADEMIC_STAFF_ROLES as readonly UserRole[]).includes(role) && role !== UserRole.HOUSE_COORDINATOR) {
        throw new ForbiddenException('Only administrators or authorized coordinators can approve house memberships');
      }
      const student = await this.studentModel.findById(rec.studentId);
      if (!student || student.status !== StudentStatus.ACTIVE) {
        throw new BadRequestException('Student is no longer active');
      }
      if (student.houseId && String(student.houseId) !== String(rec.houseId)) {
        throw new ConflictException('Student is already assigned to another permanent house');
      }
      const currentCount = await this.studentModel.countDocuments({
        houseId: house._id,
        status: StudentStatus.ACTIVE,
      } as never);
      if (house.maxMembers && currentCount >= house.maxMembers) {
        throw new BadRequestException(`House capacity limit (${house.maxMembers}) reached`);
      }

      student.houseId = house._id;
      await student.save();
      rec.approvedBy = new Types.ObjectId(userId);
      rec.approvedAt = new Date();
    }

    if (dto.status === 'reviewed') {
      rec.reviewedBy = new Types.ObjectId(userId);
      rec.reviewedAt = new Date();
    }

    if (dto.status === 'rejected') {
      rec.rejectionReason = dto.rejectionReason;
      rec.reviewedBy = new Types.ObjectId(userId);
      rec.reviewedAt = new Date();
    }

    rec.status = dto.status;
    return rec.save();
  }

  // ---------------------------------------------------------------------------
  // Temporary Competition Groups (separate collection from Permanent Houses)
  // ---------------------------------------------------------------------------

  async createGroup(dto: CreateCompetitionGroupDto, userId: string, role: UserRole) {
    if (role === UserRole.TEACHER && !dto.eventId) {
      throw new ForbiddenException('Teachers must create groups inside their own period-wise group event');
    }
    const min = dto.minMembers ?? 1;
    const max = dto.maxMembers ?? 8;
    if (min > max) throw new BadRequestException('Minimum members cannot exceed maximum members');

    let event: HydratedDocument<QuizEvent> | null = null;
    if (dto.eventId) {
      if (!isValidObjectId(dto.eventId)) throw new BadRequestException('Invalid event ID');
      event = await this.eventModel.findById(dto.eventId);
      if (!event || event.participationMode !== 'group') {
        throw new BadRequestException('Choose an event configured for group participation');
      }
      this.assertCanManageGroupEvent(event, userId, role);
      const linkedGroupCount = await this.groupModel.countDocuments({ eventId: event._id });
      if (linkedGroupCount >= event.groupCount) {
        throw new BadRequestException('The event has reached its maximum number of groups');
      }
      if (max > event.membersPerGroup) {
        throw new BadRequestException('Group maximum members cannot exceed the event setting');
      }
      if ((event.groupIds?.length ?? 0) >= event.groupCount) {
        throw new BadRequestException('The event has reached its maximum number of groups');
      }
    }

    const group = await this.groupModel.create({
      ...dto,
      eventId: dto.eventId ? new Types.ObjectId(dto.eventId) : undefined,
      academicYearId: dto.academicYearId ? new Types.ObjectId(dto.academicYearId) : undefined,
      selectionQuizId: dto.selectionQuizId ? new Types.ObjectId(dto.selectionQuizId) : undefined,
      createdBy: new Types.ObjectId(userId),
      applicants: [],
    });
    if (event) {
      event.groupIds = [...(event.groupIds ?? []), group._id];
      await event.save();
    }
    return group;
  }

  async findGroups(eventId?: string) {
    const filter: Record<string, unknown> = {};
    if (eventId) {
      if (!isValidObjectId(eventId)) throw new BadRequestException('Invalid event ID');
      filter.eventId = new Types.ObjectId(eventId);
    }
    return this.groupModel
      .find(filter)
      .populate('eventId', 'name type status')
      .populate('captainId', 'firstName lastName admissionNumber')
      .populate('viceCaptainId', 'firstName lastName admissionNumber')
      .populate('createdBy', 'displayName username')
      .sort({ createdAt: -1 })
      .lean();
  }

  async updateGroup(id: string, dto: UpdateCompetitionGroupDto, userId: string, role: UserRole) {
    if (!isValidObjectId(id)) throw new BadRequestException('Invalid group ID');
    const group = await this.groupModel.findById(id);
    if (!group) throw new NotFoundException('Competition group not found');
    await this.assertCanManageGroup(group, userId, role);

    const min = dto.minMembers ?? group.minMembers;
    const max = dto.maxMembers ?? group.maxMembers;
    if (min > max) throw new BadRequestException('Minimum members cannot exceed maximum members');
    const selectedApplicantCount = group.applicants.filter((applicant) => applicant.status === 'selected').length;
    if (max < selectedApplicantCount) {
      throw new BadRequestException(`This group already has ${selectedApplicantCount} selected members. Remove members before reducing its capacity.`);
    }

    const { captainId, viceCaptainId, eventId, selectionQuizId, ...rest } = dto;
    if (eventId !== undefined && eventId !== String(group.eventId || '')) {
      throw new BadRequestException('Competition groups cannot be reassigned after creation; create or select the group from the target event instead');
    }
    if (group.eventId) {
      const linkedEvent = await this.eventModel.findById(group.eventId).select('membersPerGroup').lean();
      if (!linkedEvent) throw new NotFoundException('Linked competition event not found');
      if (max > linkedEvent.membersPerGroup) {
        throw new BadRequestException('Group maximum members cannot exceed the linked event setting');
      }
    }
    const nextCaptainId = captainId !== undefined ? captainId || undefined : group.captainId?.toString();
    const nextViceCaptainId = viceCaptainId !== undefined ? viceCaptainId || undefined : group.viceCaptainId?.toString();
    if (nextCaptainId && nextViceCaptainId && nextCaptainId === nextViceCaptainId) {
      throw new BadRequestException('The same student cannot be both captain and vice-captain');
    }
    const leaderIds = [...new Set([nextCaptainId, nextViceCaptainId].filter((value): value is string => Boolean(value)))];
    if (leaderIds.length) {
      const selectedLeaders = group.applicants.filter(
        (applicant) => leaderIds.includes(String(applicant.studentId)) && applicant.status === 'selected',
      );
      if (selectedLeaders.length !== leaderIds.length) {
        throw new BadRequestException('Group captain and vice-captain must be selected members of this group');
      }
    }

    Object.assign(group, rest);
    if (selectionQuizId !== undefined) group.selectionQuizId = selectionQuizId ? new Types.ObjectId(selectionQuizId) : undefined;
    if (captainId !== undefined) group.captainId = captainId ? new Types.ObjectId(captainId) : undefined;
    if (viceCaptainId !== undefined) group.viceCaptainId = viceCaptainId ? new Types.ObjectId(viceCaptainId) : undefined;

    return group.save();
  }

  async applyToGroup(groupId: string, requestedStudentId: string | undefined, userId: string, role: UserRole) {
    if (!isValidObjectId(groupId)) throw new BadRequestException('Invalid group ID');
    const group = await this.groupModel.findById(groupId);
    if (!group || !group.isActive) throw new NotFoundException('Active competition group not found');

    let student;
    if (role === UserRole.STUDENT) {
      student = await this.studentModel
        .findOne({ userId: new Types.ObjectId(userId), status: StudentStatus.ACTIVE })
        .populate('currentClassId', 'className section')
        .lean();
    } else if (requestedStudentId) {
      student = await this.studentModel
        .findOne({ _id: new Types.ObjectId(requestedStudentId), status: StudentStatus.ACTIVE })
        .populate('currentClassId', 'className section')
        .lean();
    }
    if (!student) throw new BadRequestException('Choose an active student');

    if (role === UserRole.TEACHER) {
      const currentClassRef = student.currentClassId as Types.ObjectId | string | { _id?: Types.ObjectId | string } | null | undefined;
      const studentClassId = currentClassRef && typeof currentClassRef === 'object' && '_id' in currentClassRef
        ? String(currentClassRef._id)
        : String(currentClassRef || '');
      if (!studentClassId) throw new BadRequestException('The student must belong to an active class section');
      if (!group.eventId) {
        throw new ForbiddenException('Teachers can recommend students only to an event-linked competition group');
      }
      const event = await this.eventModel.findById(group.eventId)
        .select('scope classIds participationMode timetableSlot createdBy organizerIds')
        .lean();
      if (!event || event.participationMode !== 'group') {
        throw new ForbiddenException('This group is not linked to a group-participation event');
      }
      if (event.scope === 'period') {
        const isAssignedTeacher = String(event.createdBy || '') === userId;
        if (!isAssignedTeacher || String(event.timetableSlot?.classId || '') !== studentClassId) {
          throw new ForbiddenException('Only the assigned subject teacher can recommend students from this event period and class section');
        }
      } else {
        const schoolClass = await this.classModel.findById(studentClassId).select('classTeacherId').lean();
        if (!schoolClass || String(schoolClass.classTeacherId || '') !== userId) {
          throw new ForbiddenException('Class teachers can recommend only students from their assigned class section');
        }
        if (event.classIds?.length && !event.classIds.some((classId) => String(classId) === studentClassId)) {
          throw new ForbiddenException('This student is not in an eligible class section for the group event');
        }
      }
    }

    if (group.applicants.some((a) => String(a.studentId) === String(student._id))) {
      throw new ConflictException('Student has already applied to this group');
    }

    // Prevent joining two groups in the same event
    if (group.eventId) {
      const otherGroup = await this.groupModel
        .findOne({
          _id: { $ne: group._id },
          eventId: group.eventId,
          'applicants.studentId': student._id,
          'applicants.status': { $in: ['applied', 'selected'] },
        })
        .lean();
      if (otherGroup) {
        throw new ConflictException(`Student is already registered in ${otherGroup.name} for this event`);
      }
    }

    const classRef = student.currentClassId as { className?: string; section?: string } | undefined;
    const className = classRef && typeof classRef === 'object' && 'className' in classRef
      ? `${classRef.className} ${classRef.section || ''}`.trim()
      : undefined;

    const studentName = [student.firstName, student.middleName, student.lastName].filter(Boolean).join(' ');
    const autoDirectSelect =
      group.selectionMethod === 'registration' &&
      group.autoSelect &&
      group.applicants.filter((a) => a.status === 'selected').length < group.maxMembers;

    group.applicants.push({
      studentId: student._id,
      studentName,
      className,
      appliedAt: new Date(),
      status: autoDirectSelect ? 'selected' : 'applied',
      isCaptain: false,
      isViceCaptain: false,
    });

    await group.save();
    const needsSelection = group.applicants.length > group.maxMembers;
    return {
      group,
      needsSelection,
      applicantCount: group.applicants.length,
      maxMembers: group.maxMembers,
    };
  }

  async scoreGroupApplicants(groupId: string, dto: ScoreGroupApplicantsDto, userId: string, role: UserRole) {
    if (!isValidObjectId(groupId)) throw new BadRequestException('Invalid group ID');
    const group = await this.groupModel.findById(groupId);
    if (!group) throw new NotFoundException('Competition group not found');
    await this.assertCanManageGroup(group, userId, role);

    const byStudent = new Map(dto.entries.map((entry) => [entry.studentId, entry]));
    for (const applicant of group.applicants) {
      const entry = byStudent.get(String(applicant.studentId));
      if (entry) {
        applicant.score = entry.score;
        if (entry.accuracy !== undefined) applicant.accuracy = entry.accuracy;
        if (entry.timeTakenSeconds !== undefined) applicant.timeTakenSeconds = entry.timeTakenSeconds;
      }
    }

    this.rankAndSelectApplicants(group, dto.runAutoSelect ?? group.autoSelect);
    return group.save();
  }

  async finalizeGroupSelection(groupId: string, userId: string, role: UserRole) {
    if (!isValidObjectId(groupId)) throw new BadRequestException('Invalid group ID');
    const group = await this.groupModel.findById(groupId);
    if (!group) throw new NotFoundException('Competition group not found');
    await this.assertCanManageGroup(group, userId, role);
    this.rankAndSelectApplicants(group, true);
    const selectedCount = group.applicants.filter((applicant) => applicant.status === 'selected').length;
    if (selectedCount < group.minMembers) {
      throw new BadRequestException(`Select at least ${group.minMembers} members before finalizing this group roster`);
    }
    return group.save();
  }

  async decideGroupApplicant(groupId: string, studentId: string, dto: DecideGroupApplicantDto, userId: string, role: UserRole) {
    if (!isValidObjectId(groupId) || !isValidObjectId(studentId)) {
      throw new BadRequestException('Invalid ID');
    }
    const group = await this.groupModel.findById(groupId);
    if (!group) throw new NotFoundException('Competition group not found');
    await this.assertCanManageGroup(group, userId, role);

    const applicant = group.applicants.find((a) => String(a.studentId) === studentId);
    if (!applicant) throw new NotFoundException('Applicant not found in group');

    if (dto.status === 'selected' && applicant.status !== 'selected') {
      const selectedCount = group.applicants.filter((a) => a.status === 'selected').length;
      if (selectedCount >= group.maxMembers) {
        throw new BadRequestException(`Maximum group capacity (${group.maxMembers}) reached`);
      }
    }
    if ((dto.isCaptain || dto.isViceCaptain) && dto.status !== 'selected') {
      throw new BadRequestException('Only selected group members can be assigned as captain or vice-captain');
    }

    applicant.status = dto.status;
    if (dto.status !== 'selected') {
      applicant.isCaptain = false;
      applicant.isViceCaptain = false;
      if (String(group.captainId || '') === studentId) group.captainId = undefined;
      if (String(group.viceCaptainId || '') === studentId) group.viceCaptainId = undefined;
    }
    if (dto.isCaptain !== undefined) {
      if (dto.isCaptain) {
        group.applicants.forEach((a) => {
          if (String(a.studentId) !== studentId) a.isCaptain = false;
        });
        if (String(group.viceCaptainId || '') === studentId) {
          group.viceCaptainId = undefined;
          applicant.isViceCaptain = false;
        }
        group.captainId = new Types.ObjectId(studentId);
      } else if (String(group.captainId || '') === studentId) {
        group.captainId = undefined;
      }
      applicant.isCaptain = dto.isCaptain;
    }
    if (dto.isViceCaptain !== undefined) {
      if (dto.isViceCaptain) {
        group.applicants.forEach((a) => {
          if (String(a.studentId) !== studentId) a.isViceCaptain = false;
        });
        if (String(group.captainId || '') === studentId) {
          group.captainId = undefined;
          applicant.isCaptain = false;
        }
        group.viceCaptainId = new Types.ObjectId(studentId);
      } else if (String(group.viceCaptainId || '') === studentId) {
        group.viceCaptainId = undefined;
      }
      applicant.isViceCaptain = dto.isViceCaptain;
    }

    return group.save();
  }


  private async assertCanManageGroupEvent(
    event: HydratedDocument<QuizEvent>,
    userId: string,
    role: UserRole,
  ) {
    if (role === UserRole.TEACHER) {
      const assigned = String(event.createdBy || '') === userId;
      if (event.scope !== 'period' || event.participationMode !== 'group' || !assigned) {
        throw new ForbiddenException('Teachers can manage competition groups only for their own assigned timetable-period events');
      }
      return;
    }
    if (
      [UserRole.ECA_COORDINATOR, UserRole.QUIZ_CLUB_COACH, UserRole.QUIZ_COORDINATOR, UserRole.QUIZ_ORGANIZER].includes(role)
      && (event.scope === 'period' || event.scope === 'subject')
    ) {
      throw new ForbiddenException('ECA and quiz coordinators/organizers cannot manage period or subject-teacher events');
    }
    if (!(ACADEMIC_STAFF_ROLES as readonly UserRole[]).includes(role)
      && ![UserRole.ECA_COORDINATOR, UserRole.QUIZ_CLUB_COACH, UserRole.QUIZ_COORDINATOR, UserRole.QUIZ_ORGANIZER].includes(role)) {
      throw new ForbiddenException('You are not allowed to manage this competition group');
    }
  }

  private async assertCanManageGroup(group: CompetitionGroup, userId: string, role: UserRole) {
    if (!group.eventId) {
      if (role === UserRole.TEACHER) {
        throw new ForbiddenException('Teachers can manage groups only when linked to their assigned period-wise event');
      }
      if (!(ACADEMIC_STAFF_ROLES as readonly UserRole[]).includes(role)
        && ![UserRole.ECA_COORDINATOR, UserRole.QUIZ_CLUB_COACH, UserRole.QUIZ_COORDINATOR, UserRole.QUIZ_ORGANIZER].includes(role)) {
        throw new ForbiddenException('You are not allowed to manage this competition group');
      }
      return;
    }
    const event = await this.eventModel.findById(group.eventId);
    if (!event) throw new NotFoundException('Linked competition event not found');
    if (event.participationMode !== 'group') {
      throw new BadRequestException('This group is not linked to a group-participation event');
    }
    await this.assertCanManageGroupEvent(event, userId, role);
  }

  private rankAndSelectApplicants(group: CompetitionGroup, applySelection: boolean) {
    const sorted = [...group.applicants].sort((a, b) => {
      const scoreDiff = (b.score ?? -1) - (a.score ?? -1);
      if (scoreDiff !== 0) return scoreDiff;
      if (group.tieBreakerRule === 'higher_accuracy') {
        const accDiff = (b.accuracy ?? 0) - (a.accuracy ?? 0);
        if (accDiff !== 0) return accDiff;
      }
      if (group.tieBreakerRule === 'earliest_submission') {
        const timeDiff = (a.timeTakenSeconds ?? Number.MAX_SAFE_INTEGER) - (b.timeTakenSeconds ?? Number.MAX_SAFE_INTEGER);
        if (timeDiff !== 0) return timeDiff;
      }
      return new Date(a.appliedAt).getTime() - new Date(b.appliedAt).getTime();
    });

    const rankByStudentId = new Map<string, number>();
    sorted.forEach((applicant, idx) => {
      rankByStudentId.set(String(applicant.studentId), idx + 1);
    });

    let selectedSoFar = 0;
    for (const applicant of sorted) {
      applicant.rank = rankByStudentId.get(String(applicant.studentId));
      if (!applySelection) continue;
      const meetsMin = (applicant.score ?? 0) >= (group.minQualifyingMarks ?? 0);
      if (meetsMin && selectedSoFar < group.maxMembers) {
        applicant.status = 'selected';
        selectedSoFar += 1;
      } else if (meetsMin) {
        applicant.status = 'waitlisted';
      } else {
        applicant.status = 'rejected';
      }
      if (applicant.status !== 'selected') {
        applicant.isCaptain = false;
        applicant.isViceCaptain = false;
      }
    }
    const selectedIds = new Set(group.applicants.filter((applicant) => applicant.status === 'selected').map((applicant) => String(applicant.studentId)));
    if (group.captainId && !selectedIds.has(String(group.captainId))) group.captainId = undefined;
    if (group.viceCaptainId && !selectedIds.has(String(group.viceCaptainId))) group.viceCaptainId = undefined;
  }

  private shuffleArray<T>(array: T[]): T[] {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }
}
