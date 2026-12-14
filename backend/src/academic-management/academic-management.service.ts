import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AcademicYear } from '../academic-years/schemas/academic-year.schema.js';
import { SchoolClass } from '../classes/schemas/class.schema.js';
import { ParentStudent } from '../parent-students/schemas/parent-student.schema.js';
import { Student, StudentStatus } from '../students/schemas/student.schema.js';
import { Subject, SubjectType } from '../subjects/schemas/subject.schema.js';
import { Teacher } from '../teachers/schemas/teacher.schema.js';
import { TeacherAssignment } from '../teacher-assignments/schemas/teacher-assignment.schema.js';
import {
  TEACHING_STAFF_ROLES,
  User,
  UserRole,
} from '../users/schemas/user.schema.js';
import {
  CreateBookDto,
  CreatePeriodDto,
  CreateScheduleBreakDto,
  CreateSubjectDto,
  CreateTeacherProfileDto,
  SaveTeacherAssignmentDto,
  SaveTimetableDto,
  UpdatePeriodSettingsDto,
  UpdateScheduleBreakDto,
  UpdateTeacherProfileDto,
  UpdateBookDto,
  UpdatePeriodDto,
  UpdateSubjectDto,
} from './dto/academic-management.dto.js';
import { Book } from './schemas/book.schema.js';
import { ClassPeriodSetting } from './schemas/class-period-setting.schema.js';
import { ScheduleBreak } from './schemas/schedule-break.schema.js';
import {
  AcademicPeriod,
  AcademicSessionType,
} from './schemas/period.schema.js';
import {
  Timetable,
  TimetableDay,
  TimetableStatus,
} from './schemas/timetable.schema.js';

const gradeNames = [
  'Nursery',
  'LKG',
  'UKG',
  'Class 1',
  'Class 2',
  'Class 3',
  'Class 4',
  'Class 5',
  'Class 6',
  'Class 7',
  'Class 8',
  'Class 9',
  'Class 10',
] as const;

const timetableDayOrder = [
  TimetableDay.SUNDAY,
  TimetableDay.MONDAY,
  TimetableDay.TUESDAY,
  TimetableDay.WEDNESDAY,
  TimetableDay.THURSDAY,
  TimetableDay.FRIDAY,
  TimetableDay.SATURDAY,
];

export interface CurrentClassReference {
  _id: Types.ObjectId;
  className: string;
  section: string;
  academicYear: string;
}

interface ScheduleStudent {
  _id: Types.ObjectId;
  firstName: string;
  middleName?: string;
  lastName: string;
  profileImage?: string;
  currentClassId?: Types.ObjectId | CurrentClassReference;
}

export interface PopulatedTimetable {
  _id: Types.ObjectId;
  classId: CurrentClassReference;
  academicYearId: { _id: Types.ObjectId; name: string };
  sessionType: AcademicSessionType;
  status: TimetableStatus;
  publishedAt?: Date;
  entries: Array<{
    dayOfWeek: TimetableDay;
    periodId: {
      _id: Types.ObjectId;
      periodNumber: number;
      startTime: string;
      endTime: string;
      sessionType: AcademicSessionType;
    };
    subjectId: { _id: Types.ObjectId; name: string; subjectType: SubjectType };
    teacherId: {
      _id: Types.ObjectId;
      employeeId: string;
      userId: { displayName?: string; username?: string };
    };
  }>;
}

export interface MyTimetableResponse {
  role: UserRole;
  currentAcademicYearId?: Types.ObjectId;
  currentAcademicYearName?: string;
  message?: string;
  schedules: Array<PopulatedTimetable & {
    students: Array<{
      _id: Types.ObjectId;
      displayName: string;
      profileImage?: string;
    }>;
  }>;
  freePeriods?: Array<{
    academicYearId: { _id: Types.ObjectId; name: string };
    sessionType: AcademicSessionType;
    dayOfWeek: TimetableDay;
    period: {
      _id: Types.ObjectId;
      periodNumber: number;
      startTime: string;
      endTime: string;
    };
  }>;
  scheduleBreaks?: Array<{
    academicYearId: { _id: Types.ObjectId; name: string };
    sessionType: AcademicSessionType;
    scheduleBreak: {
      _id: Types.ObjectId;
      name: string;
      startTime: string;
      endTime: string;
    };
  }>;
}

@Injectable()
export class AcademicManagementService {
  constructor(
    @InjectModel(AcademicYear.name)
    private readonly academicYearModel: Model<AcademicYear>,
    @InjectModel(SchoolClass.name)
    private readonly classModel: Model<SchoolClass>,
    @InjectModel(Subject.name)
    private readonly subjectModel: Model<Subject>,
    @InjectModel(Book.name)
    private readonly bookModel: Model<Book>,
    @InjectModel(Teacher.name)
    private readonly teacherModel: Model<Teacher>,
    @InjectModel(TeacherAssignment.name)
    private readonly assignmentModel: Model<TeacherAssignment>,
    @InjectModel(User.name)
    private readonly userModel: Model<User>,
    @InjectModel(AcademicPeriod.name)
    private readonly periodModel: Model<AcademicPeriod>,
    @InjectModel(ClassPeriodSetting.name)
    private readonly classPeriodSettingModel: Model<ClassPeriodSetting>,
    @InjectModel(ScheduleBreak.name)
    private readonly scheduleBreakModel: Model<ScheduleBreak>,
    @InjectModel(Timetable.name)
    private readonly timetableModel: Model<Timetable>,
    @InjectModel(Student.name)
    private readonly studentModel: Model<Student>,
    @InjectModel(ParentStudent.name)
    private readonly parentStudentModel: Model<ParentStudent>,
  ) {}

  async findSubjects(classId?: string) {
    const filter: Record<string, unknown> = {};
    if (classId) filter.classIds = this.objectId(classId, 'class');
    const subjects = await this.subjectModel.find(filter)
      .sort({ name: 1, _id: 1 })
      .lean();
    if (!subjects.length) return [];

    const counts = await this.bookModel.aggregate<{ _id: Types.ObjectId; count: number }>([
      { $match: { subjectId: { $in: subjects.map((subject) => subject._id) }, isActive: true } },
      { $group: { _id: '$subjectId', count: { $sum: 1 } } },
    ]);
    const bookCounts = new Map(counts.map((row) => [row._id.toString(), row.count]));
    return subjects.map((subject) => ({
      ...subject,
      bookCount: bookCounts.get(subject._id.toString()) ?? 0,
    }));
  }

  async createSubject(dto: CreateSubjectDto) {
    const classes = await this.validateClassGroup(dto.classIds);
    try {
      return await this.subjectModel.create({
        name: dto.name.trim(),
        code: dto.code.trim().toUpperCase(),
        description: dto.description?.trim(),
        subjectType: dto.subjectType ?? SubjectType.COMPULSORY,
        classIds: classes.map((schoolClass) => schoolClass._id),
        isActive: true,
      });
    } catch (error) {
      this.throwDuplicate(error, 'A subject with this code already exists');
    }
  }

  async updateSubject(id: string, dto: UpdateSubjectDto) {
    const subject = await this.subjectModel.findById(this.objectId(id, 'subject'));
    if (!subject) throw new NotFoundException('Subject not found');
    if (dto.classIds) {
      const classes = await this.validateClassGroup(dto.classIds);
      const offeredClassIds = new Set(classes.map((schoolClass) => schoolClass._id.toString()));
      const books = await this.bookModel.find({ subjectId: subject._id, isActive: true }).lean();
      if (books.some((book) => book.classIds.some((classId) => !offeredClassIds.has(classId.toString())))) {
        throw new ConflictException('Update or deactivate this subject books before changing its class sections');
      }
      const allocations = await this.assignmentModel.find({ subjectId: subject._id, isActive: true }).lean();
      if (allocations.some((assignment) => !offeredClassIds.has(assignment.classId.toString()))) {
        throw new ConflictException('Remove teacher allocations before removing their class sections from this subject');
      }
      subject.classIds = classes.map((schoolClass) => schoolClass._id);
    }
    if (dto.name !== undefined) subject.name = dto.name.trim();
    if (dto.code !== undefined) subject.code = dto.code.trim().toUpperCase();
    if (dto.description !== undefined) subject.description = dto.description.trim();
    if (dto.subjectType !== undefined) subject.subjectType = dto.subjectType;
    if (dto.isActive !== undefined && !dto.isActive) {
      if (await this.assignmentModel.findOne({ subjectId: subject._id, isActive: true }).lean()) {
        throw new ConflictException('Remove active teacher allocations before deactivating this subject');
      }
      subject.isActive = false;
    } else if (dto.isActive !== undefined) {
      subject.isActive = dto.isActive;
    }
    try {
      return await subject.save();
    } catch (error) {
      this.throwDuplicate(error, 'A subject with this code already exists');
    }
  }

  async findBooks(classId?: string, subjectId?: string) {
    const filter: Record<string, unknown> = {};
    if (classId) filter.classIds = this.objectId(classId, 'class');
    if (subjectId) filter.subjectId = this.objectId(subjectId, 'subject');
    return this.bookModel.find(filter)
      .populate('subjectId', 'name code subjectType')
      .populate('classIds', 'className section academicYear')
      .sort({ title: 1, _id: 1 })
      .lean();
  }

  async createBook(dto: CreateBookDto) {
    const subject = await this.subjectModel.findById(this.objectId(dto.subjectId, 'subject')).lean();
    if (!subject || !subject.isActive) throw new NotFoundException('Active subject not found');
    const classes = await this.validateClassGroup(dto.classIds);
    this.validateSubjectClasses(subject, classes);
    return this.bookModel.create({
      ...dto,
      title: dto.title.trim(),
      author: dto.author?.trim(),
      publisher: dto.publisher?.trim(),
      edition: dto.edition?.trim(),
      isbn: dto.isbn?.trim(),
      classIds: classes.map((schoolClass) => schoolClass._id),
      isActive: true,
    });
  }

  async updateBook(id: string, dto: UpdateBookDto) {
    const book = await this.bookModel.findById(this.objectId(id, 'book'));
    if (!book) throw new NotFoundException('Book not found');
    const subjectId = dto.subjectId ? this.objectId(dto.subjectId, 'subject') : book.subjectId;
    const subject = await this.subjectModel.findById(subjectId).lean();
    if (!subject || !subject.isActive) throw new NotFoundException('Active subject not found');
    const classIds = dto.classIds ?? book.classIds.map((classId) => classId.toString());
    const classes = await this.validateClassGroup(classIds);
    this.validateSubjectClasses(subject, classes);

    book.subjectId = subject._id;
    book.classIds = classes.map((schoolClass) => schoolClass._id);
    if (dto.title !== undefined) book.title = dto.title.trim();
    if (dto.author !== undefined) book.author = dto.author.trim();
    if (dto.publisher !== undefined) book.publisher = dto.publisher.trim();
    if (dto.edition !== undefined) book.edition = dto.edition.trim();
    if (dto.publicationYear !== undefined) book.publicationYear = dto.publicationYear;
    if (dto.isbn !== undefined) book.isbn = dto.isbn.trim();
    if (dto.designation !== undefined) book.designation = dto.designation;
    if (dto.isActive !== undefined) book.isActive = dto.isActive;
    return book.save();
  }

  async findTeacherAccounts() {
    const [accounts, profiles] = await Promise.all([
      this.userModel.find({ role: { $in: TEACHING_STAFF_ROLES }, isActive: true })
        .select('displayName username email')
        .sort({ displayName: 1, username: 1 })
        .lean(),
      this.teacherModel.find().select('userId').lean(),
    ]);
    const linkedIds = new Set(profiles.map((profile) => profile.userId.toString()));
    return accounts
      .filter((account) => !linkedIds.has(account._id.toString()))
      .map((account) => ({
        userId: account._id,
        displayName: account.displayName,
        username: account.username,
        email: account.email,
      }));
  }

  async findTeacherProfiles() {
    const profiles = await this.teacherModel.find({ isActive: true })
      .populate({ path: 'userId', select: 'displayName username email isActive role', match: { isActive: true, role: { $in: TEACHING_STAFF_ROLES } } })
      .sort({ employeeId: 1 })
      .lean();
    return profiles.filter((profile) => profile.userId);
  }

  async findTeacherProfile(id: string) {
    const teacherId = this.objectId(id, 'teacher');
    const teacher = await this.teacherModel.findOne({ _id: teacherId, isActive: true })
      .populate({
        path: 'userId',
        select: 'displayName username email phoneNumber occupation employerName workplaceAddress permanentAddress temporaryAddress profileImage isActive role',
        match: { isActive: true, role: { $in: TEACHING_STAFF_ROLES } },
      })
      .lean();
    if (!teacher?.userId) throw new NotFoundException('Active teacher profile not found');

    const assignments = await this.assignmentModel.find({
      teacherId,
      isActive: true,
    })
      .populate('classId', 'className section academicYear')
      .populate('subjectId', 'name code subjectType')
      .populate('academicYearId', 'name')
      .sort({ academicYearId: -1, classId: 1, subjectId: 1 })
      .lean();

    const schedules = await this.timetableModel.find({
      status: TimetableStatus.PUBLISHED,
      'entries.teacherId': teacherId,
    })
      .populate('classId', 'className section academicYear')
      .populate('academicYearId', 'name')
      .populate('entries.periodId', 'periodNumber startTime endTime')
      .populate('entries.subjectId', 'name code')
      .lean();
    const periods = schedules.flatMap((schedule) => schedule.entries
      .filter((entry) => entry.teacherId.toString() === teacherId.toString())
      .map((entry) => ({
        sessionType: schedule.sessionType,
        dayOfWeek: entry.dayOfWeek,
        period: entry.periodId,
        subject: entry.subjectId,
        class: schedule.classId,
        academicYear: schedule.academicYearId,
      })))
      .sort((first, second) => {
        const firstPeriodNumber = (first.period as unknown as { periodNumber?: number }).periodNumber ?? 0;
        const secondPeriodNumber = (second.period as unknown as { periodNumber?: number }).periodNumber ?? 0;
        return timetableDayOrder.indexOf(first.dayOfWeek)
          - timetableDayOrder.indexOf(second.dayOfWeek)
          || firstPeriodNumber - secondPeriodNumber;
      });

    return { ...teacher, assignments, periods };
  }

  async createTeacherProfile(dto: CreateTeacherProfileDto) {
    const userId = this.objectId(dto.userId, 'teacher account');
    const user = await this.userModel.findById(userId).lean();
    if (!user || !TEACHING_STAFF_ROLES.includes(user.role as (typeof TEACHING_STAFF_ROLES)[number]) || !user.isActive) {
      throw new NotFoundException('Active teacher account not found');
    }
    if (await this.teacherModel.findOne({ userId }).lean()) {
      throw new ConflictException('This teacher account already has a profile');
    }
    const nameParts = (user.displayName || user.username || 'Teacher')
      .trim()
      .split(/\s+/);
    const firstName = nameParts.shift() || 'Teacher';
    const lastName = nameParts.pop() || firstName;
    try {
      return await this.teacherModel.create({
        userId,
        employeeId: dto.employeeId.trim().toUpperCase(),
        firstName,
        middleName: nameParts.join(' '),
        lastName,
        qualification: dto.qualification?.trim(),
        gender: dto.gender,
        birthplace: dto.birthplace?.trim(),
        permanentAddress: dto.permanentAddress?.trim(),
        dateOfBirth: dto.dateOfBirth ? new Date(dto.dateOfBirth) : undefined,
        isActive: true,
      });
    } catch (error) {
      this.throwDuplicate(error, 'This employee ID is already in use');
    }
  }

  async updateTeacherProfile(id: string, dto: UpdateTeacherProfileDto) {
    const teacher = await this.teacherModel.findById(this.objectId(id, 'teacher'));
    if (!teacher) throw new NotFoundException('Teacher profile not found');
    if (dto.gender !== undefined) teacher.gender = dto.gender;
    if (dto.birthplace !== undefined) teacher.birthplace = dto.birthplace.trim();
    if (dto.permanentAddress !== undefined) teacher.permanentAddress = dto.permanentAddress.trim();
    if (dto.dateOfBirth !== undefined) teacher.dateOfBirth = new Date(dto.dateOfBirth);
    return teacher.save();
  }

  async findAllocations(className: string, academicYearId: string) {
    const yearId = this.objectId(academicYearId, 'academic year');
    const year = await this.academicYearModel.findById(yearId).lean();
    if (!year) throw new NotFoundException('Academic year not found');
    const classes = await this.classModel.find({
      className: className.trim(),
      academicYear: year.name,
      isActive: true,
    }).sort({ section: 1 }).lean();
    const classIds = classes.map((schoolClass) => schoolClass._id);
    const [subjects, assignments, books] = classIds.length
      ? await Promise.all([
          this.subjectModel.find({ classIds: { $in: classIds }, isActive: true })
            .sort({ name: 1 })
            .lean(),
          this.assignmentModel.find({
            classId: { $in: classIds },
            academicYearId: yearId,
            isActive: true,
          })
            .populate({ path: 'teacherId', select: 'employeeId userId', populate: { path: 'userId', select: 'displayName username' } })
            .populate('subjectId', 'name code subjectType')
            .lean(),
          this.bookModel.find({ classIds: { $in: classIds }, isActive: true }).lean(),
        ])
      : [[], [], []];
    return { classes, subjects, assignments, books };
  }

  async saveAssignment(dto: SaveTeacherAssignmentDto) {
    const classId = this.objectId(dto.classId, 'class');
    const subjectId = this.objectId(dto.subjectId, 'subject');
    const teacherId = this.objectId(dto.teacherId, 'teacher');
    const [schoolClass, subject, teacher] = await Promise.all([
      this.classModel.findById(classId).lean(),
      this.subjectModel.findById(subjectId).lean(),
      this.teacherModel.findById(teacherId).lean(),
    ]);
    if (!schoolClass || !schoolClass.isActive) throw new NotFoundException('Active class section not found');
    if (!subject || !subject.isActive || !subject.classIds.some((id) => id.toString() === classId.toString())) {
      throw new BadRequestException('The subject is not offered for this class section');
    }
    if (!teacher || !teacher.isActive) throw new NotFoundException('Active teacher profile not found');
    const teacherAccount = await this.userModel.findOne({
      _id: teacher.userId,
      role: { $in: TEACHING_STAFF_ROLES },
      isActive: true,
    }).lean();
    if (!teacherAccount) throw new NotFoundException('Active teacher account not found');
    const year = await this.academicYearModel.findOne({ name: schoolClass.academicYear }).lean();
    if (!year) throw new NotFoundException('Academic year for this class section was not found');

    const existing = await this.assignmentModel.findOne({ classId, subjectId, academicYearId: year._id }).lean();
    if (existing && existing.teacherId.toString() !== teacherId.toString()
      && await this.timetableModel.findOne({
        classId,
        academicYearId: year._id,
        status: TimetableStatus.PUBLISHED,
        'entries.subjectId': subjectId,
      }).lean()) {
      throw new ConflictException('Unpublish this section timetable before changing its teacher allocation');
    }

    return this.assignmentModel.findOneAndUpdate(
      { classId, subjectId, academicYearId: year._id },
      { $set: { teacherId, isActive: true } },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    ).populate('teacherId', 'employeeId userId')
      .populate('subjectId', 'name code subjectType')
      .lean();
  }

  async removeAssignment(classIdValue: string, subjectIdValue: string) {
    const classId = this.objectId(classIdValue, 'class');
    const subjectId = this.objectId(subjectIdValue, 'subject');
    const schoolClass = await this.classModel.findById(classId).lean();
    if (!schoolClass) throw new NotFoundException('Class section not found');
    const year = await this.academicYearModel.findOne({ name: schoolClass.academicYear }).lean();
    if (!year) throw new NotFoundException('Academic year for this class section was not found');
    if (await this.timetableModel.findOne({
      classId,
      academicYearId: year._id,
      status: TimetableStatus.PUBLISHED,
      'entries.subjectId': subjectId,
    }).lean()) {
      throw new ConflictException('Unpublish this section timetable before removing its teacher allocation');
    }
    const assignment = await this.assignmentModel.findOneAndUpdate(
      { classId, subjectId, academicYearId: year._id, isActive: true },
      { $set: { isActive: false } },
      { new: true },
    );
    if (!assignment) throw new NotFoundException('Teacher allocation not found');
    return assignment;
  }

  async findPeriods(
    academicYearId: string,
    sessionType: AcademicSessionType = AcademicSessionType.REGULAR,
  ) {
    const yearId = this.objectId(academicYearId, 'academic year');
    const year = await this.academicYearModel.findById(yearId).lean();
    if (!year) throw new NotFoundException('Academic year not found');
    return this.periodModel.find({
      academicYearId: yearId,
      ...this.sessionTypeFilter(sessionType),
    })
      .sort({ periodNumber: 1 })
      .lean();
  }

  async findPeriodSettings(
    academicYearId: string,
    sessionType: AcademicSessionType = AcademicSessionType.REGULAR,
  ) {
    const yearId = this.objectId(academicYearId, 'academic year');
    const year = await this.academicYearModel.findById(yearId).lean();
    if (!year) throw new NotFoundException('Academic year not found');
    const savedSettings = await this.classPeriodSettingModel.find({
      academicYearId: yearId,
      ...this.sessionTypeFilter(sessionType),
    }).lean();
    const savedByClass = new Map(savedSettings.map((setting) => [setting.className, setting.periodCount]));
    return gradeNames.map((className, index) => ({
      className,
      periodCount: savedByClass.get(className) ?? (index < 6 ? 6 : 7),
    }));
  }

  async updatePeriodSettings(dto: UpdatePeriodSettingsDto) {
    const yearId = this.objectId(dto.academicYearId, 'academic year');
    const sessionType = dto.sessionType ?? AcademicSessionType.REGULAR;
    const year = await this.academicYearModel.findById(yearId).lean();
    if (!year) throw new NotFoundException('Academic year not found');

    const settingsByClass = new Map(dto.settings.map((setting) => [setting.className, setting.periodCount]));
    if (settingsByClass.size !== gradeNames.length || gradeNames.some((name) => !settingsByClass.has(name))) {
      throw new BadRequestException('Provide one period count for every grade from Nursery through Class 10');
    }
    for (const [index, className] of gradeNames.entries()) {
      const periodCount = settingsByClass.get(className);
      if (index < 6 ? periodCount !== 5 && periodCount !== 6 : periodCount !== 7) {
        throw new BadRequestException(
          index < 6
            ? `${className} must have five or six periods`
            : `${className} must have seven periods`,
        );
      }
    }

    const periodRecords = await this.periodModel.find({
      academicYearId: yearId,
      ...this.sessionTypeFilter(sessionType),
    }).select('_id periodNumber').lean();
    const periodNumberById = new Map(periodRecords.map((period) => [period._id.toString(), period.periodNumber]));
    const existingSettings = await this.classPeriodSettingModel.find({
      academicYearId: yearId,
      ...this.sessionTypeFilter(sessionType),
    });
    const existingByClass = new Map(existingSettings.map((setting) => [setting.className, setting]));

    for (const className of gradeNames) {
      const periodCount = settingsByClass.get(className);
      if (periodCount === undefined) continue;
      const schoolClasses = await this.classModel.find({
        className,
        academicYear: year.name,
        isActive: true,
      }).select('_id').lean();
      const affectedTimetables = schoolClasses.length
        ? await this.timetableModel.find({
            classId: { $in: schoolClasses.map((schoolClass) => schoolClass._id) },
            academicYearId: yearId,
            ...this.sessionTypeFilter(sessionType),
          })
        : [];
      for (const timetable of affectedTimetables) {
        const entries = timetable.entries.filter((entry) => (
          (periodNumberById.get(entry.periodId.toString()) ?? 0) <= periodCount
        ));
        if (entries.length !== timetable.entries.length) {
          timetable.entries = entries;
          await timetable.save();
        }
      }

      const existing = existingByClass.get(className);
      if (existing) {
        existing.periodCount = periodCount;
        await existing.save();
      } else {
        await this.classPeriodSettingModel.create({
          academicYearId: yearId,
          sessionType,
          className,
          periodCount,
        });
      }
    }

    return this.findPeriodSettings(yearId.toString(), sessionType);
  }

  async findScheduleBreaks(
    academicYearId: string,
    sessionType: AcademicSessionType = AcademicSessionType.REGULAR,
  ) {
    const yearId = this.objectId(academicYearId, 'academic year');
    if (!await this.academicYearModel.findById(yearId).lean()) {
      throw new NotFoundException('Academic year not found');
    }
    return this.scheduleBreakModel.find({
      academicYearId: yearId,
      ...this.sessionTypeFilter(sessionType),
    }).sort({ startTime: 1 }).lean();
  }

  async createScheduleBreak(dto: CreateScheduleBreakDto) {
    const yearId = this.objectId(dto.academicYearId, 'academic year');
    const sessionType = dto.sessionType ?? AcademicSessionType.REGULAR;
    if (!await this.academicYearModel.findById(yearId).lean()) {
      throw new NotFoundException('Academic year not found');
    }
    this.validatePeriodTimes(dto.startTime, dto.endTime);
    await this.ensureBreakIntervalAvailable(yearId, sessionType, dto.startTime, dto.endTime);
    try {
      return await this.scheduleBreakModel.create({
        academicYearId: yearId,
        sessionType,
        name: dto.name.trim(),
        startTime: dto.startTime,
        endTime: dto.endTime,
      });
    } catch (error) {
      this.throwDuplicate(error, 'A break with this name already exists for the selected session and academic year');
    }
  }

  async updateScheduleBreak(id: string, dto: UpdateScheduleBreakDto) {
    const breakId = this.objectId(id, 'schedule break');
    const scheduleBreak = await this.scheduleBreakModel.findById(breakId);
    if (!scheduleBreak) throw new NotFoundException('Schedule break not found');
    const startTime = dto.startTime ?? scheduleBreak.startTime;
    const endTime = dto.endTime ?? scheduleBreak.endTime;
    this.validatePeriodTimes(startTime, endTime);
    await this.ensureBreakIntervalAvailable(
      scheduleBreak.academicYearId,
      scheduleBreak.sessionType ?? AcademicSessionType.REGULAR,
      startTime,
      endTime,
      breakId,
    );
    if (dto.name !== undefined) scheduleBreak.name = dto.name;
    scheduleBreak.startTime = startTime;
    scheduleBreak.endTime = endTime;
    try {
      return await scheduleBreak.save();
    } catch (error) {
      this.throwDuplicate(error, 'A break with this name already exists for the selected session and academic year');
    }
  }

  async removeScheduleBreak(id: string) {
    const scheduleBreak = await this.scheduleBreakModel.findByIdAndDelete(
      this.objectId(id, 'schedule break'),
    );
    if (!scheduleBreak) throw new NotFoundException('Schedule break not found');
    return { deleted: true };
  }

  async createPeriod(dto: CreatePeriodDto) {
    const yearId = this.objectId(dto.academicYearId, 'academic year');
    const sessionType = dto.sessionType ?? AcademicSessionType.REGULAR;
    if (!await this.academicYearModel.findById(yearId).lean()) {
      throw new NotFoundException('Academic year not found');
    }
    this.validatePeriodTimes(dto.startTime, dto.endTime);
    const overlapping = await this.periodModel.findOne({
      academicYearId: yearId,
      sessionType,
      isActive: true,
      startTime: { $lt: dto.endTime },
      endTime: { $gt: dto.startTime },
    }).lean();
    if (overlapping) throw new ConflictException(`This period overlaps period ${overlapping.periodNumber}`);
    const overlappingBreak = await this.scheduleBreakModel.findOne({
      academicYearId: yearId,
      ...this.sessionTypeFilter(sessionType),
      startTime: { $lt: dto.endTime },
      endTime: { $gt: dto.startTime },
    }).lean();
    if (overlappingBreak) throw new ConflictException(`This period overlaps ${overlappingBreak.name}`);
    try {
      return await this.periodModel.create({
        ...dto,
        academicYearId: yearId,
        sessionType,
        isActive: true,
      });
    } catch (error) {
      this.throwDuplicate(error, 'This period number already exists for this session and academic year');
    }
  }

  async deactivatePeriod(id: string) {
    return this.updatePeriod(id, { isActive: false });
  }

  async updatePeriod(id: string, dto: UpdatePeriodDto) {
    const periodId = this.objectId(id, 'period');
    const period = await this.periodModel.findById(periodId);
    if (!period) throw new NotFoundException('Period not found');
    const timetableReference = await this.timetableModel.findOne({ 'entries.periodId': periodId }).lean();
    const intervalChanged = (dto.startTime !== undefined && dto.startTime !== period.startTime)
      || (dto.endTime !== undefined && dto.endTime !== period.endTime);
    const numberChanged = dto.periodNumber !== undefined && dto.periodNumber !== period.periodNumber;
    const sessionTypeChanged = dto.sessionType !== undefined
      && dto.sessionType !== (period.sessionType ?? AcademicSessionType.REGULAR);
    if (timetableReference && (numberChanged || sessionTypeChanged || dto.isActive === false)) {
      throw new ConflictException('A period referenced in a timetable cannot be renumbered, moved, or deactivated');
    }
    const sessionType = dto.sessionType ?? period.sessionType ?? AcademicSessionType.REGULAR;
    const startTime = dto.startTime ?? period.startTime;
    const endTime = dto.endTime ?? period.endTime;
    this.validatePeriodTimes(startTime, endTime);
    if ((dto.isActive ?? period.isActive) && (intervalChanged || dto.isActive === true)) {
      const overlapping = await this.periodModel.findOne({
        _id: { $ne: periodId },
        academicYearId: period.academicYearId,
        sessionType,
        isActive: true,
        startTime: { $lt: endTime },
        endTime: { $gt: startTime },
      }).lean();
      if (overlapping) throw new ConflictException(`This period overlaps period ${overlapping.periodNumber}`);
      const overlappingBreak = await this.scheduleBreakModel.findOne({
        academicYearId: period.academicYearId,
        ...this.sessionTypeFilter(sessionType),
        startTime: { $lt: endTime },
        endTime: { $gt: startTime },
      }).lean();
      if (overlappingBreak) throw new ConflictException(`This period overlaps ${overlappingBreak.name}`);
    }
    if (dto.periodNumber !== undefined) period.periodNumber = dto.periodNumber;
    period.sessionType = sessionType;
    period.startTime = startTime;
    period.endTime = endTime;
    if (dto.isActive !== undefined) period.isActive = dto.isActive;
    try {
      return await period.save();
    } catch (error) {
      this.throwDuplicate(error, 'This period number already exists for this session and academic year');
    }
  }

  async findTimetables(
    academicYearId?: string,
    status?: TimetableStatus,
    sessionType?: AcademicSessionType,
    dayOfWeek?: TimetableDay,
  ) {
    const filter: Record<string, unknown> = {};
    if (academicYearId) filter.academicYearId = this.objectId(academicYearId, 'academic year');
    if (status) filter.status = status;
    if (sessionType) Object.assign(filter, this.sessionTypeFilter(sessionType));
    if (dayOfWeek) filter['entries.dayOfWeek'] = dayOfWeek;
    return this.timetableModel.find(filter)
      .populate('classId', 'className section academicYear')
      .populate('academicYearId', 'name')
      .populate('entries.periodId', 'periodNumber startTime endTime sessionType')
      .populate('entries.subjectId', 'name code subjectType')
      .populate({ path: 'entries.teacherId', select: 'employeeId userId', populate: { path: 'userId', select: 'displayName username' } })
      .sort({ academicYearId: -1, classId: 1 })
      .lean();
  }

  async findMyTimetables(
    userIdValue: string,
    role: UserRole,
    academicYearId?: string,
    sessionType?: AcademicSessionType,
    dayOfWeek?: TimetableDay,
  ): Promise<MyTimetableResponse> {
    const userId = this.objectId(userIdValue, 'user');
    const currentAcademicYear = await this.academicYearModel.findOne({ isCurrent: true }).select('_id name').lean();
    const filter: Record<string, unknown> = { status: TimetableStatus.PUBLISHED };
    if (academicYearId) filter.academicYearId = this.objectId(academicYearId, 'academic year');
    if (sessionType) Object.assign(filter, this.sessionTypeFilter(sessionType));
    if (dayOfWeek) filter['entries.dayOfWeek'] = dayOfWeek;

    if (TEACHING_STAFF_ROLES.includes(role as (typeof TEACHING_STAFF_ROLES)[number])) {
      const teacher = await this.teacherModel.findOne({ userId, isActive: true }).lean();
      if (!teacher) {
        return {
          role,
          schedules: [],
          currentAcademicYearId: currentAcademicYear?._id,
          currentAcademicYearName: currentAcademicYear?.name,
          message: 'No active teacher profile is linked to this login. Ask the school administrator to link or activate your teacher profile.',
        };
      }
      filter['entries.teacherId'] = teacher._id;
      const timetables = await this.timetableModel.find(filter)
        .populate('classId', 'className section academicYear')
        .populate('academicYearId', 'name')
        .populate('entries.periodId', 'periodNumber startTime endTime sessionType')
        .populate('entries.subjectId', 'name code subjectType')
        .populate({ path: 'entries.teacherId', select: 'employeeId userId', populate: { path: 'userId', select: 'displayName username' } })
        .sort({ academicYearId: -1, classId: 1 })
        .lean<PopulatedTimetable[]>();
      const schedules: MyTimetableResponse['schedules'] = timetables.map((timetable) => ({
        ...timetable,
        entries: timetable.entries.filter((entry) => (
          Boolean(entry.teacherId) && entry.teacherId._id.toString() === teacher._id.toString()
          && (!dayOfWeek || entry.dayOfWeek === dayOfWeek)
        )),
        students: [],
      }));
      const timetableClassIds = [...new Set(schedules.map((schedule) => schedule.classId._id.toString()))]
        .map((id) => new Types.ObjectId(id));
      const roster = timetableClassIds.length
        ? await this.studentModel.find({
            currentClassId: { $in: timetableClassIds },
            status: StudentStatus.ACTIVE,
          } as any).select('firstName middleName lastName profileImage currentClassId').lean<ScheduleStudent[]>()
        : [];
      const studentsByClass = new Map<string, ScheduleStudent[]>();
      for (const student of roster) {
        const classId = student.currentClassId instanceof Types.ObjectId
          ? student.currentClassId.toString()
          : student.currentClassId?._id.toString();
        if (!classId) continue;
        studentsByClass.set(classId, [...(studentsByClass.get(classId) || []), student]);
      }
      for (const schedule of schedules) {
        schedule.students = (studentsByClass.get(schedule.classId._id.toString()) || []).map((student) => ({
          _id: student._id,
          displayName: [student.firstName, student.middleName, student.lastName].filter(Boolean).join(' '),
          profileImage: student.profileImage,
        }));
      }
      const yearSessions = new Map<string, {
        academicYearId: PopulatedTimetable['academicYearId'];
        sessionType: AcademicSessionType;
      }>();
      for (const schedule of schedules) {
        const key = `${schedule.academicYearId._id.toString()}:${schedule.sessionType}`;
        yearSessions.set(key, {
          academicYearId: schedule.academicYearId,
          sessionType: schedule.sessionType,
        });
      }
      const weekdays = [
        TimetableDay.MONDAY,
        TimetableDay.TUESDAY,
        TimetableDay.WEDNESDAY,
        TimetableDay.THURSDAY,
        TimetableDay.FRIDAY,
      ];
      const freePeriods: NonNullable<MyTimetableResponse['freePeriods']> = [];
      for (const { academicYearId: year, sessionType: session } of yearSessions.values()) {
        const periods = await this.periodModel.find({
          academicYearId: year._id,
          isActive: true,
          ...this.sessionTypeFilter(session),
        }).sort({ periodNumber: 1 }).lean();
        const assigned = new Set(schedules.flatMap((schedule) => (
          schedule.academicYearId._id.toString() === year._id.toString()
          && schedule.sessionType === session
            ? schedule.entries.map((entry) => `${entry.dayOfWeek}:${entry.periodId._id.toString()}`)
            : []
        )));
        for (const period of periods) {
          for (const day of dayOfWeek ? [dayOfWeek] : weekdays) {
            if (!assigned.has(`${day}:${period._id.toString()}`)) {
              freePeriods.push({
                academicYearId: year,
                sessionType: session,
                dayOfWeek: day,
                period: {
                  _id: period._id,
                  periodNumber: period.periodNumber,
                  startTime: period.startTime,
                  endTime: period.endTime,
                },
              });
            }
          }
        }
      }
      const scheduleBreaks = await this.findScheduleBreaksForTimetables(schedules);
      return {
        role,
        currentAcademicYearId: currentAcademicYear?._id,
        currentAcademicYearName: currentAcademicYear?.name,
        message: schedules.length ? undefined : 'No published timetable entries were found for your active teacher profile. Check that your periods are assigned to your teacher profile and the timetable is published.',
        schedules,
        freePeriods,
        scheduleBreaks,
      };
    }

    let students: ScheduleStudent[] = [];
    if (role === UserRole.STUDENT) {
      const student = await this.studentModel.findOne({ userId })
        .select('firstName middleName lastName profileImage currentClassId')
        .populate('currentClassId', 'className section academicYear')
        .lean<ScheduleStudent>();
      if (student) students = [student];
    } else if (role === UserRole.PARENT) {
      const links = await this.parentStudentModel.find({ parentUserId: userId, isActive: true })
        .select('studentId')
        .lean();
      const studentIds = links.map((link) => link.studentId);
      if (studentIds.length) {
        students = await this.studentModel.find({
          _id: { $in: studentIds },
          currentClassId: { $exists: true, $ne: null },
        })
          .select('firstName middleName lastName profileImage currentClassId')
          .populate('currentClassId', 'className section academicYear')
          .lean<ScheduleStudent[]>();
      }
    } else {
      throw new BadRequestException('This account does not have a personal timetable');
    }

    const studentsByClass = new Map<string, ScheduleStudent[]>();
    for (const student of students) {
      const classReference = student.currentClassId;
      const classId = classReference instanceof Types.ObjectId
        ? classReference
        : classReference?._id;
      if (!classId) continue;
      const key = classId.toString();
      studentsByClass.set(key, [...(studentsByClass.get(key) || []), student]);
    }
    const classIds = [...studentsByClass.keys()].map((id) => new Types.ObjectId(id));
    if (!classIds.length) return { role, schedules: [], currentAcademicYearId: currentAcademicYear?._id, currentAcademicYearName: currentAcademicYear?.name };

    filter.classId = { $in: classIds };
    const timetables = await this.timetableModel.find(filter)
      .populate('classId', 'className section academicYear')
      .populate('academicYearId', 'name')
      .populate('entries.periodId', 'periodNumber startTime endTime sessionType')
      .populate('entries.subjectId', 'name code subjectType')
      .populate({ path: 'entries.teacherId', select: 'employeeId userId', populate: { path: 'userId', select: 'displayName username' } })
      .sort({ academicYearId: -1, classId: 1 })
      .lean<PopulatedTimetable[]>();

    const schedules = timetables.map((timetable) => ({
        ...timetable,
        entries: timetable.entries.filter((entry) => (
          !dayOfWeek || entry.dayOfWeek === dayOfWeek
        )),
        students: studentsByClass.get(timetable.classId._id.toString())?.map((student) => ({
          _id: student._id,
          displayName: [student.firstName, student.middleName, student.lastName].filter(Boolean).join(' '),
          profileImage: student.profileImage,
        })) || [],
      }));
    return {
      role,
      currentAcademicYearId: currentAcademicYear?._id,
      currentAcademicYearName: currentAcademicYear?.name,
      schedules,
      scheduleBreaks: await this.findScheduleBreaksForTimetables(schedules),
    };
  }

  async findTimetable(
    classIdValue: string,
    academicYearId: string,
    sessionType: AcademicSessionType = AcademicSessionType.REGULAR,
  ) {
    const classId = this.objectId(classIdValue, 'class');
    const yearId = this.objectId(academicYearId, 'academic year');
    return this.timetableModel.findOne({
      classId,
      academicYearId: yearId,
      ...this.sessionTypeFilter(sessionType),
    })
      .populate('academicYearId', 'name')
      .populate('entries.periodId', 'periodNumber startTime endTime')
      .populate('entries.subjectId', 'name code subjectType')
      .populate({ path: 'entries.teacherId', select: 'employeeId userId', populate: { path: 'userId', select: 'displayName username' } })
      .lean();
  }

  async saveTimetable(classIdValue: string, dto: SaveTimetableDto) {
    const classId = this.objectId(classIdValue, 'class');
    const yearId = this.objectId(dto.academicYearId, 'academic year');
    const sessionType = dto.sessionType ?? AcademicSessionType.REGULAR;
    const timetableFilter = {
      classId,
      academicYearId: yearId,
      ...this.sessionTypeFilter(sessionType),
    };
    const [schoolClass, year, existing] = await Promise.all([
      this.classModel.findById(classId).lean(),
      this.academicYearModel.findById(yearId).lean(),
      this.timetableModel.findOne(timetableFilter),
    ]);
    if (!schoolClass || !schoolClass.isActive) throw new NotFoundException('Active class section not found');
    if (!year || schoolClass.academicYear !== year.name) {
      throw new BadRequestException('The academic year does not match the selected class section');
    }
    if (existing?.status === TimetableStatus.PUBLISHED) {
      throw new ConflictException('Unpublish the timetable before editing it');
    }
    await this.validateTimetableEntries(
      classId,
      yearId,
      sessionType,
      dto.entries,
      existing?._id,
    );
    const savedTimetable = await this.timetableModel.findOneAndUpdate(
      timetableFilter,
      {
        $set: {
          sessionType,
          entries: dto.entries.map((entry) => ({
            ...entry,
            periodId: this.objectId(entry.periodId, 'period'),
            subjectId: this.objectId(entry.subjectId, 'subject'),
            teacherId: this.objectId(entry.teacherId, 'teacher'),
          })),
          status: TimetableStatus.DRAFT,
        },
        $unset: { publishedAt: 1 },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );

    if (sessionType === AcademicSessionType.REGULAR) {
      const periodRecords = await this.periodModel.find({
        academicYearId: yearId,
        ...this.sessionTypeFilter(AcademicSessionType.REGULAR),
      }).select('_id periodNumber').lean();
      const firstPeriod = periodRecords.find((period) => period.periodNumber === 1);
      if (firstPeriod) {
        const firstPeriodTeacher = dto.entries
          .filter((entry) => entry.periodId === firstPeriod._id.toString())
          .sort((a, b) => timetableDayOrder.indexOf(a.dayOfWeek)
            - timetableDayOrder.indexOf(b.dayOfWeek))[0];

        let firstPeriodTeacherUserId: Types.ObjectId | undefined;
        if (firstPeriodTeacher) {
          const teacher = await this.teacherModel.findById(firstPeriodTeacher.teacherId)
            .select('userId').lean();
          firstPeriodTeacherUserId = teacher?.userId;
        }
        await this.classModel.updateOne(
          { _id: classId },
          firstPeriodTeacherUserId
            ? { $set: { classTeacherId: firstPeriodTeacherUserId } }
            : { $unset: { classTeacherId: 1 } },
        ).exec();
      } else {
        await this.classModel.updateOne({ _id: classId }, { $unset: { classTeacherId: 1 } }).exec();
      }
    }

    return savedTimetable;
  }

  async publishTimetable(id: string) {
    const timetableId = this.objectId(id, 'timetable');
    const timetable = await this.timetableModel.findById(timetableId);
    if (!timetable) throw new NotFoundException('Timetable not found');
    if (!timetable.entries.length) throw new BadRequestException('Add at least one period before publishing');
    await this.validateTimetableEntries(
      timetable.classId,
      timetable.academicYearId,
      timetable.sessionType ?? AcademicSessionType.REGULAR,
      timetable.entries,
      timetableId,
    );
    timetable.status = TimetableStatus.PUBLISHED;
    timetable.publishedAt = new Date();
    return timetable.save();
  }

  async unpublishTimetable(id: string) {
    const timetable = await this.timetableModel.findById(this.objectId(id, 'timetable'));
    if (!timetable) throw new NotFoundException('Timetable not found');
    timetable.status = TimetableStatus.DRAFT;
    timetable.publishedAt = undefined;
    return timetable.save();
  }

  private async findScheduleBreaksForTimetables(
    timetables: Array<Pick<PopulatedTimetable, 'academicYearId' | 'sessionType'>>,
  ) {
    const groups = new Map<string, {
      academicYearId: PopulatedTimetable['academicYearId'];
      sessionType: AcademicSessionType;
    }>();
    for (const timetable of timetables) {
      const key = `${timetable.academicYearId._id.toString()}:${timetable.sessionType}`;
      groups.set(key, {
        academicYearId: timetable.academicYearId,
        sessionType: timetable.sessionType,
      });
    }

    const result: NonNullable<MyTimetableResponse['scheduleBreaks']> = [];
    for (const { academicYearId, sessionType } of groups.values()) {
      const records = await this.scheduleBreakModel.find({
        academicYearId: academicYearId._id,
        ...this.sessionTypeFilter(sessionType),
      }).sort({ startTime: 1 }).lean();
      result.push(...records.map((scheduleBreak) => ({
        academicYearId,
        sessionType,
        scheduleBreak: {
          _id: scheduleBreak._id,
          name: scheduleBreak.name,
          startTime: scheduleBreak.startTime,
          endTime: scheduleBreak.endTime,
        },
      })));
    }
    return result;
  }

  private async validateTimetableEntries(
    classId: Types.ObjectId,
    academicYearId: Types.ObjectId,
    sessionType: AcademicSessionType,
    entries: Array<{
      dayOfWeek: TimetableDay;
      periodId: string | Types.ObjectId;
      subjectId: string | Types.ObjectId;
      teacherId: string | Types.ObjectId;
    }>,
    currentTimetableId?: Types.ObjectId,
  ) {
    const schoolClass = await this.classModel.findById(classId).lean();
    if (!schoolClass) throw new NotFoundException('Class section not found');
    const classPeriodSetting = await this.classPeriodSettingModel.findOne({
      academicYearId,
      className: schoolClass.className,
      ...this.sessionTypeFilter(sessionType),
    }).lean();
    const classGradeIndex = gradeNames.indexOf(schoolClass.className as (typeof gradeNames)[number]);
    const classPeriodCount = classPeriodSetting?.periodCount ?? (classGradeIndex >= 0 && classGradeIndex < 6 ? 6 : 7);
    const normalizedEntries = entries.map((entry) => ({
      ...entry,
      periodId: this.objectId(entry.periodId.toString(), 'period'),
      subjectId: this.objectId(entry.subjectId.toString(), 'subject'),
      teacherId: this.objectId(entry.teacherId.toString(), 'teacher'),
    }));
    const periodIds = [...new Map(
      normalizedEntries.map((entry) => [entry.periodId.toString(), entry.periodId]),
    ).values()];
    const periods = periodIds.length
      ? await this.periodModel.find({
          _id: { $in: periodIds },
          academicYearId,
          isActive: true,
          ...this.sessionTypeFilter(sessionType),
        }).lean()
      : [];
    const periodsById = new Map(periods.map((period) => [period._id.toString(), period]));
    if (periodsById.size !== periodIds.length) {
      throw new BadRequestException('Every timetable entry must use an active period in its session and academic year');
    }
    if (periods.some((period) => period.periodNumber > classPeriodCount)) {
      throw new BadRequestException(`${schoolClass.className} is configured for ${classPeriodCount} periods`);
    }
    const scheduleBreaks = await this.scheduleBreakModel.find({
      academicYearId,
      ...this.sessionTypeFilter(sessionType),
    }).lean();
    if (periods.some((period) => scheduleBreaks.some((scheduleBreak) => this.periodsOverlap(period, scheduleBreak)))) {
      throw new ConflictException('A timetable period overlaps a configured break');
    }

    for (let index = 0; index < normalizedEntries.length; index += 1) {
      const current = normalizedEntries[index];
      const currentPeriod = periodsById.get(current.periodId.toString());
      if (!currentPeriod) throw new BadRequestException('Timetable period was not found');
      for (let otherIndex = index + 1; otherIndex < normalizedEntries.length; otherIndex += 1) {
        const other = normalizedEntries[otherIndex];
        const otherPeriod = periodsById.get(other.periodId.toString());
        if (
          current.dayOfWeek === other.dayOfWeek
          && otherPeriod
          && this.periodsOverlap(currentPeriod, otherPeriod)
        ) {
          throw new ConflictException('A class cannot have two subjects at the same time');
        }
      }

      const [subject, teacherProfile] = await Promise.all([
        this.subjectModel.findOne({
          _id: current.subjectId,
          classIds: classId,
          isActive: true,
        }).lean(),
        this.teacherModel.findOne({ _id: current.teacherId, isActive: true })
          .populate({ path: 'userId', select: 'isActive role', match: { isActive: true, role: { $in: TEACHING_STAFF_ROLES } } })
          .lean(),
      ]);
      if (!subject) throw new BadRequestException('Every timetable entry must use an active subject offered to this section');
      if (!teacherProfile?.userId) throw new BadRequestException('Every timetable entry must use an active teacher account');
    }

    if (!normalizedEntries.length) return;
    const teacherIds = [...new Map(
      normalizedEntries.map((entry) => [entry.teacherId.toString(), entry.teacherId]),
    ).values()];
    const days = [...new Set(normalizedEntries.map((entry) => entry.dayOfWeek))];
    const otherTimetableFilter: Record<string, unknown> = {
      academicYearId,
      $or: [
        { classId },
        {
          entries: {
            $elemMatch: {
              dayOfWeek: { $in: days },
              teacherId: { $in: teacherIds },
            },
          },
        },
      ],
    };
    if (currentTimetableId) otherTimetableFilter._id = { $ne: currentTimetableId };
    const otherTimetables = await this.timetableModel.find(otherTimetableFilter)
      .select('classId entries')
      .lean();
    const otherPeriodIds = [...new Map(
      otherTimetables.flatMap((timetable) => timetable.entries.map((entry) => [
        entry.periodId.toString(),
        this.objectId(entry.periodId.toString(), 'period'),
      ])),
    ).values()];
    const otherPeriods = otherPeriodIds.length
      ? await this.periodModel.find({
          _id: { $in: otherPeriodIds },
          academicYearId,
        }).select('_id startTime endTime').lean()
      : [];
    const otherPeriodsById = new Map(otherPeriods.map((period) => [period._id.toString(), period]));

    const dailyLoads = new Map<string, number>();
    for (const entry of normalizedEntries) {
      const key = `${entry.dayOfWeek}:${entry.teacherId.toString()}`;
      dailyLoads.set(key, (dailyLoads.get(key) || 0) + 1);
    }
    for (const timetable of otherTimetables) {
      for (const entry of timetable.entries) {
        if (!days.includes(entry.dayOfWeek) || !teacherIds.some((teacherId) => teacherId.toString() === entry.teacherId.toString())) {
          continue;
        }
        const key = `${entry.dayOfWeek}:${entry.teacherId.toString()}`;
        dailyLoads.set(key, (dailyLoads.get(key) || 0) + 1);
      }
    }
    if ([...dailyLoads.values()].some((load) => load > 6)) {
      throw new ConflictException('A teacher cannot be assigned more than six teaching periods in one day');
    }

    for (const current of normalizedEntries) {
      const currentPeriod = periodsById.get(current.periodId.toString());
      if (!currentPeriod) continue;
      for (const timetable of otherTimetables) {
        for (const other of timetable.entries) {
          if (other.dayOfWeek !== current.dayOfWeek) continue;
          const otherPeriod = otherPeriodsById.get(other.periodId.toString());
          if (!otherPeriod || !this.periodsOverlap(currentPeriod, otherPeriod)) continue;
          if (timetable.classId.toString() === classId.toString()) {
            throw new ConflictException('This class already has a period scheduled at the selected time');
          }
          if (other.teacherId.toString() === current.teacherId.toString()) {
            throw new ConflictException('This teacher is already scheduled for another class at the selected time');
          }
        }
      }
    }
  }

  private sessionTypeFilter(sessionType: AcademicSessionType) {
    return sessionType === AcademicSessionType.REGULAR
      ? {
          $or: [
            { sessionType: AcademicSessionType.REGULAR },
            { sessionType: { $exists: false } },
          ],
        }
      : { sessionType };
  }

  private periodsOverlap(
    first: Pick<AcademicPeriod, 'startTime' | 'endTime'>,
    second: Pick<AcademicPeriod, 'startTime' | 'endTime'>,
  ) {
    return first.startTime < second.endTime && first.endTime > second.startTime;
  }

  private async validateClassGroup(classIds: string[]) {
    const ids = [...new Set(classIds.map((id) => this.objectId(id, 'class').toString()))];
    const classes = await this.classModel.find({
      _id: { $in: ids },
      isActive: true,
    }).sort({ section: 1 }).lean();
    if (classes.length !== ids.length) {
      throw new BadRequestException('Choose only active class sections');
    }
    if (new Set(classes.map((schoolClass) => schoolClass.className)).size !== 1
      || new Set(classes.map((schoolClass) => schoolClass.academicYear)).size !== 1) {
      throw new BadRequestException('A subject or book must belong to one class and academic year');
    }
    return classes;
  }

  private validateSubjectClasses(
    subject: Pick<Subject, 'classIds'>,
    classes: Array<{ _id: Types.ObjectId }>,
  ) {
    const offeredIn = new Set(subject.classIds.map((id) => id.toString()));
    if (classes.some((schoolClass) => !offeredIn.has(schoolClass._id.toString()))) {
      throw new BadRequestException('The selected book sections must be offered by its subject');
    }
  }

  private validatePeriodTimes(startTime: string, endTime: string) {
    if (startTime >= endTime) {
      throw new BadRequestException('Period end time must be later than its start time');
    }
  }

  private async ensureBreakIntervalAvailable(
    academicYearId: Types.ObjectId,
    sessionType: AcademicSessionType,
    startTime: string,
    endTime: string,
    excludedBreakId?: Types.ObjectId,
  ) {
    const [overlappingPeriod, overlappingBreak] = await Promise.all([
      this.periodModel.findOne({
        academicYearId,
        isActive: true,
        ...this.sessionTypeFilter(sessionType),
        startTime: { $lt: endTime },
        endTime: { $gt: startTime },
      }).select('periodNumber').lean(),
      this.scheduleBreakModel.findOne({
        academicYearId,
        _id: excludedBreakId ? { $ne: excludedBreakId } : { $exists: true },
        ...this.sessionTypeFilter(sessionType),
        startTime: { $lt: endTime },
        endTime: { $gt: startTime },
      }).select('name').lean(),
    ]);
    if (overlappingPeriod) {
      throw new ConflictException(`This break overlaps period ${overlappingPeriod.periodNumber}`);
    }
    if (overlappingBreak) throw new ConflictException(`This break overlaps ${overlappingBreak.name}`);
  }

  private objectId(value: string | Types.ObjectId, label: string) {
    if (!Types.ObjectId.isValid(value)) {
      throw new BadRequestException(`Invalid ${label} ID`);
    }
    return new Types.ObjectId(value);
  }

  private throwDuplicate(error: unknown, message: string): never {
    if (error && typeof error === 'object' && Reflect.get(error, 'code') === 11000) {
      throw new ConflictException(message);
    }
    throw error;
  }

  async findTeacherQuestionScope(userId: string) {
    const teacher = await this.teacherModel.findOne({
      userId: new Types.ObjectId(userId),
      isActive: true,
    }).select('_id').lean();
    if (!teacher) return [];

    const currentYear = await this.academicYearModel.findOne({
      isCurrent: true,
    }).select('_id').lean();
    if (!currentYear) return [];

    const assignments = await this.assignmentModel.find({
      teacherId: teacher._id,
      academicYearId: currentYear._id,
      isActive: true,
    })
      .populate({ path: 'subjectId', select: 'name', match: { isActive: true } })
      .populate({ path: 'classId', select: 'className', match: { isActive: true } })
      .lean();

    return assignments.flatMap((assignment) => {
      const subject = assignment.subjectId as unknown as { name?: string } | null;
      const schoolClass = assignment.classId as unknown as { className?: string } | null;
      return subject?.name && schoolClass?.className
        ? [{ subject: subject.name, classLevel: schoolClass.className }]
        : [];
    });
  }

}
