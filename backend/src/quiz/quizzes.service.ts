import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import { randomInt } from 'node:crypto';
import * as bcrypt from 'bcryptjs';
import { ACADEMIC_STAFF_ROLES, TEACHING_STAFF_ROLES, UserRole } from '../users/schemas/user.schema.js';
import { AcademicManagementService } from '../academic-management/academic-management.service.js';
import { Student, StudentStatus } from '../students/schemas/student.schema.js';
import { DailyAttendance, AttendanceStatus } from '../daily-records/schemas/daily-attendance.schema.js';
import { ParentStudent } from '../parent-students/schemas/parent-student.schema.js';
import { SchoolClass } from '../classes/schemas/class.schema.js';
import { House } from '../houses/schemas/house.schema.js';
import { CompetitionGroup } from '../houses/schemas/competition-group.schema.js';
import { QuizEvent } from './schemas/quiz-event.schema.js';
import { Question, type QuestionCategory, type QuestionType } from './schemas/question.schema.js';
import { SharedAcademicQuestion } from './schemas/shared-academic-question.schema.js';
import { Quiz, QuizQuestionItem } from './schemas/quiz.schema.js';
import { QuizAttempt } from './schemas/quiz-attempt.schema.js';
import { QuizRound } from './schemas/quiz-round.schema.js';
import { GkQuestion, GK_QUESTION_TYPES, type GkQuestionType } from '../gk/schemas/gk-question.schema.js';
import {
  ApproveQuizDto,
  AutoPickQuestionsDto,
  CreateQuizDto,
  FinishAttemptDto,
  GradeAttemptDto,
  JoinQuizDto,
  QueryQuizzesDto,
  QuizQuestionConfigDto,
  SubmitAnswerDto,
  SubmitAudienceAnswerDto,
  UpdateQuizDto,
} from './dto/quizzes.dto.js';
import { CreateQuizRoundDto, UpdateQuizRoundDto } from './dto/quiz-rounds.dto.js';

@Injectable()
export class QuizzesService {
  constructor(
    @InjectModel(Quiz.name) private readonly quizModel: Model<Quiz>,
    @InjectModel(QuizRound.name) private readonly quizRoundModel: Model<QuizRound>,
    @InjectModel(QuizAttempt.name) private readonly attemptModel: Model<QuizAttempt>,
    @InjectModel(Question.name) private readonly questionModel: Model<Question>,
    @InjectModel(SharedAcademicQuestion.name) private readonly sharedQuestionModel: Model<SharedAcademicQuestion>,
    @InjectModel(GkQuestion.name) private readonly gkQuestionModel: Model<GkQuestion>,
    @InjectModel(Student.name) private readonly studentModel: Model<Student>,
    @InjectModel(ParentStudent.name) private readonly parentStudentModel: Model<ParentStudent>,
    @InjectModel(SchoolClass.name) private readonly classModel: Model<SchoolClass>,
    @InjectModel(House.name) private readonly houseModel: Model<House>,
    @InjectModel(CompetitionGroup.name) private readonly groupModel: Model<CompetitionGroup>,
    @InjectModel(QuizEvent.name) private readonly eventModel: Model<QuizEvent>,
    private readonly academicManagement: AcademicManagementService,
    @InjectModel(DailyAttendance.name) private readonly attendanceModel: Model<DailyAttendance>,
  ) {}

  /**
   * Idempotently copies embedded legacy QuizEvent.rounds into quiz_rounds.
   * Existing event documents remain untouched until the UI and all readers
   * have been migrated and the copied records have been verified.
   */
  async migrateLegacyEventRounds() {
    const legacyEvents = await this.eventModel.find({
      rounds: { $exists: true, $ne: [] },
    }).lean();
    let migrated = 0;
    let alreadyPresent = 0;
    let skipped = 0;

    for (const event of legacyEvents) {
      for (let index = 0; index < (event.rounds ?? []).length; index += 1) {
        const legacyRound = event.rounds[index];
        const linkedQuizId = legacyRound.quizId;
        if (!linkedQuizId) {
          skipped += 1;
          continue;
        }
        const programmeQuiz = await this.quizModel.findById(linkedQuizId).select('_id eventId').lean();
        if (!programmeQuiz || (programmeQuiz.eventId
          && String(programmeQuiz.eventId) !== String(event._id))) {
          skipped += 1;
          continue;
        }

        const existing = await this.quizRoundModel.findOne({
          legacyEventId: event._id,
          legacyOrder: index + 1,
        }).select('_id').lean();
        if (existing) {
          alreadyPresent += 1;
          continue;
        }

        const nextOrder = await this.quizRoundModel.countDocuments({ programmeQuizId: programmeQuiz._id }) + 1;
        await this.quizRoundModel.create({
          programmeQuizId: programmeQuiz._id,
          legacyEventId: event._id,
          legacyOrder: index + 1,
          name: legacyRound.name,
          order: nextOrder,
          status: legacyRound.status === 'live' || legacyRound.status === 'completed'
            ? legacyRound.status
            : 'scheduled',
          format: legacyRound.format ?? 'standard_qa',
          questionFormat: legacyRound.questionFormat ?? 'mixed',
          answerMode: legacyRound.answerMode ?? 'direct',
          questionCategoryMode: legacyRound.questionCategoryMode ?? 'mixed',
          questionCategories: legacyRound.questionCategories ?? [],
          questionTopics: legacyRound.questionTopics ?? [],
          teamMechanics: legacyRound.teamMechanics ?? [],
          timeLimitSeconds: legacyRound.timeLimitSeconds ?? 30,
          correctPoints: legacyRound.correctPoints ?? 10,
          wrongPenalty: legacyRound.wrongPenalty ?? 0,
          timeBonusPoints: legacyRound.timeBonusPoints ?? 0,
          negativeMarkingEnabled: legacyRound.negativeMarkingEnabled ?? false,
          allowPass: legacyRound.allowPass ?? false,
          allowAudienceFallback: legacyRound.allowAudienceFallback ?? false,
          audienceAnswerSeconds: legacyRound.audienceAnswerSeconds ?? 20,
          audiencePoints: legacyRound.audiencePoints ?? 0,
          rotationType: legacyRound.rotationType ?? 'unidirectional',
          passPoints: legacyRound.passPoints ?? 5,
          noPassPoints: legacyRound.noPassPoints ?? 0,
          allowSteal: legacyRound.allowSteal ?? false,
          maxAttempts: legacyRound.maxAttempts ?? 1,
          questionCount: legacyRound.questionCount ?? 10,
          scheduledAt: legacyRound.scheduledAt,
          questionQuizId: linkedQuizId,
        });
        migrated += 1;
      }
    }

    return {
      scannedEvents: legacyEvents.length,
      migrated,
      alreadyPresent,
      skipped,
      note: 'Legacy embedded rounds were copied, not deleted. Review the result before retiring legacy fields.',
    };
  }

  async findRounds(programmeQuizId: string, userId: string, role: UserRole) {
    const programme = await this.findDoc(programmeQuizId);
    this.assertCanManageQuiz(programme, userId, role);
    return this.quizRoundModel.find({ programmeQuizId: programme._id })
      .populate('questionQuizId', 'title status totalMarks questionCount')
      .sort({ order: 1 })
      .lean();
  }

  async createRound(
    programmeQuizId: string,
    dto: CreateQuizRoundDto,
    userId: string,
    role: UserRole,
  ) {
    const programme = await this.findDoc(programmeQuizId);
    this.assertCanManageQuiz(programme, userId, role);
    if (!['competition_event', 'class_house', 'subject_classroom'].includes(programme.programmeType)) {
      throw new BadRequestException('This programme type does not support separate quiz rounds');
    }
    const configuredRoundCount = Math.max(1, Number(programme.noOfRounds ?? 1));
    const existingRoundCount = await this.quizRoundModel.countDocuments({ programmeQuizId: programme._id });
    if (existingRoundCount >= configuredRoundCount) {
      throw new BadRequestException(`This quiz programme is configured for ${configuredRoundCount} round(s). Increase the round count in programme settings before adding another round.`);
    }
    if (dto.questionCategoryMode === 'category_based' && !dto.questionCategories?.length) {
      throw new BadRequestException('Choose at least one category for a category-based round');
    }
    if (dto.allowSteal && !dto.allowPass) {
      throw new BadRequestException('Stealing cannot be enabled when passing is disabled');
    }
    if (!(dto.negativeMarkingEnabled ?? false) && (dto.wrongPenalty ?? 0) > 0) {
      throw new BadRequestException('Set the wrong-answer penalty to zero or enable negative marking');
    }
    const questionQuiz = dto.questionQuizId
      ? await this.quizModel.findById(this.objectId(dto.questionQuizId, 'round quiz'))
      : null;
    if (dto.questionQuizId && !questionQuiz) throw new NotFoundException('Round quiz not found');
    if (questionQuiz && programme.eventId && questionQuiz.eventId
      && String(programme.eventId) !== String(questionQuiz.eventId)) {
      throw new BadRequestException('The round quiz belongs to a different competition event');
    }
    const sourceQuestions = questionQuiz?.questions ?? programme.questions ?? [];
    const requestedQuestionIds = [...new Set(dto.questionIds ?? [])];
    if (requestedQuestionIds.length && requestedQuestionIds.some(
      (questionId) => !sourceQuestions.some((question) => String(question.questionId) === questionId),
    )) {
      throw new BadRequestException('Every selected round question must belong to the chosen question set');
    }
    const order = await this.quizRoundModel.countDocuments({ programmeQuizId: programme._id }) + 1;
    const { scheduledAt, questionQuizId, ...roundConfiguration } = dto;
    return this.quizRoundModel.create({
      ...roundConfiguration,
      questionIds: requestedQuestionIds,
      programmeQuizId: programme._id,
      order,
      status: 'draft',
      ...(scheduledAt ? { scheduledAt: new Date(scheduledAt) } : {}),
      ...(questionQuizId ? { questionQuizId: this.objectId(questionQuizId, 'round quiz') } : {}),
    });
  }

  async autoSelectRoundQuestions(
    programmeQuizId: string,
    roundId: string,
    userId: string,
    role: UserRole,
    schoolId: string,
  ) {
    const programme = await this.findDoc(programmeQuizId);
    this.assertCanManageQuiz(programme, userId, role);
    const round = await this.quizRoundModel.findOne({
      _id: this.objectId(roundId, 'quiz round'),
      programmeQuizId: programme._id,
    });
    if (!round) throw new NotFoundException('Quiz round not found');
    if (round.status === 'live' || round.status === 'completed' || round.status === 'cancelled') {
      throw new BadRequestException('Questions cannot be reselected after a round has started');
    }
    const sourceQuiz = round.questionQuizId
      ? await this.quizModel.findById(round.questionQuizId)
      : null;
    if (round.questionQuizId && !sourceQuiz) throw new NotFoundException('The selected round question bank was not found');
    const reserveCount = Math.max(0, Math.min(20, Number(programme.extraQuestionsPerRound ?? 2)));
    const configuredTotal = Number(programme.plannedQuestionsPerRound ?? 0);
    const mainCount = configuredTotal > 0
      ? Math.max(1, configuredTotal - reserveCount)
      : Math.max(1, Number(round.questionCount || 1));
    const requiredCount = mainCount + reserveCount;
    if (requiredCount > 200) {
      throw new BadRequestException('The planned main and reserve question total exceeds the 200-question round limit. Reduce the participant/group count or split the competition into more rounds.');
    }
    const usedByOtherRounds = await this.quizRoundModel.find({
      programmeQuizId: programme._id,
      _id: { $ne: round._id },
    }).select('questionIds reserveQuestionIds').lean();
    const excludedIds = usedByOtherRounds.flatMap((item) => [
      ...(item.questionIds ?? []),
      ...(item.reserveQuestionIds ?? []),
    ]).map((id) => String(id));
    const categories = (round.questionCategories?.length
      ? round.questionCategories
      : programme.questionCategories ?? []) as QuestionCategory[];
    const allowedTypes = this.questionTypesForFormat(round.questionFormat);
    let eligible: QuizQuestionItem[];
    if (sourceQuiz) {
      eligible = (sourceQuiz.questions ?? []).filter((question) =>
        !excludedIds.includes(String(question.questionId))
        && (!categories.length || categories.includes(question.category as QuestionCategory))
        && (!(programme.curriculumUnits?.length) || programme.curriculumUnits.includes(question.curriculumUnitTitle ?? ''))
        && (!(programme.curriculumChapters?.length) || programme.curriculumChapters.includes((question as QuizQuestionItem & { curriculumChapterTitle?: string }).curriculumChapterTitle ?? ''))
        && (!(programme.curriculumLessons?.length) || programme.curriculumLessons.includes(question.curriculumLessonTitle ?? ''))
        && (!(round.questionTopics?.length) || round.questionTopics.includes(question.topic ?? '') || round.questionTopics.includes(question.curriculumTopicTitle ?? ''))
        && (!question.compatibleRoundFormats?.length || question.compatibleRoundFormats.includes(round.format)),
      );
    } else {
      const autoPick: AutoPickQuestionsDto = {
        count: requiredCount,
        subject: programme.subject,
        classLevel: programme.className,
        difficulty: programme.difficulty as AutoPickQuestionsDto['difficulty'],
        categories: categories.length ? categories : undefined,
        curriculumUnits: programme.curriculumUnits ?? [],
        curriculumLessons: programme.curriculumLessons ?? [],
        curriculumChapters: programme.curriculumChapters ?? [],
        topics: round.questionTopics?.length ? round.questionTopics : programme.topics ?? [],
        types: allowedTypes,
        excludeQuestionIds: excludedIds,
      };
      const teacherScope = role === UserRole.TEACHER
        ? await this.academicManagement.findTeacherQuestionScope(userId)
        : undefined;
      const source = programme.questionSource ?? 'academic_bank';
      const gkAllowedTypes = allowedTypes.filter(
        (type): type is GkQuestionType => (GK_QUESTION_TYPES as readonly string[]).includes(type),
      );
      eligible = source === 'independent_gk'
        ? await this.buildIndependentGkQuizQuestions(undefined, {
            count: requiredCount,
            difficulty: programme.difficulty === 'mixed' ? 'mixed' : programme.difficulty as 'easy' | 'medium' | 'hard',
            types: gkAllowedTypes,
            excludeQuestionIds: excludedIds,
          }, requiredCount, allowedTypes, round.format)
        : source === 'shared_academic'
          ? await this.buildSharedAcademicQuizQuestions(
              undefined, autoPick, requiredCount, allowedTypes, categories, teacherScope, autoPick.topics ?? [],
            )
          : await this.buildQuizQuestions(
              schoolId, userId, undefined, autoPick, programme.purpose === 'gk_growth',
              categories, allowedTypes, teacherScope, autoPick.topics ?? [],
            );
      if (source === 'independent_gk' && excludedIds.length) {
        eligible = eligible.filter((question) => !excludedIds.includes(String(question.questionId)));
      }
    }
    if (eligible.length < requiredCount) {
      throw new BadRequestException(`Only ${eligible.length} eligible questions are available for this round; ${requiredCount} are required (${mainCount} main + ${reserveCount} reserves). Add questions or adjust the round filters.`);
    }
    const shuffled = [...eligible];
    for (let index = shuffled.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(Math.random() * (index + 1));
      [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
    }
    round.questionCount = mainCount;
    round.questionIds = shuffled.slice(0, mainCount).map((question) => new Types.ObjectId(String(question.questionId)));
    round.reserveQuestionIds = shuffled.slice(mainCount, requiredCount)
      .map((question) => new Types.ObjectId(String(question.questionId)));
    round.reserveQuestions = shuffled.slice(mainCount, requiredCount).map((question) => ({ ...question }));
    if (!sourceQuiz) {
      const merged = new Map((programme.questions ?? []).map((question) => [String(question.questionId), question]));
      shuffled.slice(0, requiredCount).forEach((question) => merged.set(String(question.questionId), question));
      programme.questions = [...merged.values()] as QuizQuestionItem[];
      await programme.save();
    }
    await round.save();
    return {
      roundId: String(round._id),
      mainQuestionCount: round.questionIds.length,
      reserveQuestionCount: round.reserveQuestionIds.length,
      questionIds: round.questionIds,
      reserveQuestionIds: round.reserveQuestionIds,
    };
  }

  async removeRound(
    programmeQuizId: string,
    roundId: string,
    userId: string,
    role: UserRole,
  ) {
    const programme = await this.findDoc(programmeQuizId);
    this.assertCanManageQuiz(programme, userId, role);
    const round = await this.quizRoundModel.findOne({
      _id: this.objectId(roundId, 'quiz round'),
      programmeQuizId: programme._id,
    });
    if (!round) throw new NotFoundException('Quiz round not found');
    if (['live', 'completed'].includes(round.status)) {
      throw new BadRequestException('A live or completed round cannot be removed');
    }
    if (!['draft', 'scheduled', 'cancelled'].includes(round.status)) {
      throw new BadRequestException('Only draft or scheduled rounds can be removed before they go live');
    }
    await this.quizRoundModel.deleteOne({ _id: round._id, programmeQuizId: programme._id });
    const remaining = await this.quizRoundModel.find({ programmeQuizId: programme._id }).sort({ order: 1 });
    for (let index = 0; index < remaining.length; index += 1) {
      if (remaining[index].order !== index + 1) {
        remaining[index].order = index + 1;
        await remaining[index].save();
      }
    }
    return { success: true, removedRoundId: roundId };
  }

  async updateRound(
    programmeQuizId: string,
    roundId: string,
    dto: UpdateQuizRoundDto,
    userId: string,
    role: UserRole,
  ) {
    const programme = await this.findDoc(programmeQuizId);
    this.assertCanManageQuiz(programme, userId, role);
    const round = await this.quizRoundModel.findOne({
      _id: this.objectId(roundId, 'quiz round'),
      programmeQuizId: programme._id,
    });
    if (!round) throw new NotFoundException('Quiz round not found');
    if (round.status === 'completed' || round.status === 'cancelled') {
      throw new BadRequestException('Completed or cancelled rounds cannot be changed');
    }
    const { scheduledAt, questionQuizId, ...configuration } = dto;
    const hasConfigurationChange = Object.keys(configuration).some((key) => key !== 'status');
    if (round.status === 'live' && hasConfigurationChange) {
      throw new BadRequestException('A live round configuration is locked; complete or cancel the round before changing its rules');
    }

    // Round status is a one-way lifecycle. Prevent accidental reopening or
    // skipping directly from a draft to a completed round.
    const allowedTransitions: Record<string, string[]> = {
      draft: ['scheduled', 'cancelled'],
      scheduled: ['live', 'cancelled'],
      live: ['completed', 'cancelled'],
    };
    if (dto.status && dto.status !== round.status
      && !allowedTransitions[round.status]?.includes(dto.status)) {
      throw new BadRequestException(`A round cannot move from ${round.status} to ${dto.status}`);
    }

    const nextCategoryMode = dto.questionCategoryMode ?? round.questionCategoryMode;
    const nextCategories = dto.questionCategories ?? round.questionCategories ?? [];
    if (nextCategoryMode === 'category_based' && !nextCategories.length) {
      throw new BadRequestException('Choose at least one category for a category-based round');
    }
    const nextAllowPass = dto.allowPass ?? round.allowPass;
    const nextAllowSteal = dto.allowSteal ?? round.allowSteal;
    if (!nextAllowPass && nextAllowSteal) {
      throw new BadRequestException('Stealing cannot be enabled when passing is disabled');
    }
    const nextNegativeMarking = dto.negativeMarkingEnabled ?? round.negativeMarkingEnabled;
    const nextWrongPenalty = dto.wrongPenalty ?? round.wrongPenalty;
    if (!nextNegativeMarking && nextWrongPenalty > 0) {
      throw new BadRequestException('Set the wrong-answer penalty to zero or enable negative marking');
    }
    const linkedQuestionQuiz = questionQuizId === null
      ? null
      : questionQuizId
        ? await this.quizModel.findById(this.objectId(questionQuizId, 'round quiz'))
        : round.questionQuizId
          ? await this.quizModel.findById(round.questionQuizId)
          : null;
    if (questionQuizId && !linkedQuestionQuiz) throw new NotFoundException('Round quiz not found');
    if (linkedQuestionQuiz && programme.eventId && linkedQuestionQuiz.eventId
      && String(programme.eventId) !== String(linkedQuestionQuiz.eventId)) {
      throw new BadRequestException('The round quiz belongs to a different competition event');
    }
    if (dto.questionIds?.length) {
      const sourceQuestions = linkedQuestionQuiz?.questions ?? programme.questions ?? [];
      const requestedIds = [...new Set(dto.questionIds)];
      if (requestedIds.some((questionId) => !sourceQuestions.some(
        (question) => String(question.questionId) === questionId,
      ))) {
        throw new BadRequestException('Every selected round question must belong to the chosen question set');
      }
      configuration.questionIds = requestedIds;
    }
    if (questionQuizId === null) round.questionQuizId = undefined;
    else if (linkedQuestionQuiz && questionQuizId) round.questionQuizId = linkedQuestionQuiz._id;
    if (questionQuizId !== undefined && !dto.questionIds) configuration.questionIds = [];
    if (scheduledAt) {
      const parsedSchedule = new Date(scheduledAt);
      if (Number.isNaN(parsedSchedule.getTime())) {
        throw new BadRequestException('Enter a valid round schedule date and time');
      }
      round.scheduledAt = parsedSchedule;
    }
    Object.assign(round, configuration);
    return round.save();
  }

  async create(dto: CreateQuizDto, userId: string, role: UserRole, schoolId: string) {
    const isAcademicStaff = (ACADEMIC_STAFF_ROLES as readonly UserRole[]).includes(role);
    if (dto.adminException && !isAcademicStaff) {
      throw new ForbiddenException('Only administrators or academic coordinators can grant a subject/class exception');
    }

    // Subject-period quizzes (including GK Growth) are exclusively for teachers
    // and must match one of their own published timetable assignments. The same
    // assignment scope is also enforced when selecting questions, not just when
    // opening the quiz.
    const teacherQuestionScope = role === UserRole.TEACHER
      ? await this.academicManagement.findTeacherQuestionScope(userId)
      : undefined;
    if (dto.programmeType === 'subject_classroom') {
      if (role !== UserRole.TEACHER) {
        throw new ForbiddenException('Only teachers can create subject-period or GK Growth quizzes');
      }
      if (dto.adminException) {
        throw new ForbiddenException('Subject-period quizzes must use the teacher’s assigned timetable period');
      }
      // Allow creating an empty draft shell first. The timetable scope is selected later
      // in the dedicated Settings page; validate it as soon as the creator supplies one.
      if (dto.timetableSlot || dto.classId || dto.subjectId) {
        await this.assertTeacherTimetableAccess(userId, role, dto.timetableSlot, dto.classId, dto.subjectId);
      }
    } else if (role === UserRole.TEACHER) {
      throw new ForbiddenException('Teachers can create quizzes only from their assigned subject periods');
    }

    let resolvedClassName = dto.className;
    let resolvedSection = dto.section;
    let resolvedClassId = dto.classId || dto.timetableSlot?.classId;
    if (resolvedClassId && (!resolvedClassName || !resolvedSection)) {
      const schoolClass = await this.classModel.findById(resolvedClassId).lean();
      if (schoolClass) {
        resolvedClassName = schoolClass.className;
        resolvedSection = schoolClass.section;
      }
    }

    const linkedEvent = dto.eventId ? await this.eventModel.findById(dto.eventId).lean() : null;
    if (dto.eventId && !linkedEvent) throw new NotFoundException('Linked quiz event not found');
    if (linkedEvent?.competitionPath === 'with_selection' && !linkedEvent.qualificationConfirmed) {
      throw new BadRequestException('Confirm the written-selection qualification roster before creating the final competition quiz');
    }
    if (
      linkedEvent && (linkedEvent.scope === 'period' || linkedEvent.scope === 'subject')
      && (role === UserRole.ECA_COORDINATOR || role === UserRole.QUIZ_CLUB_COACH || role === UserRole.QUIZ_COORDINATOR || role === UserRole.QUIZ_ORGANIZER)
    ) {
      throw new ForbiddenException('ECA and quiz coordinators/organizers cannot create quizzes for period/subject-teacher events');
    }
    const linkedRound = linkedEvent?.rounds?.[dto.roundIndex ?? 0];
    const inheritedCategoryMode = linkedRound?.questionCategoryMode ?? dto.questionCategoryMode
      ?? (linkedEvent?.scope === 'category' ? 'category_based' : 'mixed');
    const inheritedCategories = (linkedRound?.questionCategories?.length
      ? linkedRound.questionCategories
      : linkedEvent?.competitionCategories?.length
        ? linkedEvent.competitionCategories
        : dto.questionCategories ?? []) as QuestionCategory[];
    if (inheritedCategoryMode === 'category_based' && inheritedCategories.length === 0) {
      throw new BadRequestException('Choose one or more question categories for this category-based round');
    }
    const categoryFilter = inheritedCategories;
    const inheritedTopics = linkedRound?.questionTopics ?? [];
    const questionTypeFilter = this.questionTypesForFormat(linkedRound?.questionFormat ?? dto.questionFormat ?? 'mixed');
    const questionLimit = linkedRound?.questionCount ?? dto.roundQuestionLimit ?? 100;
    if (dto.questions?.length && dto.questions.length > questionLimit) {
      throw new BadRequestException(`This round allows at most ${questionLimit} questions`);
    }
    const autoPickConfig = dto.autoPick
      ? {
          ...dto.autoPick,
          ...(linkedRound?.questionCount ? { count: linkedRound.questionCount } : {}),
          ...(categoryFilter.length ? { categories: categoryFilter, category: undefined } : {}),
          ...(inheritedTopics.length ? { topics: inheritedTopics } : {}),
          ...(questionTypeFilter.length ? { types: questionTypeFilter } : {}),
          // GK Growth may draw from any approved academic subject; filters remain user-selected.

        }
      : undefined;
    const questionSource = dto.questionSource ?? 'academic_bank';
    if (questionSource === 'independent_gk' && dto.autoPick) {
      throw new BadRequestException('Use the Independent GK auto-pick settings when selecting from the Independent GK Bank');
    }
    if (questionSource !== 'independent_gk' && dto.autoPickGk) {
      throw new BadRequestException('Independent GK auto-pick settings can only be used with the Independent GK Bank');
    }
    if (questionSource === 'independent_gk' && dto.autoPickGk && dto.autoPickGk.count > questionLimit) {
      throw new BadRequestException(`This round allows at most ${questionLimit} questions`);
    }
    let questions = questionSource === 'independent_gk'
      ? await this.buildIndependentGkQuizQuestions(
          dto.questions,
          dto.autoPickGk,
          questionLimit,
          questionTypeFilter,
          linkedRound?.format,
        )
      : questionSource === 'shared_academic'
        ? await this.buildSharedAcademicQuizQuestions(
            dto.questions,
            autoPickConfig,
            questionLimit,
            questionTypeFilter,
            categoryFilter,
            teacherQuestionScope,
            inheritedTopics,
          )
        : await this.buildQuizQuestions(
            schoolId,
            userId,
            dto.questions,
            autoPickConfig,
            dto.purpose === 'gk_growth',
            categoryFilter,
            questionTypeFilter,
            teacherQuestionScope,
            inheritedTopics,
          );

    // The quiz-level regular-answer value is the default for every selected question.
    // Explicit per-question marks entered in the quiz setup remain overrides.
    const defaultCorrectPoints = linkedRound?.correctPoints ?? dto.correctPoints ?? 10;
    const explicitQuestionMarks = new Map(
      (dto.questions ?? [])
        .filter((item) => item.marks !== undefined)
        .map((item) => [String(item.questionId), item.marks as number]),
    );
    questions = questions.map((question) => ({
      ...question,
      marks: explicitQuestionMarks.get(String(question.questionId)) ?? defaultCorrectPoints,
      usesDefaultMarks: !explicitQuestionMarks.has(String(question.questionId)),
    }));
    const totalMarks = questions.reduce((sum, q) => sum + q.marks, 0);
    const organizerIds = Array.from(new Set([...(dto.organizerIds ?? []), userId])).map(
      (id) => new Types.ObjectId(id),
    );

    const eventSelectedStudentIds = (linkedEvent?.participants ?? [])
      .filter((participant) => participant.status === 'selected' && participant.studentId)
      .map((participant) => String(participant.studentId));
    if (linkedEvent && dto.studentIds?.some((studentId) => !eventSelectedStudentIds.includes(studentId))) {
      throw new ForbiddenException('Quiz participants must come from the linked event’s selected roster');
    }
    const requestedStudentIds = linkedEvent
      ? eventSelectedStudentIds
      : dto.studentIds?.length
        ? [...new Set(dto.studentIds)]
        : [];
    const selectedStudents = requestedStudentIds.length
      ? await this.studentModel.find({
          _id: { $in: requestedStudentIds.map((id) => new Types.ObjectId(id)) },
          status: StudentStatus.ACTIVE,
        }).lean()
      : [];
    if (linkedEvent?.participationMode === 'individual' && selectedStudents.length === 0) {
      throw new BadRequestException('Select at least one student for the individual event before creating its quiz');
    }
    if (linkedEvent?.participationMode === 'individual' && linkedEvent.capacity > 0
      && selectedStudents.length > linkedEvent.capacity) {
      throw new BadRequestException(`The linked individual event allows at most ${linkedEvent.capacity} students`);
    }
    if (requestedStudentIds.length) {
      if (selectedStudents.length !== new Set(requestedStudentIds).size) {
        throw new BadRequestException('One or more selected students are invalid or inactive');
      }
      if (resolvedClassId && selectedStudents.some((student) => String(student.currentClassId || '') !== resolvedClassId)) {
        throw new BadRequestException('Selected students must belong to the quiz class and section');
      }
      const eligibleEventClassIds = (linkedEvent?.classIds ?? []).map((classId) => String(classId));
      if (eligibleEventClassIds.length && selectedStudents.some((student) => !eligibleEventClassIds.includes(String(student.currentClassId || '')))) {
        throw new BadRequestException('Selected students must belong to a class section included in the linked event');
      }
    }

    const selectedGroupCandidates = linkedEvent?.participationMode === 'group'
      ? linkedEvent.participants.filter((participant) =>
          participant.status === 'selected' && participant.studentId,
        )
      : [];
    if (linkedEvent?.participationMode === 'group' && selectedGroupCandidates.length === 0) {
      throw new BadRequestException('Select students and assign them to event groups before creating the group quiz');
    }
    if (selectedGroupCandidates.some((participant) => !participant.groupNumber)) {
      throw new BadRequestException('Assign every selected student to an event group before creating its group quiz');
    }
    const eventGroups = linkedEvent?.participationMode === 'group'
      ? Array.from(new Set(
          selectedGroupCandidates.map((participant) => participant.groupNumber as number),
        )).sort((a, b) => a - b).map((groupNumber) => {
          const members = selectedGroupCandidates.filter((participant) => participant.groupNumber === groupNumber);
          const captain = members.find((participant) => participant.isCaptain) ?? members[0];
          return {
            groupNumber,
            name: `Group ${groupNumber}`,
            studentIds: members.map((participant) => new Types.ObjectId(String(participant.studentId))),
            captainStudentId: captain?.studentId ? new Types.ObjectId(String(captain.studentId)) : undefined,
          };
        })
      : [];

    const eventHouses = linkedEvent?.participationMode === 'house'
      ? await Promise.all((linkedEvent.houseIds ?? []).map(async (houseId) => {
          const house = await this.houseModel.findById(houseId).select('_id name').lean();
          if (!house) return null;
          const members = linkedEvent.participants.filter((participant) =>
            participant.status === 'selected'
              && participant.studentId
              && String(participant.houseId || '') === String(house._id),
          );
          const captain = members.find((participant) => participant.isCaptain) ?? members[0];
          return {
            houseId: house._id,
            name: house.name,
            studentIds: members.map((participant) => new Types.ObjectId(String(participant.studentId))),
            captainStudentId: captain?.studentId ? new Types.ObjectId(String(captain.studentId)) : undefined,
          };
        }))
      : [];
    const resolvedEventHouses = eventHouses.filter((house): house is NonNullable<typeof house> => house !== null);
    if (linkedEvent?.participationMode === 'house' && resolvedEventHouses.length === 0) {
      throw new BadRequestException('Configure at least one existing permanent house before creating the house quiz');
    }
    if (linkedEvent?.participationMode === 'house' && resolvedEventHouses.some((house) => house.studentIds.length === 0)) {
      throw new BadRequestException('Select at least one student for every participating house before creating its house quiz');
    }

    const status = dto.scheduledAt ? 'scheduled' : 'draft';
    const canRunSchoolCompetition = role === UserRole.ECA_COORDINATOR || role === UserRole.QUIZ_CLUB_COACH
      || role === UserRole.QUIZ_COORDINATOR || role === UserRole.QUIZ_ORGANIZER;
    const approvalStatus = isAcademicStaff || canRunSchoolCompetition || dto.programmeType === 'subject_classroom'
      ? 'approved'
      : 'pending';

    const quiz = await this.quizModel.create({
      title: dto.title.trim(),
      description: dto.description?.trim(),
      programmeType: dto.programmeType,
      participationMode: linkedEvent?.participationMode ?? dto.participationMode ?? (dto.programmeType === 'class_house' ? 'house' : 'individual'),
      noOfRounds: dto.noOfRounds ?? 1,
      participantCount: dto.participantCount ?? 0,
      groupCount: dto.groupCount ?? 0,
      membersPerGroup: dto.membersPerGroup ?? 0,
      extraQuestionsPerRound: dto.extraQuestionsPerRound ?? 2,
      plannedQuestionsPerRound: ((linkedEvent?.participationMode ?? dto.participationMode ?? (dto.programmeType === 'class_house' ? 'house' : 'individual')) === 'individual' ? dto.participantCount ?? 0 : dto.groupCount ?? 0) + (dto.extraQuestionsPerRound ?? 2),
      category: dto.category?.trim(),
      topics: dto.topics ?? [],
      curriculumUnits: dto.curriculumUnits ?? [],
      curriculumLessons: dto.curriculumLessons ?? [],
      curriculumChapters: dto.curriculumChapters ?? [],
      curriculumDetails: dto.curriculumDetails ?? [],
      difficulty: dto.difficulty ?? 'mixed',
      regularQuestionSeconds: dto.regularQuestionSeconds ?? dto.perQuestionSeconds ?? 30,
      passQuestionSeconds: dto.passQuestionSeconds ?? 20,
      audienceAnswerSeconds: dto.audienceAnswerSeconds ?? 20,
      selectionDate: dto.selectionDate ? new Date(dto.selectionDate) : undefined,
      finalCompetitionDate: dto.finalCompetitionDate ? new Date(dto.finalCompetitionDate) : undefined,
      rotationType: linkedEvent?.rotationType ?? dto.rotationType ?? 'unidirectional',
      roundFormat: linkedRound?.format ?? dto.roundFormat ?? 'standard_qa',
      questionFormat: linkedRound?.questionFormat ?? dto.questionFormat ?? 'mixed',
      answerMode: linkedRound?.answerMode ?? dto.answerMode ?? 'direct',
      correctPoints: linkedRound?.correctPoints ?? dto.correctPoints ?? 10,
      passPoints: linkedRound?.passPoints ?? dto.passPoints ?? 5,
      allowPass: linkedRound?.allowPass ?? dto.allowPass ?? true,
      maxPassesPerQuestion: dto.maxPassesPerQuestion ?? 0,
      roundQuestionLimit: linkedRound?.questionCount ?? dto.roundQuestionLimit ?? (questions.length || 10),
      roundTimeLimitSeconds: linkedRound?.timeLimitSeconds ?? dto.roundTimeLimitSeconds ?? dto.regularQuestionSeconds ?? dto.perQuestionSeconds ?? 30,
      questionCategoryMode: inheritedCategoryMode,
      questionCategories: inheritedCategories,
      subject: dto.subject?.trim() || dto.timetableSlot?.subjectName,
      subjectId: dto.subjectId
        ? new Types.ObjectId(dto.subjectId)
        : dto.timetableSlot?.subjectId
          ? new Types.ObjectId(dto.timetableSlot.subjectId)
          : undefined,
      academicYearId: dto.academicYearId
        ? new Types.ObjectId(dto.academicYearId)
        : dto.timetableSlot?.academicYearId
          ? new Types.ObjectId(dto.timetableSlot.academicYearId)
          : undefined,
      classId: resolvedClassId ? new Types.ObjectId(resolvedClassId) : undefined,
      className: resolvedClassName || dto.timetableSlot?.className,
      section: resolvedSection || dto.timetableSlot?.section,
      timetableSlot: dto.timetableSlot,
      adminException: Boolean(dto.adminException),
      eventId: dto.eventId ? new Types.ObjectId(dto.eventId) : undefined,
      roundIndex: dto.roundIndex,
      roundName: dto.roundName?.trim() || linkedRound?.name,
      houseIds: (linkedEvent
        ? (linkedEvent.houseIds ?? []).map((id) => String(id))
        : dto.houseIds ?? []).map((id) => new Types.ObjectId(id)),
      groupIds: (linkedEvent
        ? (linkedEvent.groupIds ?? []).map((id) => String(id))
        : dto.groupIds ?? []).map((id) => new Types.ObjectId(id)),
      eventGroups,
      eventHouses: resolvedEventHouses,
      candidateStudentIds: selectedStudents.map((student) => student._id),
      organizerIds,
      durationMinutes: dto.durationMinutes ?? 20,
      perQuestionSeconds: linkedRound?.timeLimitSeconds ?? dto.regularQuestionSeconds ?? dto.perQuestionSeconds ?? 30,
      totalMarks,
      passingMarks: dto.passingMarks ?? 0,
      negativeMarkingEnabled: Boolean(dto.negativeMarkingEnabled),
      shuffleQuestions: Boolean(dto.shuffleQuestions),
      shuffleOptions: Boolean(dto.shuffleOptions),
      showLeaderboardLive: dto.showLeaderboardLive ?? true,
      liveDeliveryMode: dto.liveDeliveryMode ?? 'self_paced',
      questions,
      status,
      approvalStatus,
      scheduledAt: dto.scheduledAt ? new Date(dto.scheduledAt) : undefined,
      createdBy: new Types.ObjectId(userId),
      approvedBy: approvalStatus === 'approved' ? new Types.ObjectId(userId) : undefined,
      approvedAt: approvalStatus === 'approved' ? new Date() : undefined,
      purpose: dto.purpose ?? 'subject',
      questionSource,
    });

    if (dto.eventId && linkedEvent) {
      const eventDocument = await this.eventModel.findById(dto.eventId);
      const targetRound = eventDocument?.rounds?.[dto.roundIndex ?? 0];
      if (targetRound) {
        targetRound.quizId = quiz._id;
        await eventDocument.save();
      }
    }
    return quiz;
  }

  async findAll(query: QueryQuizzesDto, userId: string, role: UserRole) {
    const filter: Record<string, unknown> = {};
    if (query.programmeType) filter.programmeType = query.programmeType;
    if (query.status) filter.status = query.status;
    if (query.classId) filter.classId = new Types.ObjectId(query.classId);
    if (query.eventId) filter.eventId = new Types.ObjectId(query.eventId);
    if (query.subject) filter.subject = query.subject;
    if (role === UserRole.STUDENT || role === UserRole.PARENT) filter.isArchived = { $ne: true };
    else filter.isArchived = query.archived === true ? true : { $ne: true };
    if (query.search?.trim()) {
      const escaped = query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { title: { $regex: escaped, $options: 'i' } },
        { subject: { $regex: escaped, $options: 'i' } },
      ];
    }

    if (role === UserRole.STUDENT) {
      const student = await this.studentModel.findOne({ userId: new Types.ObjectId(userId) }).lean();
      if (!student) return { data: [], pagination: { total: 0, page: 1, limit: 20, totalPages: 1, hasNextPage: false, hasPreviousPage: false } };
      const groups = await this.groupModel
        .find({ 'applicants.studentId': student._id, 'applicants.status': 'selected' })
        .select('_id')
        .lean();
      const groupIds = groups.map((g) => g._id);
      const selectionEvents = await this.eventModel
        .find({
          participants: {
            $elemMatch: {
              studentId: student._id,
              status: { $in: ['selected', 'recommended', 'qualified'] },
            },
          },
        })
        .select('_id')
        .lean();
      const visibilityOr: Record<string, unknown>[] = [
        { programmeType: 'subject_classroom', classId: student.currentClassId },
        { programmeType: 'class_house', classId: student.currentClassId },
        { candidateStudentIds: student._id },
      ];
      if (selectionEvents.length) {
        visibilityOr.push({ eventId: { $in: selectionEvents.map((event) => event._id) } });
      }
      if (student.houseId) visibilityOr.push({ houseIds: student.houseId });
      if (groupIds.length) visibilityOr.push({ groupIds: { $in: groupIds } });

      filter.status = query.status ?? { $in: ['scheduled', 'live', 'paused', 'completed'] };
      filter.$and = [
        { $or: visibilityOr },
        { $or: [{ selectionDate: { $exists: false } }, { 'selectionAssessment.mode': 'online' }] },
      ];
    } else if (role === UserRole.PARENT) {
      const links = await this.parentStudentModel
        .find({ parentUserId: new Types.ObjectId(userId), isActive: true, canViewResults: true })
        .select('studentId')
        .lean();
      const studentIds = links.map((l) => l.studentId);
      const attempts = await this.attemptModel.find({ studentId: { $in: studentIds } }).select('quizId').lean();
      const attemptedQuizIds = attempts.map((a) => a.quizId);
      const children = await this.studentModel.find({ _id: { $in: studentIds } }).select('currentClassId houseId').lean();
      const classIds = children.map((c) => c.currentClassId).filter(Boolean);
      filter.$and = [
        {
          $or: [
            { _id: { $in: attemptedQuizIds } },
            { classId: { $in: classIds }, status: { $in: ['scheduled', 'live', 'completed'] } },
          ],
        },
      ];
    }

    const page = Math.max(parseInt(String(query.page ?? 1), 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(String(query.limit ?? 20), 10) || 20, 1), 100);
    const skip = (page - 1) * limit;

    const [quizzes, total] = await Promise.all([
      this.quizModel
        .find(filter)
        .select(role === UserRole.STUDENT || role === UserRole.PARENT ? '-questions -selectionAssessment' : '')
        .populate('classId', 'className section academicYear')
        .populate('eventId', 'name type status')
        .populate('houseIds', 'name color')
        .populate('groupIds', 'name color')
        .populate('organizerIds', 'displayName username role')
        .populate('createdBy', 'displayName username')
        .sort({ scheduledAt: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      this.quizModel.countDocuments(filter),
    ]);

    const quizIds = quizzes.map((q) => q._id);
    const attemptCounts = quizIds.length
      ? await this.attemptModel.aggregate([
          { $match: { quizId: { $in: quizIds } } },
          { $group: { _id: '$quizId', count: { $sum: 1 } } },
        ])
      : [];
    const countMap = new Map(attemptCounts.map((c: { _id: Types.ObjectId; count: number }) => [String(c._id), c.count]));

    const data = quizzes.map((q) => ({
      ...q,
      attemptCount: countMap.get(String(q._id)) ?? 0,
    }));

    return {
      data,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
        hasNextPage: skip + data.length < total,
        hasPreviousPage: page > 1,
      },
    };
  }

  async findOne(id: string, role: UserRole) {
    const quiz = await this.quizModel
      .findById(this.objectId(id, 'quiz'))
      .populate('classId', 'className section academicYear')
      .populate('eventId', 'name type status')
      .populate('houseIds', 'name color')
      .populate('groupIds', 'name color maxMembers applicants')
      .populate('organizerIds', 'displayName username role')
      .populate('createdBy', 'displayName username')
      .lean();
    if (!quiz) throw new NotFoundException('Quiz not found');

    if (role === UserRole.STUDENT || role === UserRole.PARENT) {
      const safeQuiz = this.redactQuizAnswers(quiz) as unknown as Record<string, unknown>;
      delete safeQuiz.questions;
      delete safeQuiz.selectionAssessment;
      delete safeQuiz.accessPinHash;
      return safeQuiz;
    }
    return quiz;
  }

  async update(id: string, dto: UpdateQuizDto, userId: string, role: UserRole, schoolId: string) {
    const quiz = await this.findDoc(id);
    this.assertCanManageQuiz(quiz, userId, role);
    if (quiz.isArchived) throw new BadRequestException('Restore this archived quiz before editing it');

    if (dto.adminException !== undefined && !(ACADEMIC_STAFF_ROLES as readonly UserRole[]).includes(role)) {
      throw new ForbiddenException('Only administrators or academic coordinators can change exception status');
    }
    if (quiz.status === 'live' && dto.questions) {
      throw new BadRequestException('Cannot replace questions while a quiz is live');
    }
    if (dto.questions) {
      const existingAttempts = await this.attemptModel.countDocuments({ quizId: quiz._id });
      if (existingAttempts > 0) {
        throw new BadRequestException(
          'Questions cannot be changed after participants have started or registered attempts; preserve the quiz history and scoring.',
        );
      }
    }

    const { questions: questionConfigs, houseIds, groupIds, candidateStudentIds, organizerIds, eventId, classId, scheduledAt, ...rest } = dto;
    const scoringChanged = dto.correctPoints !== undefined || dto.passPoints !== undefined
      || dto.allowPass !== undefined || dto.maxPassesPerQuestion !== undefined;
    if (scoringChanged) {
      const existingAttempts = await this.attemptModel.countDocuments({ quizId: quiz._id });
      if (existingAttempts > 0) {
        throw new BadRequestException(
          'Scoring rules cannot be changed after participants have started; preserve the recorded scoring history.',
        );
      }
    }
    // Reapply the same timetable and question-bank scope used at quiz creation.
    // Updating a quiz must never let a teacher add questions outside their assignments.
    const teacherQuestionScope = role === UserRole.TEACHER
      ? await this.academicManagement.findTeacherQuestionScope(userId)
      : undefined;
    if (quiz.programmeType === 'subject_classroom' && (questionConfigs || candidateStudentIds)) {
      if (role !== UserRole.TEACHER || !quiz.timetableSlot || !quiz.classId) {
        throw new ForbiddenException('Only the assigned teacher can manage questions for this subject-period quiz');
      }
      await this.assertTeacherTimetableAccess(
        userId,
        role,
        quiz.timetableSlot,
        String(quiz.classId),
        String(quiz.timetableSlot.subjectId),
      );
    }
    if (quiz.eventId && (houseIds !== undefined || groupIds !== undefined || candidateStudentIds !== undefined)) {
      throw new ForbiddenException('Manage participants and team membership through the linked quiz event');
    }
    if (dto.noOfRounds !== undefined) {
      const existingRounds = await this.quizRoundModel.countDocuments({ programmeQuizId: quiz._id });
      if (dto.noOfRounds < existingRounds) {
        throw new BadRequestException(`Round count cannot be lower than the ${existingRounds} round(s) already configured`);
      }
    }
    Object.assign(quiz, rest);
    if (dto.selectionDate !== undefined) quiz.selectionDate = dto.selectionDate ? new Date(dto.selectionDate) : undefined;
    if (dto.finalCompetitionDate !== undefined) quiz.finalCompetitionDate = dto.finalCompetitionDate ? new Date(dto.finalCompetitionDate) : undefined;

    if (dto.correctPoints !== undefined) {
      quiz.questions = quiz.questions.map((question) => ({
        ...question,
        ...(question.usesDefaultMarks !== false ? { marks: dto.correctPoints! } : {}),
      }));
      quiz.totalMarks = quiz.questions.reduce((sum, question) => sum + question.marks, 0);
    }

    if (scheduledAt !== undefined) quiz.scheduledAt = scheduledAt ? new Date(scheduledAt) : undefined;
    if (eventId !== undefined) quiz.eventId = eventId ? new Types.ObjectId(eventId) : undefined;
    if (classId !== undefined) quiz.classId = classId ? new Types.ObjectId(classId) : undefined;
    if (houseIds !== undefined) quiz.houseIds = houseIds.map((h) => new Types.ObjectId(h));
    if (groupIds !== undefined) quiz.groupIds = groupIds.map((g) => new Types.ObjectId(g));
    if (candidateStudentIds !== undefined) {
      const uniqueIds = [...new Set(candidateStudentIds)];
      const candidates = uniqueIds.length
        ? await this.studentModel.find({
            _id: { $in: uniqueIds.map((studentId) => new Types.ObjectId(studentId)) },
            status: StudentStatus.ACTIVE,
          }).select('_id currentClassId').lean()
        : [];
      if (candidates.length !== uniqueIds.length) {
        throw new BadRequestException('One or more selected students are invalid or inactive');
      }
      if (role === UserRole.TEACHER) {
        if (quiz.programmeType !== 'subject_classroom' || !quiz.timetableSlot || !quiz.classId) {
          throw new ForbiddenException('Teacher participant selection requires a quiz linked to one of your assigned timetable periods');
        }
        await this.assertTeacherTimetableAccess(
          userId,
          role,
          quiz.timetableSlot,
          String(quiz.classId),
          String(quiz.timetableSlot.subjectId),
        );
        if (candidates.some((student) => String(student.currentClassId || '') !== String(quiz.classId))) {
          throw new ForbiddenException('You can shortlist only students from the class section assigned to this quiz period');
        }
      } else {
        const targetClassId = classId !== undefined ? classId : quiz.classId?.toString();
        if (targetClassId && candidates.some((student) => String(student.currentClassId || '') !== targetClassId)) {
          throw new BadRequestException('Selected students must belong to the quiz class and section');
        }
      }
      quiz.candidateStudentIds = candidates.map((student) => student._id);
    }
    if (organizerIds !== undefined) quiz.organizerIds = organizerIds.map((o) => new Types.ObjectId(o));

    if (questionConfigs) {
      if (questionConfigs.length > quiz.roundQuestionLimit) {
        throw new BadRequestException(`This round allows at most ${quiz.roundQuestionLimit} questions`);
      }
      const linkedEvent = quiz.eventId ? await this.eventModel.findById(quiz.eventId).lean() : null;
      const linkedRound = linkedEvent?.rounds?.[quiz.roundIndex ?? 0];
      quiz.questions = quiz.questionSource === 'independent_gk'
        ? await this.buildIndependentGkQuizQuestions(
            questionConfigs,
            undefined,
            quiz.roundQuestionLimit,
            this.questionTypesForFormat(quiz.questionFormat),
            linkedRound?.format,
          )
        : quiz.questionSource === 'shared_academic'
          ? await this.buildSharedAcademicQuizQuestions(
              questionConfigs,
              undefined,
              quiz.roundQuestionLimit,
              this.questionTypesForFormat(quiz.questionFormat),
              (quiz.questionCategories ?? []) as QuestionCategory[],
              teacherQuestionScope,
              linkedRound?.questionTopics ?? [],
            )
          : await this.buildQuizQuestions(
              schoolId,
              userId,
              questionConfigs,
              undefined,
              quiz.purpose === 'gk_growth',
              (quiz.questionCategories ?? []) as QuestionCategory[],
              this.questionTypesForFormat(quiz.questionFormat),
              teacherQuestionScope,
              linkedRound?.questionTopics ?? [],
            );
      const explicitMarks = new Map(
        questionConfigs.filter((item) => item.marks !== undefined)
          .map((item) => [String(item.questionId), item.marks as number]),
      );
      quiz.questions = quiz.questions.map((question) => {
        const explicitMark = explicitMarks.get(String(question.questionId));
        return explicitMark !== undefined
          ? { ...question, marks: explicitMark, usesDefaultMarks: false }
          : { ...question, marks: quiz.correctPoints ?? 10, usesDefaultMarks: true };
      });
      quiz.totalMarks = quiz.questions.reduce((sum, q) => sum + q.marks, 0);
    }

    return quiz.save();
  }

  async approve(id: string, dto: ApproveQuizDto, userId: string) {
    const quiz = await this.findDoc(id);
    if (quiz.isArchived) throw new BadRequestException('Restore this archived quiz before changing its approval status');
    quiz.approvalStatus = dto.approvalStatus;
    if (dto.approvalStatus === 'approved') {
      quiz.approvedBy = new Types.ObjectId(userId);
      quiz.approvedAt = new Date();
    }
    return quiz.save();
  }

  async setArchived(id: string, archived: boolean, userId: string, role: UserRole) {
    const quiz = await this.findDoc(id);
    this.assertCanManageQuiz(quiz, userId, role);
    if (quiz.status === 'live' || quiz.status === 'paused') {
      throw new BadRequestException('A live or paused quiz cannot be archived or restored. Complete or cancel it first.');
    }
    quiz.isArchived = archived;
    return quiz.save();
  }

  async remove(id: string, userId: string, role: UserRole) {
    const quiz = await this.findDoc(id);
    this.assertCanManageQuiz(quiz, userId, role);
    if (quiz.status === 'live') {
      throw new BadRequestException('Complete or cancel a live quiz before deleting');
    }
    const existingAttempts = await this.attemptModel.countDocuments({ quizId: quiz._id });
    if (existingAttempts > 0) {
      throw new BadRequestException(
        'This quiz has participant attempts and cannot be deleted because its scoring history must be preserved. Cancel or archive it instead.',
      );
    }
    // Draft rounds belong to this quiz and must not remain orphaned after deletion.
    await this.quizRoundModel.deleteMany({ programmeQuizId: quiz._id });
    return quiz.deleteOne();
  }

  // ---------------------------------------------------------------------------
  // Live Quiz Engine
  // ---------------------------------------------------------------------------

  async start(id: string, userId: string, role: UserRole) {
    const quiz = await this.findDoc(id);
    this.assertCanManageQuiz(quiz, userId, role);
    const scheduledStart = quiz.scheduledAt ?? quiz.selectionDate;
    if (scheduledStart) {
      const opensAt = new Date(scheduledStart).getTime();
      const closesAt = opensAt + Math.max(1, quiz.durationMinutes ?? 20) * 60_000;
      if (Date.now() < opensAt) throw new BadRequestException('This selection cannot start before its scheduled date and time');
      if (Date.now() > closesAt) throw new BadRequestException('The scheduled selection window has ended');
    }
    if (quiz.isArchived) throw new BadRequestException('Restore this archived quiz before starting it');
    const configuredRounds = await this.quizRoundModel
      .find({ programmeQuizId: quiz._id, status: { $nin: ['cancelled', 'completed'] } })
      .sort({ order: 1 });
    if (!quiz.questions.length && !configuredRounds[0]?.questionQuizId) {
      throw new BadRequestException('Add at least one question to the programme or its first round before starting');
    }
    if (quiz.approvalStatus === 'rejected') {
      throw new BadRequestException('Rejected quizzes cannot be started');
    }
    if (quiz.status === 'completed' || quiz.status === 'cancelled') {
      throw new BadRequestException('Completed or cancelled quizzes cannot be restarted');
    }
    let registeredCount = await this.attemptModel.countDocuments({ quizId: quiz._id });
    if (quiz.participationMode === 'individual' && quiz.candidateStudentIds?.length) {
      const existingAttempts = await this.attemptModel.find({
        quizId: quiz._id,
        studentId: { $in: quiz.candidateStudentIds },
      }).select('studentId').lean();
      const existingStudentIds = new Set(existingAttempts.map((attempt) => String(attempt.studentId)));
      const candidates = await this.studentModel.find({
        _id: { $in: quiz.candidateStudentIds },
        status: StudentStatus.ACTIVE,
      }).lean();
      const pendingCandidates = candidates.filter((student) => !existingStudentIds.has(String(student._id)));
      if (pendingCandidates.length) {
        await this.attemptModel.insertMany(pendingCandidates.map((student) => ({
          quizId: quiz._id,
          participantType: 'student',
          studentId: student._id,
          userId: student.userId,
          houseId: student.houseId,
          participantName: [student.firstName, student.middleName, student.lastName].filter(Boolean).join(' '),
          status: 'registered',
          maxScore: quiz.totalMarks,
        })));
      }
      registeredCount = await this.attemptModel.countDocuments({ quizId: quiz._id });
    }
    const configuredTeams = quiz.participationMode === 'house' ? quiz.houseIds.length
      : quiz.participationMode === 'group' ? (quiz.eventGroups?.length || quiz.groupIds.length) : 0;
    if (registeredCount === 0 && configuredTeams === 0) {
      throw new BadRequestException('Add at least one student, house, or group before starting the quiz');
    }
    if (configuredRounds.length) {
      quiz.totalMarks = await this.calculateProgrammeMaxMarks(quiz, configuredRounds);
      quiz.totalQuestionCount = await this.calculateProgrammeQuestionCount(quiz, configuredRounds);
      await this.activateRoundQuestionSet(quiz, configuredRounds[0]);
    } else {
      quiz.totalQuestionCount = quiz.questions.length;
    }
    const now = new Date();
    await this.attemptModel.updateMany(
      { quizId: quiz._id, status: 'registered' },
      { $set: { status: 'in_progress', startedAt: now, maxScore: quiz.totalMarks } },
    );
    quiz.status = 'live';
    if (!quiz.startedAt) quiz.startedAt = now;

    const firstQ = quiz.questions[0];
    const limitSec = firstQ?.timeLimitSeconds ?? quiz.perQuestionSeconds ?? 30;
    quiz.liveState = {
      currentQuestionIndex: 0,
      questionStartedAt: now,
      questionEndsAt: new Date(now.getTime() + limitSec * 1000),
      revealedAnswer: false,
      activeParticipantIndex: 0,
      rotationDirection: 1,
      activeRoundId: configuredRounds[0]?._id,
      activeRoundIndex: configuredRounds[0]?.order ?? 0,
      buzzedAttemptId: undefined,
      buzzedAt: undefined,
      passCycleAttemptIds: [],
      audiencePending: false,
      audienceAnswer: undefined,
      audienceIsCorrect: undefined,
      audiencePointsAwarded: 0,
      audienceAnsweredAt: undefined,
    };

    // Pre-register houses or groups if team/house/group mode
    if (quiz.participationMode === 'house' && quiz.eventHouses?.length) {
      const captainIds = quiz.eventHouses.map((house) => house.captainStudentId).filter(Boolean);
      const captains = captainIds.length
        ? await this.studentModel.find({ _id: { $in: captainIds } }).select('_id userId').lean()
        : [];
      const captainUsers = new Map(captains.map((student) => [String(student._id), student.userId]));
      for (const house of quiz.eventHouses) {
        const exists = await this.attemptModel.findOne({ quizId: quiz._id, houseId: house.houseId }).lean();
        if (!exists) {
          await this.attemptModel.create({
            quizId: quiz._id,
            participantType: 'house',
            houseId: house.houseId,
            userId: house.captainStudentId ? captainUsers.get(String(house.captainStudentId)) : undefined,
            participantName: house.name,
            status: 'in_progress',
            maxScore: quiz.totalMarks,
            startedAt: now,
          });
        }
      }
    } else if (quiz.participationMode === 'house' && quiz.houseIds.length) {
      const houses = await this.houseModel.find({ _id: { $in: quiz.houseIds } }).lean();
      for (const house of houses) {
        const exists = await this.attemptModel.findOne({ quizId: quiz._id, houseId: house._id }).lean();
        if (!exists) {
          await this.attemptModel.create({
            quizId: quiz._id,
            participantType: 'house',
            houseId: house._id,
            participantName: house.name,
            status: 'in_progress',
            maxScore: quiz.totalMarks,
            startedAt: now,
          });
        }
      }
    } else if (quiz.participationMode === 'group' && quiz.eventGroups?.length) {
      const captainIds = quiz.eventGroups.map((group) => group.captainStudentId).filter(Boolean);
      const captains = captainIds.length
        ? await this.studentModel.find({ _id: { $in: captainIds } }).select('_id userId').lean()
        : [];
      const captainUsers = new Map(captains.map((student) => [String(student._id), student.userId]));
      for (const group of quiz.eventGroups) {
        const exists = await this.attemptModel.findOne({ quizId: quiz._id, eventGroupNumber: group.groupNumber }).lean();
        if (!exists) {
          await this.attemptModel.create({
            quizId: quiz._id,
            participantType: 'group',
            eventGroupNumber: group.groupNumber,
            userId: group.captainStudentId ? captainUsers.get(String(group.captainStudentId)) : undefined,
            participantName: group.name,
            status: 'in_progress',
            maxScore: quiz.totalMarks,
            startedAt: now,
          });
        }
      }
    } else if (quiz.participationMode === 'group' && quiz.groupIds.length) {
      const groups = await this.groupModel.find({ _id: { $in: quiz.groupIds } }).lean();
      for (const group of groups) {
        const exists = await this.attemptModel.findOne({ quizId: quiz._id, groupId: group._id }).lean();
        if (!exists) {
          await this.attemptModel.create({
            quizId: quiz._id,
            participantType: 'group',
            groupId: group._id,
            participantName: group.name,
            status: 'in_progress',
            maxScore: quiz.totalMarks,
            startedAt: now,
          });
        }
      }
    }

    return quiz.save();
  }

  async nextQuestion(id: string, userId: string, role: UserRole) {
    const quiz = await this.findDoc(id);
    this.assertCanManageQuiz(quiz, userId, role);
    if (quiz.status !== 'live') throw new BadRequestException('Quiz is not currently live');

    let roundRotationType = quiz.rotationType;
    let nextIndex = (quiz.liveState?.currentQuestionIndex ?? 0) + 1;
    if (nextIndex >= quiz.questions.length && quiz.liveState?.activeRoundId) {
      const currentRound = await this.quizRoundModel.findById(quiz.liveState.activeRoundId);
      if (currentRound?.reserveQuestions?.length) {
        // Promote one reserve at a time only when the main round questions are exhausted.
        const [reserveQuestion, ...remainingReserves] = currentRound.reserveQuestions;
        quiz.questions.push({
          ...(reserveQuestion as unknown as QuizQuestionItem),
          order: quiz.questions.length + 1,
          marks: currentRound.correctPoints ?? 10,
          negativeMarks: currentRound.negativeMarkingEnabled ? currentRound.wrongPenalty ?? 0 : 0,
          timeLimitSeconds: currentRound.timeLimitSeconds,
        });
        currentRound.reserveQuestions = remainingReserves;
        currentRound.reserveQuestionIds = remainingReserves.map((question) =>
          new Types.ObjectId(String(question.questionId)),
        );
        await currentRound.save();
      } else {
        if (currentRound) {
          roundRotationType = currentRound.rotationType ?? quiz.rotationType;
          await this.quizRoundModel.updateOne({ _id: currentRound._id }, { $set: { status: 'completed' } });
        }
        const nextRound = await this.quizRoundModel.findOne({
        programmeQuizId: quiz._id,
        order: { $gt: quiz.liveState.activeRoundIndex ?? 0 },
        status: { $nin: ['cancelled', 'completed'] },
      }).sort({ order: 1 });
      if (!nextRound) {
        throw new BadRequestException('All configured rounds are complete. Complete the competition to finalize scores.');
      }
        await this.activateRoundQuestionSet(quiz, nextRound);
        roundRotationType = nextRound.rotationType ?? quiz.rotationType;
        quiz.liveState.currentQuestionIndex = 0;
        quiz.liveState.activeRoundId = nextRound._id;
        quiz.liveState.activeRoundIndex = nextRound.order;
        nextIndex = 0;
      }
    } else if (nextIndex >= quiz.questions.length) {
      throw new BadRequestException('Already at the last question. Complete the quiz to finalize scores.');
    }

    const now = new Date();
    const q = quiz.questions[nextIndex];
    const limitSec = q?.timeLimitSeconds ?? quiz.perQuestionSeconds ?? 30;
    const rotationParticipants = await this.attemptModel
      .find({ quizId: quiz._id })
      .sort({ createdAt: 1, _id: 1 })
      .select('_id')
      .lean();
    const participantCount = rotationParticipants.length;
    let activeParticipantIndex = quiz.liveState?.activeParticipantIndex ?? 0;
    let rotationDirection = quiz.liveState?.rotationDirection ?? 1;
    if (participantCount > 1) {
      if (roundRotationType === 'bidirectional') {
        activeParticipantIndex += rotationDirection;
        if (activeParticipantIndex >= participantCount) {
          rotationDirection = -1;
          activeParticipantIndex = participantCount - 2;
        } else if (activeParticipantIndex < 0) {
          rotationDirection = 1;
          activeParticipantIndex = 1;
        }
      } else {
        activeParticipantIndex = (activeParticipantIndex + 1) % participantCount;
        rotationDirection = 1;
      }
    } else {
      activeParticipantIndex = 0;
      rotationDirection = 1;
    }
    quiz.liveState = {
      currentQuestionIndex: nextIndex,
      questionStartedAt: now,
      questionEndsAt: new Date(now.getTime() + limitSec * 1000),
      revealedAnswer: false,
      activeParticipantIndex,
      rotationDirection,
      activeRoundId: quiz.liveState?.activeRoundId,
      activeRoundIndex: quiz.liveState?.activeRoundIndex ?? 0,
      buzzedAttemptId: undefined,
      buzzedAt: undefined,
      passCycleAttemptIds: [],
      audiencePending: false,
      audienceAnswer: undefined,
      audienceIsCorrect: undefined,
      audiencePointsAwarded: 0,
      audienceAnsweredAt: undefined,
    };
    return quiz.save();
  }

  async revealAnswer(id: string, userId: string, role: UserRole) {
    const quiz = await this.findDoc(id);
    this.assertCanManageQuiz(quiz, userId, role);
    if (quiz.status !== 'live') throw new BadRequestException('Quiz is not currently live');
    quiz.liveState.revealedAnswer = true;
    return quiz.save();
  }

  async pause(id: string, userId: string, role: UserRole) {
    const quiz = await this.findDoc(id);
    this.assertCanManageQuiz(quiz, userId, role);
    if (quiz.status === 'live') {
      quiz.status = 'paused';
    } else if (quiz.status === 'paused') {
      quiz.status = 'live';
    } else {
      throw new BadRequestException('Only a live or paused quiz can be toggled');
    }
    return quiz.save();
  }

  async complete(id: string, userId: string, role: UserRole) {
    const quiz = await this.findDoc(id);
    this.assertCanManageQuiz(quiz, userId, role);

    quiz.status = 'completed';
    quiz.endedAt = new Date();
    quiz.liveState.revealedAnswer = true;
    if (quiz.liveState?.activeRoundId) {
      await this.quizRoundModel.updateOne(
        { _id: quiz.liveState.activeRoundId },
        { $set: { status: 'completed' } },
      );
    }
    await quiz.save();

    // Mark in-progress attempts as submitted & recompute ranks
    const attempts = await this.attemptModel.find({ quizId: quiz._id });
    for (const attempt of attempts) {
      if (attempt.status === 'in_progress' || attempt.status === 'registered') {
        attempt.status = 'submitted';
        attempt.submittedAt = attempt.submittedAt ?? new Date();
      }
      attempt.unansweredCount = Math.max(0, (quiz.totalQuestionCount || quiz.questions.length) - attempt.answers.length);
      await attempt.save();
    }
    await this.recomputeRanks(quiz._id);

    // Sync scores to linked QuizEvent if applicable
    if (quiz.eventId) {
      await this.syncScoresToEvent(quiz);
    }

    return this.findOne(id, role);
  }

  async getLiveState(id: string, userId: string, role: UserRole) {
    const quiz = await this.quizModel
      .findById(this.objectId(id, 'quiz'))
      .populate('houseIds', 'name color')
      .populate('groupIds', 'name color')
      .lean();
    if (!quiz) throw new NotFoundException('Quiz not found');

    const isStaff = role !== UserRole.STUDENT && role !== UserRole.PARENT;
    if (isStaff) this.assertCanManageQuiz(quiz as Quiz, userId, role);
    const nowMs = Date.now();
    const endsMs = quiz.liveState?.questionEndsAt ? new Date(quiz.liveState.questionEndsAt).getTime() : 0;
    const remainingSeconds = endsMs > nowMs ? Math.ceil((endsMs - nowMs) / 1000) : 0;

    const attempts = await this.attemptModel
      .find({ quizId: quiz._id })
      .sort({ totalScore: -1, submittedAt: 1 })
      .lean();

    const activeRound = quiz.liveState?.activeRoundId
      ? await this.quizRoundModel.findById(quiz.liveState.activeRoundId).lean()
      : null;
    const hasNextRound = activeRound
      ? Boolean(await this.quizRoundModel.findOne({
          programmeQuizId: quiz._id,
          order: { $gt: activeRound.order },
          status: { $nin: ['cancelled', 'completed'] },
        }).select('_id').lean())
      : false;

    const myAttempt =
      role === UserRole.STUDENT
        ? attempts.find((a) => String(a.userId || '') === userId) ?? null
        : null;
    if (role === UserRole.STUDENT && quiz.selectionDate) {
      if (quiz.selectionAssessment?.mode !== 'online' || quiz.status !== 'live'
        || (myAttempt && (!quiz.accessPinIssuedAt || quiz.accessPinRevokedAt))) {
        throw new ForbiddenException('This online selection is not currently available to students');
      }
      const opensAt = quiz.scheduledAt ?? quiz.selectionDate;
      const closesAt = new Date(new Date(opensAt).getTime() + Math.max(1, quiz.durationMinutes ?? 20) * 60_000);
      if (Date.now() < new Date(opensAt).getTime() || Date.now() > closesAt.getTime()) {
        throw new ForbiddenException('The scheduled selection access window is not open');
      }
    }
    const activeIndex = quiz.liveState?.currentQuestionIndex ?? 0;
    const assignedIds = role === UserRole.STUDENT && myAttempt?.selectionSet !== undefined
      ? quiz.selectionAssessment?.variantQuestionIds?.[myAttempt.selectionSet]?.map(String)
      : undefined;
    const questionSequence = role === UserRole.STUDENT && quiz.selectionDate && !myAttempt
      ? []
      : assignedIds?.length
        ? assignedIds.flatMap((questionId) => {
            const question = quiz.questions.find((item) => String(item.questionId) === questionId);
            return question ? [question] : [];
          })
        : quiz.questions;
    const rawQuestion = questionSequence[activeIndex];
    const shouldReveal = isStaff || quiz.status === 'completed' || quiz.liveState?.revealedAnswer;
    const currentQuestion = rawQuestion
      ? {
          ...rawQuestion,
          correctAnswer: shouldReveal ? rawQuestion.correctAnswer : undefined,
          correctAnswerNepali: shouldReveal ? rawQuestion.correctAnswerNepali : undefined,
          explanation: shouldReveal ? rawQuestion.explanation : undefined,
          options: rawQuestion.options?.map((opt) => ({
            text: opt.text,
            textNepali: opt.textNepali,
            ...(shouldReveal ? { isCorrect: opt.isCorrect } : {}),
          })),
        }
      : null;

    const currentQuestionPassCount = attempts.reduce((total, attempt) => total + (attempt.answers ?? []).filter(
      (answer) => String(answer.questionId) === String(rawQuestion?.questionId) && answer.passed,
    ).length, 0);

    const rotationParticipants = [...attempts].sort((a, b) => {
      const aTime = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const bTime = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return aTime - bTime || String(a._id).localeCompare(String(b._id));
    });
    const activeParticipant = rotationParticipants[quiz.liveState?.activeParticipantIndex ?? 0] ?? null;

    // Attach the event-selected roster to each team attempt so the live console
    // can show the captain and members, rather than only a team label.
    const eventTeamRosters = quiz.participationMode === 'group'
      ? (quiz.eventGroups ?? []).map((group) => ({
          key: String(group.groupNumber),
          studentIds: group.studentIds ?? [],
          captainStudentId: group.captainStudentId,
        }))
      : quiz.participationMode === 'house'
        ? (quiz.eventHouses ?? []).map((house) => ({
            key: String(house.houseId),
            studentIds: house.studentIds ?? [],
            captainStudentId: house.captainStudentId,
          }))
        : [];
    const rosterStudentIds = [...new Set(eventTeamRosters.flatMap((team) => [
      ...team.studentIds.map((studentId) => String(studentId)),
      ...(team.captainStudentId ? [String(team.captainStudentId)] : []),
    ]))];
    const rosterStudents = rosterStudentIds.length
      ? await this.studentModel.find({ _id: { $in: rosterStudentIds.map((studentId) => new Types.ObjectId(studentId)) } })
          .select('_id firstName middleName lastName admissionNumber profileImage')
          .lean()
      : [];
    const rosterStudentById = new Map(rosterStudents.map((student) => [String(student._id), student]));
    const getTeamRoster = (attempt: (typeof attempts)[number]) => {
      const teamKey = quiz.participationMode === 'group'
        ? String(attempt.eventGroupNumber ?? '')
        : quiz.participationMode === 'house'
          ? String(attempt.houseId ?? '')
          : '';
      const team = eventTeamRosters.find((item) => item.key === teamKey);
      const memberIds = team?.studentIds ?? (attempt.studentId ? [attempt.studentId] : []);
      const members = memberIds.flatMap((studentId) => {
        const student = rosterStudentById.get(String(studentId));
        if (!student) return [];
        return [{
          _id: String(student._id),
          name: [student.firstName, student.middleName, student.lastName].filter(Boolean).join(' '),
          admissionNumber: student.admissionNumber,
          profileImage: student.profileImage,
          isCaptain: Boolean(team?.captainStudentId && String(team.captainStudentId) === String(student._id)),
        }];
      });
      return {
        members,
        captain: members.find((member) => member.isCaptain) ?? null,
      };
    };

    return {
      quizId: quiz._id,
      title: quiz.title,
      requiresSelectionPin: Boolean(quiz.selectionDate),
      selectionPinAvailable: Boolean(quiz.accessPinIssuedAt && !quiz.accessPinRevokedAt),
      activeRoundName: activeRound?.name ?? quiz.roundName ?? null,
      activeRoundOrder: activeRound?.order ?? (quiz.roundIndex ?? 0) + 1,
      activeRoundQualificationMarks: activeRound?.qualificationMarks ?? 0,
      hasNextRound,
      reserveQuestionsRemaining: activeRound?.reserveQuestions?.length ?? 0,
      hasReserveQuestions: Boolean(activeRound?.reserveQuestions?.length),
      programmeType: quiz.programmeType,
      participationMode: quiz.participationMode,
      rotationType: activeRound?.rotationType ?? quiz.rotationType,
      roundFormat: quiz.roundFormat,
      questionFormat: quiz.questionFormat,
      answerMode: quiz.answerMode,
      questionCategoryMode: quiz.questionCategoryMode,
      questionCategories: quiz.questionCategories,
      roundQuestionLimit: quiz.roundQuestionLimit,
      roundTimeLimitSeconds: quiz.roundTimeLimitSeconds,
      activeParticipantIndex: quiz.liveState?.activeParticipantIndex ?? 0,
      activeParticipant: isStaff || !quiz.selectionDate ? (activeParticipant ? {
        attemptId: activeParticipant._id,
        participantName: activeParticipant.participantName,
        participantType: activeParticipant.participantType,
        ...getTeamRoster(activeParticipant),
      } : null) : null,
      liveDeliveryMode: quiz.liveDeliveryMode,
      status: quiz.status,
      totalQuestions: quiz.questions.length,
      totalMarks: quiz.totalMarks,
      passPoints: activeRound?.passPoints ?? quiz.passPoints ?? 5,
      allowPass: activeRound?.allowPass ?? quiz.allowPass !== false,
      maxPassesPerQuestion: activeRound?.maxPassesPerQuestion ?? quiz.maxPassesPerQuestion ?? 0,
      audiencePoints: activeRound?.audiencePoints ?? 0,
      audienceAnswerSeconds: activeRound?.audienceAnswerSeconds ?? 20,
      allowAudienceFallback: activeRound?.allowAudienceFallback ?? false,
      currentQuestionPassCount,
      audiencePending: Boolean(quiz.liveState?.audiencePending),
      audienceAnswer: isStaff ? quiz.liveState?.audienceAnswer : undefined,
      audienceIsCorrect: isStaff ? quiz.liveState?.audienceIsCorrect : undefined,
      audiencePointsAwarded: quiz.liveState?.audiencePointsAwarded ?? 0,
      audienceAnsweredAt: isStaff ? quiz.liveState?.audienceAnsweredAt : undefined,
      passCycleCount: quiz.liveState?.passCycleAttemptIds?.length ?? 0,
      passCycleTotal: rotationParticipants.length,
      buzzedAttemptId: quiz.liveState?.buzzedAttemptId ? String(quiz.liveState.buzzedAttemptId) : null,
      buzzedAt: quiz.liveState?.buzzedAt ?? null,
      durationMinutes: quiz.durationMinutes,
      perQuestionSeconds: quiz.perQuestionSeconds,
      negativeMarkingEnabled: quiz.negativeMarkingEnabled,
      currentQuestionIndex: activeIndex,
      revealedAnswer: Boolean(quiz.liveState?.revealedAnswer),
      remainingSeconds,
      currentQuestion,
      questions: isStaff
        ? quiz.questions
        : questionSequence.map((q, index) => ({
            questionId: q.questionId,
            order: index + 1,
            marks: q.marks,
            negativeMarks: q.negativeMarks,
            timeLimitSeconds: q.timeLimitSeconds,
            text: q.text,
            textNepali: q.textNepali,
            type: q.type,
            mediaUrl: q.mediaUrl,
            mediaType: q.mediaType,
            options: q.options?.map((o) => ({ text: o.text, textNepali: o.textNepali })),
          })),
      participantCount: attempts.length,
      myAttempt,
      standings: isStaff || (!quiz.selectionDate && (quiz.showLeaderboardLive || quiz.status === 'completed'))
        ? attempts.map((a, idx) => ({
            _id: a._id,
            participantName: a.participantName,
            participantType: a.participantType,
            houseId: a.houseId,
            groupId: a.groupId,
            studentId: a.studentId,
            totalScore: a.totalScore,
            maxScore: a.maxScore,
            correctCount: a.correctCount,
            wrongCount: a.wrongCount,
            passedCount: (a.answers ?? []).filter((answer) => answer.passed).length,
            answeredCount: a.answers.length,
            percentage: a.percentage,
            status: a.status,
            rank: a.rank ?? idx + 1,
            ...getTeamRoster(a),
          }))
        : [],
    };
  }

  async join(id: string, dto: JoinQuizDto, userId: string, role: UserRole) {
    const quiz = await this.findDoc(id);
    if (quiz.isArchived) throw new BadRequestException('This quiz is archived and is not open for joining');
    if (quiz.status !== 'live' && quiz.status !== 'scheduled' && !(quiz.status === 'draft' && role !== UserRole.STUDENT)) {
      throw new BadRequestException('This quiz is not open for joining');
    }

    if (role === UserRole.STUDENT) {
      const student = await this.studentModel
        .findOne({ userId: new Types.ObjectId(userId), status: StudentStatus.ACTIVE })
        .lean();
      if (!student) throw new BadRequestException('Active student profile not found');

      if (quiz.selectionDate) {
        if (quiz.selectionAssessment?.mode !== 'online') {
          throw new ForbiddenException('This selection is not configured for online student attempts');
        }
        if (!quiz.accessPinHash || quiz.accessPinRevokedAt) {
          throw new ForbiddenException('The organizer has not opened PIN access for this selection yet');
        }
        const submittedPin = (dto.pin ?? '').trim();
        if (!/^\d{6}$/.test(submittedPin)) {
          throw new ForbiddenException('Enter the six-digit PIN provided by your quiz organizer');
        }
        if (!await bcrypt.compare(submittedPin, quiz.accessPinHash)) {
          throw new ForbiddenException('The selection PIN is incorrect');
        }
        const opensAt = quiz.scheduledAt ?? quiz.selectionDate;
        const opensMs = new Date(opensAt).getTime();
        const closesMs = opensMs + Math.max(1, quiz.durationMinutes ?? 20) * 60_000;
        const now = Date.now();
        if (now < opensMs) throw new ForbiddenException('This selection is not open yet. Please return at the scheduled time');
        if (now > closesMs) throw new ForbiddenException('The scheduled selection window has ended');
        if (quiz.status !== 'live') throw new ForbiddenException('The organizer has not started the live selection yet');
      }

      if (quiz.programmeType === 'subject_classroom' && quiz.classId) {
        if (String(student.currentClassId || '') !== String(quiz.classId)) {
          throw new ForbiddenException('This classroom quiz is restricted to students of the assigned class section');
        }
      }
      if (quiz.candidateStudentIds?.length
        && !quiz.candidateStudentIds.some((studentId) => String(studentId) === String(student._id))) {
        throw new ForbiddenException('You are not on the selected participant list for this quiz');
      }

      if (quiz.participationMode === 'house' && quiz.eventHouses?.length) {
        const eventHouse = quiz.eventHouses.find((house) =>
          house.studentIds.some((studentId) => String(studentId) === String(student._id)),
        );
        if (!eventHouse) {
          throw new ForbiddenException('You are not a selected member of a house competing in this quiz');
        }
        if (eventHouse.captainStudentId && String(eventHouse.captainStudentId) !== String(student._id)) {
          throw new ForbiddenException('Only your house captain can join and submit answers for the house quiz');
        }
        const houseAttempt = await this.attemptModel.findOne({ quizId: quiz._id, houseId: eventHouse.houseId });
        if (houseAttempt) return houseAttempt;
        return this.attemptModel.create({
          quizId: quiz._id,
          participantType: 'house',
          houseId: eventHouse.houseId,
          userId: new Types.ObjectId(userId),
          participantName: eventHouse.name,
          status: quiz.status === 'draft' ? 'registered' : 'in_progress',
          maxScore: quiz.totalMarks,
          startedAt: new Date(),
        });
      }

      if (quiz.participationMode === 'group' && quiz.eventGroups?.length) {
        const eventGroup = quiz.eventGroups.find((group) =>
          group.studentIds.some((studentId) => String(studentId) === String(student._id)),
        );
        if (!eventGroup) {
          throw new ForbiddenException('You are not a selected member of a group competing in this quiz');
        }
        if (eventGroup.captainStudentId && String(eventGroup.captainStudentId) !== String(student._id)) {
          throw new ForbiddenException('Only your group captain can join and submit answers for the group quiz');
        }
        const groupAttempt = await this.attemptModel.findOne({
          quizId: quiz._id,
          eventGroupNumber: eventGroup.groupNumber,
        });
        if (groupAttempt) return groupAttempt;
        return this.attemptModel.create({
          quizId: quiz._id,
          participantType: 'group',
          eventGroupNumber: eventGroup.groupNumber,
          userId: new Types.ObjectId(userId),
          participantName: eventGroup.name,
          status: quiz.status === 'draft' ? 'registered' : 'in_progress',
          maxScore: quiz.totalMarks,
          startedAt: new Date(),
        });
      }

      const existing = await this.attemptModel.findOne({ quizId: quiz._id, studentId: student._id });
      if (existing) return existing;

      const participantName = [student.firstName, student.middleName, student.lastName].filter(Boolean).join(' ');
      const assignedSet = quiz.selectionAssessment?.studentSetAssignments?.find(
        (item) => String(item.studentId) === String(student._id),
      )?.setIndex;
      const selectionSet = quiz.selectionAssessment?.mode === 'online' && quiz.selectionAssessment.variantQuestionIds?.length === 4
        ? assignedSet ?? Number.parseInt(String(student._id).slice(-1), 16) % 4
        : undefined;
      return this.attemptModel.create({
        quizId: quiz._id,
        participantType: 'student',
        studentId: student._id,
        userId: new Types.ObjectId(userId),
        houseId: student.houseId,
        participantName,
        selectionSet,
        status: 'in_progress',
        maxScore: quiz.selectionAssessment?.mode === 'online' ? quiz.selectionAssessment.totalMarks : quiz.totalMarks,
        startedAt: new Date(),
      });
    }

    // Staff/organizer registering a participant/house/group/student manually
    this.assertCanManageQuiz(quiz, userId, role);

    const pType = dto.participantType ?? 'team';
    if (dto.studentId) {
      const student = await this.studentModel.findById(dto.studentId).lean();
      if (!student) throw new NotFoundException('Student not found');
      const existing = await this.attemptModel.findOne({ quizId: quiz._id, studentId: student._id });
      if (existing) return existing;
      const name = dto.participantName?.trim() || [student.firstName, student.middleName, student.lastName].filter(Boolean).join(' ');
      return this.attemptModel.create({
        quizId: quiz._id,
        participantType: 'student',
        studentId: student._id,
        userId: student.userId,
        houseId: student.houseId,
        participantName: name,
        status: quiz.status === 'draft' ? 'registered' : 'in_progress',
        maxScore: quiz.totalMarks,
        startedAt: new Date(),
      });
    }

    if (dto.houseId) {
      const house = await this.houseModel.findById(dto.houseId).lean();
      if (!house) throw new NotFoundException('House not found');
      const existing = await this.attemptModel.findOne({ quizId: quiz._id, houseId: house._id });
      if (existing) return existing;
      return this.attemptModel.create({
        quizId: quiz._id,
        participantType: 'house',
        houseId: house._id,
        participantName: dto.participantName?.trim() || house.name,
        status: 'in_progress',
        maxScore: quiz.totalMarks,
        startedAt: new Date(),
      });
    }

    if (dto.groupId) {
      const group = await this.groupModel.findById(dto.groupId).lean();
      if (!group) throw new NotFoundException('Competition group not found');
      const existing = await this.attemptModel.findOne({ quizId: quiz._id, groupId: group._id });
      if (existing) return existing;
      return this.attemptModel.create({
        quizId: quiz._id,
        participantType: 'group',
        groupId: group._id,
        participantName: dto.participantName?.trim() || group.name,
        status: 'in_progress',
        maxScore: quiz.totalMarks,
        startedAt: new Date(),
      });
    }

    if (!dto.participantName?.trim()) {
      throw new BadRequestException('Provide a participant name, student, house, or group');
    }

    return this.attemptModel.create({
      quizId: quiz._id,
      participantType: pType,
      participantName: dto.participantName.trim(),
      status: 'in_progress',
      maxScore: quiz.totalMarks,
      startedAt: new Date(),
    });
  }

  async buzz(id: string, attemptId: string, userId: string, role: UserRole) {
    const quiz = await this.findDoc(id);
    if (quiz.status !== 'live') throw new BadRequestException('The buzzer is available only while the quiz is live');
    if (!['buzzer', 'early_buzzer', 'knockout_buzzer', 'continuous_buzzer', 'fastest_finger'].includes(quiz.roundFormat)
      && !['buzzer', 'early_buzzer'].includes(quiz.answerMode)) {
      throw new BadRequestException('This round is not configured for buzzer answers');
    }
    if (quiz.liveState?.buzzedAttemptId) {
      throw new BadRequestException('The buzzer is locked; the host must adjudicate the current response first');
    }
    const attempt = await this.attemptModel.findOne({
      _id: this.objectId(attemptId, 'attempt'),
      quizId: quiz._id,
      status: 'in_progress',
    });
    if (!attempt) throw new NotFoundException('Active participant attempt not found');
    if (role !== UserRole.STUDENT || String(attempt.userId ?? '') !== userId) {
      throw new ForbiddenException('Only the registered participant or team captain can press this buzzer');
    }
    const activeQuestion = quiz.questions[quiz.liveState?.currentQuestionIndex ?? 0];
    if (!activeQuestion) throw new BadRequestException('There is no active question to buzz for');
    if (attempt.answers.some((answer) => String(answer.questionId) === String(activeQuestion.questionId))) {
      throw new BadRequestException('This participant has already answered this question');
    }
    const participants = await this.attemptModel
      .find({ quizId: quiz._id })
      .sort({ createdAt: 1, _id: 1 })
      .select('_id')
      .lean();
    const winnerIndex = participants.findIndex((participant) => String(participant._id) === String(attempt._id));
    if (winnerIndex < 0) throw new BadRequestException('Buzzer participant is not in the active team rotation');
    const buzzedAt = new Date();
    const claim = await this.quizModel.updateOne(
      {
        _id: quiz._id,
        status: 'live',
        $or: [
          { 'liveState.buzzedAttemptId': { $exists: false } },
          { 'liveState.buzzedAttemptId': null },
        ],
      },
      { $set: { 'liveState.buzzedAttemptId': attempt._id, 'liveState.buzzedAt': buzzedAt, 'liveState.activeParticipantIndex': winnerIndex } },
    );
    if (claim.modifiedCount !== 1) {
      throw new BadRequestException('Another participant won the buzzer; the host must adjudicate that response');
    }
    return {
      accepted: true,
      attemptId: attempt._id,
      participantName: attempt.participantName,
      buzzedAt,
    };
  }

  async submitAnswer(id: string, dto: SubmitAnswerDto, userId: string, role: UserRole) {
    const quiz = await this.findDoc(id);
    if (quiz.status !== 'live') {
      throw new BadRequestException('Answers can only be submitted while the quiz is live');
    }

    const question = quiz.questions.find((q) => String(q.questionId) === dto.questionId);
    if (!question) throw new NotFoundException('Question is not part of this quiz');

    let attempt;
    if (dto.attemptId) {
      attempt = await this.attemptModel.findOne({ _id: new Types.ObjectId(dto.attemptId), quizId: quiz._id });
    } else if (role === UserRole.STUDENT) {
      attempt = await this.attemptModel.findOne({ quizId: quiz._id, userId: new Types.ObjectId(userId) });
    }
    if (!attempt) {
      throw new NotFoundException('Join the quiz before submitting answers');
    }
    if (role === UserRole.STUDENT && String(attempt.userId || '') !== userId) {
      throw new ForbiddenException('You can only submit answers for your own attempt');
    }
    if (role === UserRole.STUDENT && quiz.selectionDate && quiz.selectionAssessment?.mode === 'online') {
      const assignedQuestionIds = attempt.selectionSet === undefined
        ? []
        : quiz.selectionAssessment.variantQuestionIds?.[attempt.selectionSet]?.map(String) ?? [];
      if (!assignedQuestionIds.includes(String(question.questionId))) {
        throw new ForbiddenException('This question is not part of your assigned selection set');
      }
    }
    if (attempt.status === 'submitted' || attempt.status === 'graded') {
      throw new BadRequestException('This attempt has already been submitted');
    }
    const buzzerRound = ['buzzer', 'early_buzzer', 'knockout_buzzer', 'continuous_buzzer', 'fastest_finger'].includes(quiz.roundFormat)
      || ['buzzer', 'early_buzzer'].includes(quiz.answerMode);
    if (role === UserRole.STUDENT && buzzerRound
      && String(quiz.liveState?.buzzedAttemptId ?? '') !== String(attempt._id)) {
      throw new ForbiddenException('Press and win the buzzer before submitting your answer');
    }
    if (role !== UserRole.STUDENT && buzzerRound && !dto.passed
      && String(quiz.liveState?.buzzedAttemptId ?? '') !== String(attempt._id)) {
      throw new BadRequestException('The host must adjudicate the first participant who won the buzzer');
    }
    if (role !== UserRole.STUDENT) {
      this.assertCanManageQuiz(quiz, userId, role);
    }
    const existingAnswerIndex = attempt.answers.findIndex((item) => String(item.questionId) === String(question.questionId));
    if (existingAnswerIndex >= 0) {
      throw new BadRequestException('This participant has already answered or passed this question');
    }

    const isTeamCompetition = ['house', 'group', 'team'].includes(quiz.participationMode);
    const activeRoundConfig = quiz.liveState?.activeRoundId
      ? await this.quizRoundModel.findById(quiz.liveState.activeRoundId).lean()
      : null;
    const roundAllowsPass = activeRoundConfig?.allowPass ?? quiz.allowPass;
    const roundMaxPasses = activeRoundConfig?.maxPassesPerQuestion ?? quiz.maxPassesPerQuestion;
    const roundRotationType = activeRoundConfig?.rotationType ?? quiz.rotationType;
    if (quiz.liveState?.audiencePending) {
      throw new BadRequestException('The question has completed its pass cycle and is waiting for the audience response');
    }
    if (dto.passed && (role === UserRole.STUDENT || !isTeamCompetition || roundAllowsPass === false)) {
      throw new ForbiddenException('Only the quiz host can pass a question in a team or house competition');
    }
    if (dto.passed && ((dto.answer ?? '').trim() || (dto.selectedOptions?.length ?? 0) > 0)) {
      throw new BadRequestException('A passed question cannot include an answer');
    }
    if (dto.passed) {
      const currentQuestion = quiz.questions[quiz.liveState?.currentQuestionIndex ?? 0];
      if (!currentQuestion || String(currentQuestion.questionId) !== String(question.questionId)) {
        throw new BadRequestException('Only the currently displayed question can be passed');
      }
      const rotationParticipants = await this.attemptModel
        .find({ quizId: quiz._id })
        .sort({ createdAt: 1, _id: 1 })
        .select('_id')
        .lean();
      const activeIndex = quiz.liveState?.activeParticipantIndex ?? 0;
      const activeAttemptId = rotationParticipants[activeIndex]?._id;
      if (!activeAttemptId || String(activeAttemptId) !== String(attempt._id)) {
        throw new BadRequestException('Only the currently active team can pass this question');
      }
    }

    const passHistory = isTeamCompetition
      ? await this.attemptModel
          .find({ quizId: quiz._id, answers: { $elemMatch: { questionId: question.questionId, passed: true } } })
          .select('_id answers')
          .lean()
      : [];
    const totalPassesForQuestion = passHistory.reduce((total, item) => total + item.answers.filter(
      (answer) => String(answer.questionId) === String(question.questionId) && answer.passed,
    ).length, 0);
    if (dto.passed && roundMaxPasses > 0 && totalPassesForQuestion >= roundMaxPasses) {
      throw new BadRequestException('The configured pass limit for this question has been reached');
    }
    const passSource = passHistory
      .filter((item) => String(item._id) !== String(attempt._id))
      .flatMap((item) => item.answers
        .filter((answer) => String(answer.questionId) === String(question.questionId) && answer.passed)
        .map((answer) => ({ attemptId: item._id, answeredAt: answer.answeredAt })))
      .sort((a, b) => new Date(b.answeredAt ?? 0).getTime() - new Date(a.answeredAt ?? 0).getTime())[0];
    const wasPassed = Boolean(passSource);
    const evaluated = dto.passed
      ? { isCorrect: undefined, marksAwarded: 0 }
      : this.evaluateAnswer(question, dto.answer ?? '', dto.selectedOptions ?? [], quiz.negativeMarkingEnabled);
    const baseCorrectMarks = wasPassed && !quiz.allowSteal
      ? quiz.passPoints ?? 5
      : question.marks ?? quiz.correctPoints ?? 10;
    const withinTimeLimit = dto.timeTakenSeconds !== undefined
      && dto.timeTakenSeconds <= (question.timeLimitSeconds ?? quiz.perQuestionSeconds ?? 30);
    const marksAwarded = evaluated.isCorrect
      ? baseCorrectMarks + (!wasPassed && withinTimeLimit ? quiz.timeBonusPoints ?? 0 : 0)
      : evaluated.marksAwarded;

    const existingIdx = attempt.answers.findIndex((a) => String(a.questionId) === dto.questionId);
    const record = {
      questionId: question.questionId,
      roundId: quiz.liveState?.activeRoundId,
      questionText: question.text,
      questionType: question.type,
      questionOrder: question.order,
      questionMarks: question.marks,
      answer: dto.answer ?? (dto.selectedOptions?.join(', ') || ''),
      selectedOptions: dto.selectedOptions ?? [],
      isCorrect: evaluated.isCorrect,
      passed: Boolean(dto.passed),
      wasPassed,
      passedFromAttemptId: wasPassed ? passSource?.attemptId : undefined,
      marksAwarded,
      timeTakenSeconds: dto.timeTakenSeconds,
      answeredAt: new Date(),
    };

    if (existingIdx >= 0) {
      attempt.answers[existingIdx] = record;
    } else {
      attempt.answers.push(record);
    }

    this.recalculateAttemptTotals(attempt, quiz);
    await attempt.save();
    if (buzzerRound && String(quiz.liveState?.buzzedAttemptId ?? '') === String(attempt._id)) {
      quiz.liveState.buzzedAttemptId = undefined;
      quiz.liveState.buzzedAt = undefined;
      await quiz.save();
    }

    // Passing hands the same live question to the next team. The next host
    // submission remains explicit, so no participant can answer on another team's behalf.
    if (dto.passed && isTeamCompetition) {
      const participants = await this.attemptModel.find({ quizId: quiz._id }).sort({ createdAt: 1, _id: 1 }).select('_id').lean();
      const currentIndex = participants.findIndex((item) => String(item._id) === String(attempt._id));
      const cycleIds = (quiz.liveState?.passCycleAttemptIds ?? []).map((id) => String(id));
      if (!cycleIds.includes(String(attempt._id))) cycleIds.push(String(attempt._id));
      quiz.liveState.passCycleAttemptIds = cycleIds.map((id) => new Types.ObjectId(id));
      const fullCycleCompleted = participants.length > 0 && participants.every((item) => cycleIds.includes(String(item._id)));
      if (fullCycleCompleted && activeRoundConfig?.allowAudienceFallback) {
        quiz.liveState.audiencePending = true;
        quiz.liveState.questionEndsAt = new Date(Date.now() + (activeRoundConfig.audienceAnswerSeconds ?? 20) * 1000);
      } else if (currentIndex >= 0 && participants.length > 1) {
        let nextIndex = currentIndex + (quiz.liveState?.rotationDirection ?? 1);
        let direction = quiz.liveState?.rotationDirection ?? 1;
        if (roundRotationType === 'bidirectional') {
          if (nextIndex >= participants.length) { direction = -1; nextIndex = participants.length - 2; }
          else if (nextIndex < 0) { direction = 1; nextIndex = 1; }
        } else {
          nextIndex = (currentIndex + 1) % participants.length;
          direction = 1;
        }
        quiz.liveState.activeParticipantIndex = nextIndex;
        quiz.liveState.rotationDirection = direction;
      }
      await quiz.save();
    }
    await this.recomputeRanks(quiz._id);
    if (quiz.eventId) {
      await this.syncScoresToEvent(quiz as Quiz & { _id: Types.ObjectId });
    }
    return this.attemptModel.findById(attempt._id).lean();
  }

  async submitAudienceAnswer(id: string, dto: SubmitAudienceAnswerDto, userId: string, role: UserRole) {
    const quiz = await this.findDoc(id);
    this.assertCanManageQuiz(quiz, userId, role);
    if (quiz.status !== 'live') throw new BadRequestException('Audience answers can only be recorded during a live quiz');
    if (!quiz.liveState?.audiencePending) throw new BadRequestException('The audience fallback is not currently active');
    const activeRound = quiz.liveState.activeRoundId
      ? await this.quizRoundModel.findById(quiz.liveState.activeRoundId).lean()
      : null;
    if (!activeRound?.allowAudienceFallback) throw new BadRequestException('Audience fallback is disabled for this round');
    quiz.liveState.audienceAnswer = dto.answer.trim();
    quiz.liveState.audienceIsCorrect = dto.isCorrect;
    quiz.liveState.audiencePointsAwarded = dto.isCorrect ? activeRound.audiencePoints ?? 0 : 0;
    quiz.liveState.audienceAnsweredAt = new Date();
    quiz.liveState.audiencePending = false;
    quiz.liveState.revealedAnswer = true;
    return quiz.save();
  }

  async finishAttempt(id: string, dto: FinishAttemptDto, userId: string, role: UserRole) {
    const quiz = await this.findDoc(id);
    const attempt = dto.attemptId
      ? await this.attemptModel.findOne({ _id: new Types.ObjectId(dto.attemptId), quizId: quiz._id })
      : await this.attemptModel.findOne({ quizId: quiz._id, userId: new Types.ObjectId(userId) });

    if (!attempt) throw new NotFoundException('Quiz attempt not found');
    if (role === UserRole.STUDENT && String(attempt.userId || '') !== userId) {
      throw new ForbiddenException('You can finish only your own attempt');
    }
    if (role !== UserRole.STUDENT) {
      this.assertCanManageQuiz(quiz, userId, role);
    }
    if (quiz.status !== 'live') {
      throw new BadRequestException('An attempt can be finished only while the quiz is live');
    }
    if (attempt.status !== 'in_progress') {
      throw new BadRequestException('This attempt is not active or has already been submitted');
    }

    attempt.status = 'submitted';
    attempt.submittedAt = new Date();
    this.recalculateAttemptTotals(attempt, quiz);
    await attempt.save();
    await this.recomputeRanks(quiz._id);
    return this.attemptModel.findById(attempt._id).lean();
  }

  async gradeAttempt(id: string, attemptId: string, dto: GradeAttemptDto, userId: string, role: UserRole) {
    const quiz = await this.findDoc(id);
    this.assertCanManageQuiz(quiz, userId, role);

    const attempt = await this.attemptModel.findOne({
      _id: this.objectId(attemptId, 'attempt'),
      quizId: quiz._id,
    });
    if (!attempt) throw new NotFoundException('Attempt not found');

    for (const grade of dto.grades) {
      const answer = attempt.answers.find((a) => String(a.questionId) === grade.questionId);
      if (answer) {
        answer.marksAwarded = grade.marksAwarded;
        if (grade.isCorrect !== undefined) answer.isCorrect = grade.isCorrect;
        if (grade.feedback !== undefined) answer.feedback = grade.feedback;
        answer.gradedBy = new Types.ObjectId(userId);
      } else {
        attempt.answers.push({
          questionId: new Types.ObjectId(grade.questionId),
          answer: '',
          selectedOptions: [],
          isCorrect: grade.isCorrect ?? grade.marksAwarded > 0,
          passed: false,
          wasPassed: false,
          marksAwarded: grade.marksAwarded,
          answeredAt: new Date(),
          gradedBy: new Types.ObjectId(userId),
          feedback: grade.feedback,
        });
      }
    }

    attempt.status = 'graded';
    this.recalculateAttemptTotals(attempt, quiz);
    await attempt.save();
    await this.recomputeRanks(quiz._id);
    return this.attemptModel.findById(attempt._id).lean();
  }

  // ---------------------------------------------------------------------------
  // Results, Leaderboards & Analytics
  // ---------------------------------------------------------------------------


  async generateAccessPin(id: string, userId: string, role: UserRole) {
    const quiz = await this.findDoc(id);
    this.assertCanManageQuiz(quiz, userId, role);
    if (quiz.isArchived || ['completed', 'cancelled'].includes(quiz.status)) {
      throw new BadRequestException('PIN access cannot be enabled for an archived, completed, or cancelled quiz');
    }
    if (quiz.selectionAssessment?.mode !== 'online') {
      throw new BadRequestException('Configure this selection as online before generating a student PIN');
    }
    if (!quiz.selectionDate && !quiz.scheduledAt) {
      throw new BadRequestException('Set the selection date and scheduled start time before generating a PIN');
    }
    const pin = String(randomInt(0, 1_000_000)).padStart(6, '0');
    quiz.accessPinHash = await bcrypt.hash(pin, 10);
    quiz.accessPinIssuedAt = new Date();
    quiz.accessPinRevokedAt = undefined;
    await quiz.save();
    return { quizId: String(quiz._id), pin, issuedAt: quiz.accessPinIssuedAt };
  }

  async revokeAccessPin(id: string, userId: string, role: UserRole) {
    const quiz = await this.findDoc(id);
    this.assertCanManageQuiz(quiz, userId, role);
    quiz.accessPinHash = undefined;
    quiz.accessPinRevokedAt = new Date();
    await quiz.save();
    return { success: true, revokedAt: quiz.accessPinRevokedAt };
  }

  async getSelectionQuestionPool(id: string, userId: string, role: UserRole, schoolId: string) {
    const quiz = await this.findDoc(id);
    this.assertCanManageQuiz(quiz, userId, role);
    if (role === UserRole.TEACHER && quiz.programmeType === 'subject_classroom') {
      if (!quiz.timetableSlot || !quiz.classId) throw new ForbiddenException('A subject-period quiz must have a valid timetable assignment');
      await this.assertTeacherTimetableAccess(userId, role, quiz.timetableSlot, String(quiz.classId));
    }
    const topics = quiz.selectionAssessment?.topics?.length
      ? quiz.selectionAssessment.topics
      : quiz.topics ?? [];
    const questions = await this.buildSelectionQuestionPool(quiz, schoolId, topics);
    return {
      count: questions.length,
      source: quiz.questionSource,
      questions,
    };
  }

  async getCurriculumOptions(id: string, userId: string, role: UserRole, schoolId: string) {
    const quiz = await this.findDoc(id);
    this.assertCanManageQuiz(quiz, userId, role);
    if (role === UserRole.TEACHER && quiz.programmeType === 'subject_classroom') {
      if (!quiz.timetableSlot || !quiz.classId) throw new ForbiddenException('A subject-period quiz must have a valid timetable assignment');
      await this.assertTeacherTimetableAccess(userId, role, quiz.timetableSlot, String(quiz.classId), String(quiz.timetableSlot.subjectId));
    }
    const unfiltered = {
      ...(quiz.toObject ? quiz.toObject() : quiz),
      curriculumDetails: [], curriculumUnits: [], curriculumLessons: [], curriculumChapters: [], topics: [],
    } as unknown as Quiz;
    const questions = await this.buildSelectionQuestionPool(unfiltered, schoolId, []);
    type LessonNode = { title: string; topics: Set<string> };
    type ChapterNode = { title: string; lessons: Map<string, LessonNode> };
    type UnitNode = { title: string; chapters: Map<string, ChapterNode>; lessons: Map<string, LessonNode> };
    const units = new Map<string, UnitNode>();
    let hasUnits = false, hasChapters = false, hasLessons = false, hasTopics = false;
    for (const question of questions) {
      const unitTitle = question.curriculumUnitTitle?.trim() || '';
      const chapterTitle = (question as QuizQuestionItem & { curriculumChapterTitle?: string }).curriculumChapterTitle?.trim() || '';
      const lessonTitle = question.curriculumLessonTitle?.trim() || '';
      const topicTitle = (question.curriculumTopicTitle || question.topic || '').trim();
      if (unitTitle) hasUnits = true;
      if (chapterTitle) hasChapters = true;
      if (lessonTitle) hasLessons = true;
      if (topicTitle) hasTopics = true;
      const unitKey = unitTitle || 'General';
      if (!units.has(unitKey)) units.set(unitKey, { title: unitKey, chapters: new Map(), lessons: new Map() });
      const unit = units.get(unitKey)!;
      const lessonMap = chapterTitle
        ? (unit.chapters.has(chapterTitle) ? unit.chapters.get(chapterTitle)!.lessons : (() => {
            unit.chapters.set(chapterTitle, { title: chapterTitle, lessons: new Map() });
            return unit.chapters.get(chapterTitle)!.lessons;
          })())
        : unit.lessons;
      if (lessonTitle) {
        if (!lessonMap.has(lessonTitle)) lessonMap.set(lessonTitle, { title: lessonTitle, topics: new Set() });
        if (topicTitle) lessonMap.get(lessonTitle)!.topics.add(topicTitle);
      }
    }
    const toLessons = (items: Map<string, LessonNode>) => [...items.values()]
      .sort((a, b) => a.title.localeCompare(b.title))
      .map(lesson => ({ title: lesson.title, topics: [...lesson.topics].sort((a, b) => a.localeCompare(b)) }));
    return {
      units: [...units.values()].sort((a, b) => a.title.localeCompare(b.title)).map(unit => ({
        title: unit.title,
        chapters: [...unit.chapters.values()].sort((a, b) => a.title.localeCompare(b.title))
          .map(chapter => ({ title: chapter.title, lessons: toLessons(chapter.lessons) })),
        lessons: toLessons(unit.lessons),
      })),
      structure: { hasUnits, hasChapters, hasLessons, hasTopics },
      questionCount: questions.length,
      source: quiz.questionSource,
    };
  }

  private async buildSelectionQuestionPool(
    quiz: Quiz,
    schoolId: string,
    selectedTopics: string[] = [],
  ): Promise<QuizQuestionItem[]> {
    const detailUnits = (quiz.curriculumDetails ?? []).map((item) => item.unitTitle).filter(Boolean);
    const detailLessons = (quiz.curriculumDetails ?? []).map((item) => item.lessonTitle).filter(Boolean);
    const detailChapters = (quiz.curriculumDetails ?? []).map((item) => item.chapterTitle).filter(Boolean);
    const chapters = [...new Set([...(quiz.curriculumChapters ?? []), ...detailChapters].filter(Boolean))];
    const detailTopics = (quiz.curriculumDetails ?? []).flatMap((item) => item.topics ?? []);
    const topics = [...new Set([...selectedTopics, ...(quiz.topics ?? []), ...detailTopics].map((item) => item.trim()).filter(Boolean))];
    const units = [...new Set([...(quiz.curriculumUnits ?? []), ...detailUnits].filter(Boolean))];
    const lessons = [...new Set([...(quiz.curriculumLessons ?? []), ...detailLessons].filter(Boolean))];
    const subject = quiz.subject || quiz.timetableSlot?.subjectName;
    const classLevel = quiz.className;
    const difficulty = quiz.difficulty && quiz.difficulty !== 'mixed' ? quiz.difficulty : undefined;
    const now = new Date();

    if (quiz.questionSource === 'independent_gk') {
      const filter: Record<string, unknown> = {
        scope: 'global',
        status: 'approved',
        verificationStatus: 'verified',
        $and: [
          { $or: [{ validFrom: { $exists: false } }, { validFrom: null }, { validFrom: { $lte: now } }] },
          { $or: [{ validUntil: { $exists: false } }, { validUntil: null }, { validUntil: { $gte: now } }] },
        ],
      };
      if (topics.length) filter.tags = { $in: topics };
      if (difficulty) filter.difficulty = difficulty;
      const docs = await this.gkQuestionModel.find(filter).limit(500).lean();
      return docs.map((question, index) => ({
        questionId: question._id,
        source: 'independent_gk',
        order: index + 1,
        marks: 1,
        negativeMarks: 0,
        text: question.text,
        textNepali: question.textNepali,
        type: question.type as QuestionType,
        options: (question.options ?? []).map((option) => ({ text: option.text, textNepali: option.textNepali, knowledgeRecordId: option.knowledgeRecordId, isCorrect: option.isCorrect })),
        correctAnswer: question.correctAnswer,
        correctAnswerNepali: question.correctAnswerNepali,
        explanation: question.explanation,
        explanationNepali: question.explanationNepali,
        mediaUrl: question.mediaUrl,
        mediaType: question.mediaType,
        knowledgeRecordIds: question.knowledgeRecordIds ?? [],
          presentationType: question.presentationType,
        subject: 'General Knowledge',
        topic: question.tags?.[0],
        compatibleRoundFormats: question.compatibleRoundFormats ?? [],
        difficulty: question.difficulty,
      }));
    }

    if (quiz.questionSource === 'shared_academic') {
      const filter: Record<string, unknown> = { status: 'approved' };
      if (subject) filter.subject = subject;
      if (classLevel) filter.classLevel = classLevel;
      if (difficulty) filter.difficulty = difficulty;
      const and: Record<string, unknown>[] = [];
      if (topics.length) and.push({ $or: [{ topic: { $in: topics } }, { curriculumTopicTitle: { $in: topics } }] });
      if (units.length) and.push({ curriculumUnitTitle: { $in: units } });
      if (chapters.length) and.push({ curriculumChapterTitle: { $in: chapters } });
      if (lessons.length) and.push({ curriculumLessonTitle: { $in: lessons } });
      if (and.length) filter.$and = and;
      const docs = await this.sharedQuestionModel.find(filter).limit(500).lean();
      return docs.map((question, index) => ({
        questionId: question._id,
        source: 'shared_academic',
        order: index + 1,
        marks: 1,
        negativeMarks: 0,
        text: question.text,
        textNepali: question.textNepali,
        type: question.type as QuestionType,
        options: (question.options ?? []).map((option) => ({ text: option.text, textNepali: option.textNepali, knowledgeRecordId: option.knowledgeRecordId, isCorrect: option.isCorrect })),
        correctAnswer: question.correctAnswer,
        correctAnswerNepali: question.correctAnswerNepali,
        explanation: question.explanation,
        explanationNepali: question.explanationNepali,
        mediaUrl: question.mediaUrl,
        mediaType: question.mediaType,
          presentationType: question.presentationType,
        subject: question.subject,
        category: question.category,
        topic: question.topic,
        curriculumUnitTitle: question.curriculumUnitTitle,
        curriculumChapterTitle: (question as typeof question & { curriculumChapterTitle?: string }).curriculumChapterTitle,
        curriculumLessonTitle: question.curriculumLessonTitle,
        curriculumTopicTitle: question.curriculumTopicTitle,
        compatibleRoundFormats: question.compatibleRoundFormats ?? [],
        difficulty: question.difficulty,
      }));
    }

    const filter: Record<string, unknown> = {
      schoolId: new Types.ObjectId(schoolId),
      isApproved: true,
      visibility: quiz.eventId
        ? { $in: ['school_wide', 'event_specific'] }
        : 'school_wide',
    };
    if (quiz.eventId) {
      filter.$or = [
        { visibility: 'school_wide' },
        { visibility: 'event_specific', eventId: quiz.eventId },
      ];
    }
    if (subject) filter.subject = subject;
    if (classLevel) filter.classLevel = classLevel;
    if (difficulty) filter.difficulty = difficulty;
    const and: Record<string, unknown>[] = [];
    if (topics.length) and.push({ $or: [{ topic: { $in: topics } }, { curriculumTopicTitle: { $in: topics } }] });
    if (units.length) and.push({ curriculumUnitTitle: { $in: units } });
    if (chapters.length) and.push({ curriculumChapterTitle: { $in: chapters } });
    if (lessons.length) and.push({ curriculumLessonTitle: { $in: lessons } });
    if (and.length) filter.$and = and;
    const docs = await this.questionModel.find(filter).limit(500).lean();
    return docs.map((question, index) => ({
      questionId: question._id,
      source: 'academic_bank',
      order: index + 1,
      marks: question.marks ?? 1,
      negativeMarks: question.negativeMarks ?? 0,
      timeLimitSeconds: question.timeLimitSeconds,
      text: question.text,
      textNepali: question.textNepali,
      type: question.type,
      options: question.options ?? [],
      correctAnswer: question.correctAnswer,
      correctAnswerNepali: question.correctAnswerNepali,
      explanation: question.explanation,
      explanationNepali: question.explanationNepali,
      mediaUrl: question.mediaUrl,
      mediaType: question.mediaType,
          presentationType: question.presentationType,
      subject: question.subject,
      category: question.category,
      topic: question.topic,
      curriculumUnitTitle: question.curriculumUnitTitle,
      curriculumLessonTitle: question.curriculumLessonTitle,
      curriculumTopicTitle: question.curriculumTopicTitle,
      compatibleRoundFormats: question.compatibleRoundFormats ?? [],
      difficulty: question.difficulty,
    }));
  }

  async configureSelectionAssessment(
    id: string,
    body: { mode: 'online' | 'paper'; topics?: string[]; studentIds?: string[]; questionCount?: number; questionIds?: string[] },
    userId: string,
    role: UserRole,
    schoolId: string,
  ) {
    const quiz = await this.findDoc(id);
    this.assertCanManageQuiz(quiz, userId, role);
    if (role === UserRole.TEACHER && quiz.programmeType === 'subject_classroom') {
      if (!quiz.timetableSlot || !quiz.classId) throw new ForbiddenException('A subject-period quiz must have a valid timetable assignment');
      await this.assertTeacherTimetableAccess(userId, role, quiz.timetableSlot, String(quiz.classId));
    }
    if (!quiz.selectionDate) throw new BadRequestException('This quiz is not configured with a selection round');
    if (['live', 'completed', 'cancelled'].includes(quiz.status)) throw new BadRequestException('Selection settings cannot be changed after the session starts');
    const existingAttempts = await this.attemptModel.countDocuments({ quizId: quiz._id });
    if (existingAttempts || (quiz.selectionAssessment?.paperResults?.length ?? 0) > 0) {
      throw new BadRequestException('Selection sets cannot be regenerated after attempts or paper marks have been recorded');
    }
    if (!['online', 'paper'].includes(body.mode)) throw new BadRequestException('Choose online or paper-based selection');
    const topics = [...new Set((body.topics ?? []).map((value) => value.trim()).filter(Boolean))];
    const todayNepal = new Date(Date.now() + 345 * 60 * 1000).toISOString().slice(0, 10);
    const attendanceFilter: Record<string, unknown> = { dateKey: todayNepal };
    if (quiz.classId) attendanceFilter.classId = quiz.classId;
    const attendanceRecords = await this.attendanceModel.find(attendanceFilter).select('entries').lean();
    if (!attendanceRecords.length) throw new BadRequestException(`Attendance has not been marked for ${todayNepal}. Mark attendance before generating the selection papers.`);
    const presentIds = new Set(attendanceRecords.flatMap((record) => record.entries ?? [])
      .filter((entry) => entry.status === AttendanceStatus.PRESENT || entry.status === AttendanceStatus.LATE)
      .map((entry) => String(entry.studentId)));
    // If the organizer has not manually shortlisted anyone, all active students
    // marked Present/Late in the linked class are automatically eligible.
    let defaultEligibleIds = (quiz.candidateStudentIds ?? []).map(String);
    if (!body.studentIds?.length && !defaultEligibleIds.length && !quiz.classId && quiz.eventId) {
      const event = await this.eventModel.findById(quiz.eventId).select('participants').lean();
      defaultEligibleIds = (event?.participants ?? [])
        .filter((participant) => participant.studentId && ['selected', 'recommended', 'qualified', 'registered'].includes(participant.status))
        .map((participant) => String(participant.studentId));
    }
    const eligibleIds = (body.studentIds?.length
      ? body.studentIds
      : quiz.classId
        ? [...presentIds]
        : defaultEligibleIds.filter((studentId) => presentIds.has(studentId)))
      .map((value) => this.objectId(String(value), 'student'));
    if (!eligibleIds.length) throw new BadRequestException('No students marked Present or Late are eligible for this selection round. Check today’s attendance and the linked class/event roster.');
    if (eligibleIds.some((studentId) => !presentIds.has(String(studentId)))) {
      throw new BadRequestException('Only students marked present in today’s attendance register can enter the selection round. Refresh the roster and generate again.');
    }
    const studentFilter: Record<string, unknown> = {
      _id: { $in: eligibleIds }, status: StudentStatus.ACTIVE,
    };
    if (quiz.classId) studentFilter.currentClassId = quiz.classId;
    const students = await this.studentModel.find(studentFilter).select('_id').lean();
    if (students.length !== eligibleIds.length) throw new BadRequestException('One or more selected students are inactive or unavailable');
    const savedSelectionPool = quiz.selectionAssessment?.questionPool ?? [];
    const bankQuestionPool = savedSelectionPool.length
      ? savedSelectionPool
      : await this.buildSelectionQuestionPool(quiz, schoolId, topics);
    // Keep manually attached quiz questions as a fallback only when the configured
    // source bank has no matching questions.
    const sourceQuestionPool = bankQuestionPool.length ? bankQuestionPool : quiz.questions ?? [];
    let available = sourceQuestionPool;
    if (body.questionIds?.length) {
      const ids = new Set(body.questionIds.map(String));
      available = available.filter((question) => ids.has(String(question.questionId)));
    } else if (topics.length) {
      const normalizedTopics = new Set(topics.map((topic) => topic.trim().toLocaleLowerCase()));
      available = available.filter((question) => [
        question.topic,
        question.curriculumTopicTitle,
        question.curriculumLessonTitle,
        question.curriculumUnitTitle,
      ].some((value) => value && normalizedTopics.has(value.trim().toLocaleLowerCase())));
    }
    const questionCount = Math.max(1, Math.min(200, Number(body.questionCount ?? available.length)));
    if (available.length < questionCount) {
      throw new BadRequestException(`Only ${available.length} questions match the selected topics; reduce the question count or choose more topics`);
    }
    const selected = [...available].sort(() => Math.random() - 0.5).slice(0, questionCount);
    const questionIds = selected.map((question) => question.questionId);
    // The selection is its own quiz record: retain only this generated question pool.
    quiz.questions = selected.map((question, index) => ({ ...question, order: index + 1 }));
    quiz.totalQuestionCount = selected.length;
    quiz.totalMarks = selected.reduce((sum, question) => sum + Number(question.marks ?? 1), 0);
    const makeVariant = () => {
      const order = [...questionIds];
      for (let i = order.length - 1; i > 0; i -= 1) {
        const j = randomInt(i + 1);
        [order[i], order[j]] = [order[j], order[i]];
      }
      return order;
    };
    const shuffledStudents = [...eligibleIds];
    for (let index = shuffledStudents.length - 1; index > 0; index -= 1) {
      const swapIndex = randomInt(index + 1);
      [shuffledStudents[index], shuffledStudents[swapIndex]] = [shuffledStudents[swapIndex], shuffledStudents[index]];
    }
    const studentSetAssignments = shuffledStudents.map((studentId, index) => ({
      studentId,
      setIndex: index % 4,
    }));
    const variants: Types.ObjectId[][] = [];
    for (let index = 0; index < 4; index += 1) {
      let candidate = makeVariant();
      let retries = 0;
      while (questionIds.length > 1
        && variants.some((existing) => existing.every((value, position) => String(value) === String(candidate[position])))
        && retries < 24) {
        candidate = makeVariant();
        retries += 1;
      }
      variants.push(candidate);
    }
    const generatedAt = new Date();
    quiz.selectionAssessment = {
      mode: body.mode,
      topics,
      studentIds: eligibleIds,
      questionIds,
      questionPool: sourceQuestionPool,
      variantQuestionIds: variants,
      studentSetAssignments,
      questionCount,
      totalMarks: selected.reduce((sum, question) => sum + Number(question.marks ?? 1), 0),
      paperResults: [],
      generatedAt,
    } as never;
    quiz.candidateStudentIds = eligibleIds;
    await quiz.save();
    return {
      mode: body.mode,
      topics,
      studentCount: eligibleIds.length,
      questionCount,
      totalMarks: selected.reduce((sum, question) => sum + Number(question.marks ?? 1), 0),
      sets: ['A', 'B', 'C', 'D'].map((name, index) => ({
        name,
        questionIds: variants[index]?.map(String) ?? [],
      })),
      generatedAt,
    };
  }

  async recordPaperSelectionMarks(
    id: string,
    body: { results: Array<{ studentId: string; marks: number; absent?: boolean; remarks?: string }> },
    userId: string,
    role: UserRole,
  ) {
    const quiz = await this.findDoc(id);
    this.assertCanManageQuiz(quiz, userId, role);
    const assessment = quiz.selectionAssessment;
    if (!assessment || assessment.mode !== 'paper') throw new BadRequestException('Generate a paper-based selection first');
    const maxMarks = Number(assessment.totalMarks ?? 0);
    // Any mark edit invalidates the previous qualification decision.
    assessment.qualifiedStudentIds = [];
    assessment.qualifiedAt = undefined;
    for (const row of body.results ?? []) {
      const studentId = this.objectId(row.studentId, 'student');
      if (!assessment.studentIds.some((idValue) => String(idValue) === String(studentId))) {
        throw new BadRequestException('A result contains a student outside the selection roster');
      }
      const marks = Number(row.marks ?? 0);
      if (!Number.isFinite(marks) || marks < 0 || marks > maxMarks) {
        throw new BadRequestException(`Marks must be between 0 and ${maxMarks}`);
      }
      const existing = assessment.paperResults.find((item) => String(item.studentId) === String(studentId));
      const value = { studentId, marks, absent: Boolean(row.absent), remarks: row.remarks?.slice(0, 250), updatedAt: new Date() };
      if (existing) Object.assign(existing, value);
      else assessment.paperResults.push(value as never);
    }
    await quiz.save();
    if (quiz.eventId) {
      const event = await this.eventModel.findById(quiz.eventId);
      if (event && String(event.selectionQuizId ?? '') === String(quiz._id)) {
        const eventMaximum = Number(event.selectionTotalMarks ?? maxMarks);
        for (const result of assessment.paperResults) {
          const participant = event.participants.find((item) => String(item.studentId ?? '') === String(result.studentId));
          if (!participant) continue;
          const normalized = maxMarks > 0 ? (Number(result.marks ?? 0) / maxMarks) * eventMaximum : Number(result.marks ?? 0);
          participant.selectionScore = Math.max(0, Math.min(eventMaximum || normalized, Math.round(normalized)));
          participant.selectionScoreRecorded = !result.absent;
        }
        await event.save();
      }
    }
    return { saved: body.results?.length ?? 0, totalStudents: assessment.studentIds.length };
  }

  async qualifyPaperSelection(id: string, userId: string, role: UserRole) {
    const quiz = await this.findDoc(id);
    this.assertCanManageQuiz(quiz, userId, role);
    const assessment = quiz.selectionAssessment;
    if (!assessment || assessment.mode !== 'paper') {
      throw new BadRequestException('Generate a paper-based selection first');
    }
    const targetCount = Number(quiz.participantCount ?? 0);
    if (!Number.isInteger(targetCount) || targetCount < 1) {
      throw new BadRequestException('Set the number of students to qualify in quiz creation first');
    }
    const results = assessment.paperResults ?? [];
    const resultByStudent = new Map(results.map((result) => [String(result.studentId), result]));
    const missing = assessment.studentIds.filter((studentId) => !resultByStudent.has(String(studentId)));
    if (missing.length) {
      throw new BadRequestException(`Enter marks or mark absent for all selected students before ranking. ${missing.length} student(s) still need a result.`);
    }
    const eligible = assessment.studentIds
      .map((studentId) => ({ studentId, result: resultByStudent.get(String(studentId))! }))
      .filter((item) => !item.result.absent);
    if (eligible.length < targetCount) {
      throw new BadRequestException(`Only ${eligible.length} students have valid marks; the quiz requires ${targetCount} qualifiers.`);
    }
    const students = await this.studentModel.find({
      _id: { $in: eligible.map((item) => item.studentId) },
    }).select('_id rollNumber firstName middleName lastName').lean();
    const studentById = new Map(students.map((student) => [String(student._id), student]));
    eligible.sort((a, b) => {
      const scoreDifference = Number(b.result.marks ?? 0) - Number(a.result.marks ?? 0);
      if (scoreDifference) return scoreDifference;
      const studentA = studentById.get(String(a.studentId));
      const studentB = studentById.get(String(b.studentId));
      const rollDifference = (studentA?.rollNumber ?? Number.MAX_SAFE_INTEGER) - (studentB?.rollNumber ?? Number.MAX_SAFE_INTEGER);
      if (rollDifference) return rollDifference;
      const nameA = [studentA?.firstName, studentA?.middleName, studentA?.lastName].filter(Boolean).join(' ');
      const nameB = [studentB?.firstName, studentB?.middleName, studentB?.lastName].filter(Boolean).join(' ');
      return nameA.localeCompare(nameB);
    });
    const qualifiedStudentIds = eligible.slice(0, targetCount).map((item) => item.studentId);
    assessment.qualifiedStudentIds = qualifiedStudentIds as never;
    assessment.qualifiedAt = new Date();
    await quiz.save();
    return {
      targetCount,
      qualifiedCount: qualifiedStudentIds.length,
      qualifiedStudentIds: qualifiedStudentIds.map(String),
      qualifiedAt: assessment.qualifiedAt,
    };
  }

  async getSelectionRoster(id: string, userId: string, role: UserRole) {
    const quiz = await this.quizModel.findById(this.objectId(id, 'quiz')).lean();
    if (!quiz) throw new NotFoundException('Quiz not found');
    this.assertCanManageQuiz(quiz as Quiz, userId, role);
    // The live daily attendance register is the only source of eligible students.
    const attendanceDate = new Date(Date.now() + 345 * 60 * 1000).toISOString().slice(0, 10);
    const attendanceFilter: Record<string, unknown> = { dateKey: attendanceDate };
    if (quiz.classId) attendanceFilter.classId = quiz.classId;
    const [schoolClass, attendanceRecords] = await Promise.all([
      quiz.classId ? this.classModel.findById(quiz.classId).select('className section').lean() : Promise.resolve(null),
      this.attendanceModel.find(attendanceFilter).select('entries').lean(),
    ]);
    const presentIds = new Set(attendanceRecords.flatMap((record) => record.entries ?? [])
      .filter((entry) => entry.status === AttendanceStatus.PRESENT || entry.status === AttendanceStatus.LATE)
      .map((entry) => String(entry.studentId)));
    const attendanceStatusByStudent = new Map(attendanceRecords.flatMap((record) => record.entries ?? [])
      .map((entry) => [String(entry.studentId), entry.status] as const));
    let allowedIds: string[] = [];
    if (!quiz.classId) {
      allowedIds = (quiz.candidateStudentIds ?? []).map(String);
      if (!allowedIds.length && quiz.eventId) {
        const event = await this.eventModel.findById(quiz.eventId).select('participants').lean();
        allowedIds = (event?.participants ?? [])
          .filter((participant) => participant.studentId && ['selected', 'recommended', 'qualified', 'registered'].includes(participant.status))
          .map((participant) => String(participant.studentId));
      }
    }
    const eligiblePresentIds = quiz.classId
      ? [...presentIds]
      : [...presentIds].filter((studentId) => allowedIds.includes(studentId));
    const studentFilter: Record<string, unknown> = {
      _id: { $in: eligiblePresentIds }, status: StudentStatus.ACTIVE,
    };
    if (quiz.classId) studentFilter.currentClassId = quiz.classId;
    const students = eligiblePresentIds.length ? await this.studentModel.find(studentFilter)
      .select('firstName middleName lastName admissionNumber rollNumber currentClassId houseId')
      .populate('currentClassId', 'className section').populate('houseId', 'name color')
      .sort({ rollNumber: 1, firstName: 1, lastName: 1 }).lean() : [];
    const attempts = await this.attemptModel.find({ quizId: quiz._id }).select('studentId totalScore status submittedAt selectionSet').lean();
    const bestByStudent = new Map<string, typeof attempts[number]>();
    for (const attempt of attempts) {
      if (!attempt.studentId) continue;
      const key = String(attempt.studentId), previous = bestByStudent.get(key);
      if (!previous || attempt.totalScore > previous.totalScore) bestByStudent.set(key, attempt);
    }
    const paperByStudent = new Map((quiz.selectionAssessment?.paperResults ?? []).map((result) => [String(result.studentId), result]));
    const qualifiedIds = new Set((quiz.selectionAssessment?.qualifiedStudentIds ?? []).map(String));
    const setAssignments = quiz.selectionAssessment?.studentSetAssignments ?? [];
    const rows = students.map((student) => {
      const attempt = bestByStudent.get(String(student._id));
      const paperResult = paperByStudent.get(String(student._id));
      const setAssignment = setAssignments.find((item) => String(item.studentId) === String(student._id));
      const recordedMarks = quiz.selectionAssessment?.mode === 'paper' ? paperResult?.marks : attempt?.totalScore;
      const recordedStatus = quiz.selectionAssessment?.mode === 'paper'
        ? paperResult?.absent ? 'absent' : paperResult ? 'graded' : 'not_marked'
        : attempt?.status ?? 'not_attempted';
      const cls = student.currentClassId as unknown as { className?: string; section?: string } | null;
      const house = student.houseId as unknown as { name?: string } | null;
      return {
        studentId: String(student._id), admissionNumber: student.admissionNumber,
        name: [student.firstName, student.middleName, student.lastName].filter(Boolean).join(' '),
        rollNumber: student.rollNumber ?? null, className: cls?.className ?? schoolClass?.className ?? '',
        section: cls?.section ?? schoolClass?.section ?? '', houseName: house?.name ?? '',
        attendanceStatus: attendanceStatusByStudent.get(String(student._id)) ?? AttendanceStatus.PRESENT, marks: recordedMarks ?? 0,
        hasMarks: paperResult !== undefined || attempt !== undefined,
        qualified: qualifiedIds.has(String(student._id)),
        questionSet: setAssignment ? ['A', 'B', 'C', 'D'][setAssignment.setIndex]
          : attempt?.selectionSet !== undefined ? ['A', 'B', 'C', 'D'][attempt.selectionSet] : null,
        attemptStatus: recordedStatus, submittedAt: attempt?.submittedAt ?? paperResult?.updatedAt ?? null,
      };
    }).sort((a,b) => b.marks-a.marks || (a.rollNumber ?? Number.MAX_SAFE_INTEGER)-(b.rollNumber ?? Number.MAX_SAFE_INTEGER) || a.name.localeCompare(b.name));
    let previousMarks: number | null = null, rank = 0;
    rows.forEach((row,index) => {
      if (!row.hasMarks) return;
      if (previousMarks !== row.marks) rank=index+1;
      (row as typeof row & {rank:number}).rank=rank;
      previousMarks=row.marks;
    });
    return {
      quiz: { _id: quiz._id, title: quiz.title, selectionDate: quiz.selectionDate },
      attendanceDate, attendanceMarked: attendanceRecords.length > 0,
      totalStudents: rows.length, attemptedCount: rows.filter((row) => row.hasMarks).length, rows,
    };
  }

  async getResults(id: string, userId: string, role: UserRole) {
    const quiz = await this.quizModel
      .findById(this.objectId(id, 'quiz'))
      .populate('classId', 'className section academicYear')
      .populate('eventId', 'name type status')
      .populate('houseIds', 'name color')
      .populate('groupIds', 'name color')
      .lean();
    if (!quiz) throw new NotFoundException('Quiz not found');
    if (role !== UserRole.STUDENT && role !== UserRole.PARENT) {
      this.assertCanManageQuiz(quiz as Quiz, userId, role);
    }

    const attemptFilter: Record<string, unknown> = { quizId: quiz._id };
    if (role === UserRole.STUDENT) {
      attemptFilter.userId = new Types.ObjectId(userId);
    } else if (role === UserRole.PARENT) {
      const childLinks = await this.parentStudentModel.find({
        parentUserId: new Types.ObjectId(userId),
        isActive: true,
        canViewResults: true,
      }).select('studentId').lean();
      const childIds = childLinks.map((link) => link.studentId);
      if (!childIds.length) {
        attemptFilter._id = { $in: [] };
      } else {
        attemptFilter.studentId = { $in: childIds };
      }
    }
    const attempts = await this.attemptModel
      .find(attemptFilter)
      .populate('studentId', 'firstName middleName lastName admissionNumber currentClassId houseId')
      .populate('houseId', 'name color')
      .populate('groupId', 'name color')
      .sort({ totalScore: -1, submittedAt: 1 })
      .lean();

    const configuredRounds = await this.quizRoundModel
      .find({ programmeQuizId: quiz._id })
      .sort({ order: 1 })
      .lean();
    const roundResults = configuredRounds.map((round) => {
      const participantScores = attempts.map((attempt) => {
        const roundAnswers = (attempt.answers ?? []).filter(
          (answer) => String(answer.roundId ?? '') === String(round._id),
        );
        const score = roundAnswers.reduce((sum, answer) => sum + (answer.marksAwarded ?? 0), 0);
        return {
          attemptId: String(attempt._id),
          participantName: attempt.participantName,
          score,
          answeredCount: roundAnswers.length,
          correctCount: roundAnswers.filter((answer) => answer.isCorrect).length,
          wrongCount: roundAnswers.filter((answer) => answer.isCorrect === false).length,
          firstAnswerAt: roundAnswers.length
            ? Math.min(...roundAnswers.map((answer) => new Date(answer.answeredAt ?? 0).getTime()))
            : Number.MAX_SAFE_INTEGER,
          qualified: round.qualificationMarks > 0 && score >= round.qualificationMarks,
        };
      });
      const standings = participantScores
        .filter((entry) => entry.answeredCount > 0)
        .sort((a, b) => b.score - a.score
          || b.correctCount - a.correctCount
          || a.wrongCount - b.wrongCount
          || a.firstAnswerAt - b.firstAnswerAt
          || a.participantName.localeCompare(b.participantName))
        .map((entry, index) => ({ ...entry, rank: index + 1 }));
      return {
        roundId: String(round._id),
        order: round.order,
        name: round.name,
        status: round.status,
        qualificationMarks: round.qualificationMarks ?? 0,
        participantCount: standings.length,
        qualifiedCount: standings.filter((entry) => entry.qualified).length,
        standings,
      };
    });

    // Aggregate house standings from attempts (either house attempts or student attempts with houseId)
    const houseTotals = new Map<string, { houseId: string; houseName: string; color?: string; score: number; participants: number }>();
    for (const attempt of attempts) {
      const houseObj = attempt.houseId as { _id?: Types.ObjectId; name?: string; color?: string } | undefined;
      if (houseObj && typeof houseObj === 'object' && houseObj._id) {
        const key = String(houseObj._id);
        const existing = houseTotals.get(key) ?? {
          houseId: key,
          houseName: houseObj.name ?? 'House',
          color: houseObj.color,
          score: 0,
          participants: 0,
        };
        existing.score += attempt.totalScore;
        existing.participants += 1;
        houseTotals.set(key, existing);
      }
    }

    const selectionResultQuestionIds = (role === UserRole.STUDENT || role === UserRole.PARENT) && quiz.selectionDate
      ? [...new Set(attempts.flatMap((attempt) => attempt.selectionSet === undefined
          ? []
          : quiz.selectionAssessment?.variantQuestionIds?.[attempt.selectionSet]?.map(String) ?? []))]
      : null;
    const questionSnapshots = new Map<string, {
      questionId: Types.ObjectId;
      roundId?: Types.ObjectId;
      order: number;
      text: string;
      type: string;
      marks: number;
    }>();
    for (const question of quiz.questions) {
      if (selectionResultQuestionIds && !selectionResultQuestionIds.includes(String(question.questionId))) continue;
      questionSnapshots.set(String(question.questionId), {
        questionId: question.questionId,
        order: question.order,
        text: question.text,
        type: question.type,
        marks: question.marks,
      });
    }
    for (const attempt of attempts) {
      for (const answer of attempt.answers ?? []) {
        if (selectionResultQuestionIds && !selectionResultQuestionIds.includes(String(answer.questionId))) continue;
        if (!answer.questionText || questionSnapshots.has(String(answer.questionId))) continue;
        questionSnapshots.set(String(answer.questionId), {
          questionId: answer.questionId,
          roundId: answer.roundId,
          order: answer.questionOrder ?? 0,
          text: answer.questionText,
          type: answer.questionType ?? 'unknown',
          marks: answer.questionMarks ?? 0,
        });
      }
    }
    const questionStats = [...questionSnapshots.values()]
      .sort((a, b) => String(a.roundId ?? '').localeCompare(String(b.roundId ?? '')) || a.order - b.order)
      .map((question) => {
        const qId = String(question.questionId);
        let answered = 0;
        let correct = 0;
        let passed = 0;
        for (const attempt of attempts) {
          const answer = (attempt.answers ?? []).find((item) => String(item.questionId) === qId);
          if (answer) {
            answered += 1;
            if (answer.isCorrect) correct += 1;
            if (answer.passed) passed += 1;
          }
        }
        return {
          questionId: question.questionId,
          order: question.order,
          text: question.text,
          type: question.type,
          marks: question.marks,
          roundId: question.roundId ? String(question.roundId) : null,
          answeredCount: answered,
          correctCount: correct,
          passedCount: passed,
          accuracyPercent: answered > 0 ? Math.round((correct / answered) * 100) : 0,
        };
      });

    const isStaff = role !== UserRole.STUDENT && role !== UserRole.PARENT;

    const safeQuiz = isStaff ? quiz : this.redactQuizAnswers(quiz);
    const responseQuiz = isStaff
      ? safeQuiz
      : (({
          selectionAssessment: _selectionAssessment,
          accessPinHash: _accessPinHash,
          candidateStudentIds: _candidateStudentIds,
          organizerIds: _organizerIds,
          ...studentSafeQuiz
        }) => studentSafeQuiz)(safeQuiz);
    if (!isStaff && selectionResultQuestionIds) {
      responseQuiz.questions = (responseQuiz.questions ?? []).filter((question) =>
        selectionResultQuestionIds.includes(String(question.questionId)),
      );
    }

    return {
      quiz: responseQuiz,
      leaderboard: attempts.map((a, idx) => ({
        ...a,
        rank: a.rank ?? idx + 1,
        passedCount: (a.answers ?? []).filter((answer) => answer.passed).length,
        roundScores: configuredRounds.map((round) => {
          const roundAnswers = (a.answers ?? []).filter(
            (answer) => String(answer.roundId ?? '') === String(round._id),
          );
          const score = roundAnswers.reduce((sum, answer) => sum + (answer.marksAwarded ?? 0), 0);
          return {
            roundId: String(round._id),
            roundName: round.name,
            score,
            qualificationMarks: round.qualificationMarks ?? 0,
            qualified: round.qualificationMarks > 0 && score >= round.qualificationMarks,
          };
        }),
        passed: a.totalScore >= (quiz.passingMarks ?? 0),
        answers: isStaff || quiz.status === 'completed' || String(a.userId || '') === userId ? a.answers : [],
      })),
      houseStandings: [...houseTotals.values()].sort((a, b) => b.score - a.score),
      roundResults,
      questionStats,
      summary: {
        totalParticipants: attempts.length,
        averageScore: attempts.length
          ? Math.round((attempts.reduce((s, a) => s + a.totalScore, 0) / attempts.length) * 100) / 100
          : 0,
        highestScore: attempts.length ? Math.max(...attempts.map((a) => a.totalScore)) : 0,
        passCount: attempts.filter((a) => a.totalScore >= (quiz.passingMarks ?? 0)).length,
      },
    };
  }

  async getMyResults(userId: string, role: UserRole) {
    let studentFilter: Types.ObjectId[] = [];
    if (role === UserRole.STUDENT) {
      const student = await this.studentModel.findOne({ userId: new Types.ObjectId(userId) }).select('_id').lean();
      if (student) studentFilter = [student._id];
    } else if (role === UserRole.PARENT) {
      const links = await this.parentStudentModel
        .find({ parentUserId: new Types.ObjectId(userId), isActive: true, canViewResults: true })
        .select('studentId')
        .lean();
      studentFilter = links.map((l) => l.studentId);
    } else {
      return [];
    }

    if (!studentFilter.length) return [];

    return this.attemptModel
      .find({ studentId: { $in: studentFilter } })
      .populate('quizId', 'title programmeType subject totalMarks passingMarks scheduledAt status className section')
      .populate('studentId', 'firstName middleName lastName admissionNumber')
      .populate('houseId', 'name color')
      .sort({ createdAt: -1 })
      .lean();
  }

  async getAnalytics(schoolId: string) {
    const schoolObjId = new Types.ObjectId(schoolId);
    const [
      totalQuizzes,
      liveQuizzes,
      scheduledQuizzes,
      completedQuizzes,
      totalQuestions,
      approvedQuestions,
      totalAttempts,
      recentQuizzes,
    ] = await Promise.all([
      this.quizModel.countDocuments({}),
      this.quizModel.countDocuments({ status: 'live' }),
      this.quizModel.countDocuments({ status: 'scheduled' }),
      this.quizModel.countDocuments({ status: 'completed' }),
      this.questionModel.countDocuments({ schoolId: schoolObjId }),
      this.questionModel.countDocuments({ schoolId: schoolObjId, isApproved: true }),
      this.attemptModel.countDocuments({}),
      this.quizModel
        .find({})
        .select('title programmeType subject status totalMarks scheduledAt className section')
        .sort({ createdAt: -1 })
        .limit(6)
        .lean(),
    ]);

    return {
      totalQuizzes,
      liveQuizzes,
      scheduledQuizzes,
      completedQuizzes,
      totalQuestions,
      approvedQuestions,
      pendingQuestions: Math.max(0, totalQuestions - approvedQuestions),
      totalAttempts,
      recentQuizzes,
    };
  }

  // ---------------------------------------------------------------------------
  // Private Helpers
  // ---------------------------------------------------------------------------

  private async calculateProgrammeQuestionCount(quiz: Quiz, rounds: QuizRound[]) {
    let total = 0;
    for (const round of rounds) {
      let availableCount = quiz.questions.length;
      if (round.questionQuizId) {
        const source = await this.quizModel.findById(round.questionQuizId).select('questions').lean();
        if (!source) throw new NotFoundException(`Question set for round "${round.name}" was not found`);
        availableCount = round.questionIds?.length ? round.questionIds.length : source.questions?.length ?? 0;
      } else if (round.questionIds?.length) {
        availableCount = round.questionIds.length;
      }
      total += round.questionCount > 0 ? Math.min(round.questionCount, availableCount) : availableCount;
    }
    return total;
  }

  private async calculateProgrammeMaxMarks(quiz: Quiz, rounds: QuizRound[]) {
    let total = 0;
    for (const round of rounds) {
      let availableCount = quiz.questions.length;
      if (round.questionQuizId) {
        const source = await this.quizModel.findById(round.questionQuizId).select('questions').lean();
        if (!source) throw new NotFoundException(`Question set for round "${round.name}" was not found`);
        availableCount = round.questionIds?.length ? round.questionIds.length : source.questions?.length ?? 0;
      } else if (round.questionIds?.length) {
        availableCount = round.questionIds.length;
      }
      const count = round.questionCount > 0 ? Math.min(round.questionCount, availableCount) : availableCount;
      total += count * ((round.correctPoints ?? quiz.correctPoints ?? 10) + (round.timeBonusPoints ?? 0));
    }
    return total || quiz.totalMarks;
  }

  /**
   * Activates the question bank and scoring rules configured for one round.
   * Questions are copied into the programme snapshot so live delivery, answer
   * evaluation and result analytics all use the same immutable question set.
   */
  private async activateRoundQuestionSet(quiz: Quiz, round: QuizRound & { _id: Types.ObjectId }) {
    if (round.questionQuizId) {
      const source = await this.quizModel.findById(round.questionQuizId).select('questions').lean();
      if (!source) throw new NotFoundException('The question set linked to this round no longer exists');
      const available = source.questions ?? [];
      const assigned = round.questionIds?.length
        ? available.filter((question) => round.questionIds.some((questionId) => String(questionId) === String(question.questionId)))
        : available;
      const selected = round.questionCount > 0 ? assigned.slice(0, round.questionCount) : assigned;
      if (!selected.length) throw new BadRequestException(`Round "${round.name}" has no questions in its selected question set`);
      quiz.questions = selected.map((question, index) => ({
        ...question,
        sourceQuestionId: question.questionId,
        // Preserve the source-bank question ID so live answers, scoring, reserves,
        // and audit records all refer to the same stable question identity.
        questionId: question.questionId,
        order: index + 1,
        marks: round.correctPoints ?? question.marks ?? 10,
        negativeMarks: round.negativeMarkingEnabled ? round.wrongPenalty ?? 0 : 0,
        timeLimitSeconds: round.timeLimitSeconds,
      })) as QuizQuestionItem[];
    } else {
      if (round.questionIds?.length) {
        quiz.questions = quiz.questions.filter((question) =>
          round.questionIds.some((questionId) => String(questionId) === String(question.questionId)),
        );
      }
      if (round.questionCount > 0) {
        quiz.questions = quiz.questions.slice(0, round.questionCount);
      }
    }
    if (!quiz.questions.length) throw new BadRequestException(`Round "${round.name}" has no assigned questions`);
    quiz.roundFormat = round.format;
    quiz.questionFormat = round.questionFormat;
    quiz.answerMode = round.answerMode;
    quiz.questionCategoryMode = round.questionCategoryMode;
    quiz.questionCategories = round.questionCategories ?? [];
    quiz.correctPoints = round.correctPoints;
    quiz.passPoints = round.passPoints;
    quiz.maxPassesPerQuestion = round.maxPassesPerQuestion ?? 0;
    quiz.allowPass = round.allowPass;
    quiz.allowSteal = round.allowSteal;
    quiz.rotationType = round.rotationType;
    quiz.negativeMarkingEnabled = round.negativeMarkingEnabled;
    quiz.timeBonusPoints = round.timeBonusPoints ?? 0;
    // Keep programme-level totalMarks stable across rounds; the active round
    // only changes the question snapshot and per-question scoring rules.
    round.status = 'live';
    await this.quizRoundModel.updateOne({ _id: round._id }, { $set: { status: 'live' } });
  }

  private async assertTeacherTimetableAccess(
    userId: string,
    role: UserRole,
    timetableSlot?: CreateQuizDto['timetableSlot'] | Quiz['timetableSlot'],
    classId?: string,
    subjectId?: string,
  ) {
    const { schedules } = await this.academicManagement.findMyTimetables(userId, role);
    if (!schedules.length) {
      throw new ForbiddenException(
        'You do not have a published timetable assignment. Ask an administrator to grant an exception or assign a period.',
      );
    }

    if (timetableSlot) {
      const matched = schedules.some((schedule) => {
        const sClassId = typeof schedule.classId === 'string' ? schedule.classId : schedule.classId._id.toString();
        const sYearId = typeof schedule.academicYearId === 'string' ? schedule.academicYearId : schedule.academicYearId._id.toString();
        return (
          sClassId === timetableSlot.classId &&
          sYearId === timetableSlot.academicYearId &&
          schedule.sessionType === timetableSlot.sessionType &&
          schedule.entries.some((entry) => {
            const ePeriodId = typeof entry.periodId === 'string' ? entry.periodId : entry.periodId._id.toString();
            const eSubjectId = typeof entry.subjectId === 'string' ? entry.subjectId : entry.subjectId._id.toString();
            return (
              ePeriodId === timetableSlot.periodId &&
              eSubjectId === timetableSlot.subjectId &&
              entry.dayOfWeek === timetableSlot.dayOfWeek
            );
          })
        );
      });
      if (!matched) {
        throw new ForbiddenException('You can conduct subject-period quizzes only for your assigned class, subject, and timetable period');
      }
      return;
    }

    if (classId && subjectId) {
      const matched = schedules.some((schedule) => {
        const sClassId = typeof schedule.classId === 'string' ? schedule.classId : schedule.classId._id.toString();
        return (
          sClassId === classId &&
          schedule.entries.some((entry) => {
            const eSubjectId = typeof entry.subjectId === 'string' ? entry.subjectId : entry.subjectId._id.toString();
            return eSubjectId === subjectId;
          })
        );
      });
      if (!matched) {
        throw new ForbiddenException('Selected class and subject are not in your assigned timetable');
      }
      return;
    }

    throw new BadRequestException('Select one of your assigned timetable periods for a subject-wise classroom quiz');
  }

  private async buildQuizQuestions(
    schoolId: string,
    userId: string,
    configs?: QuizQuestionConfigDto[],
    autoPick?: AutoPickQuestionsDto,
    gkOnly = false,
    allowedCategories: QuestionCategory[] = [],
    allowedQuestionTypes: QuestionType[] = [],
    allowedTeacherQuestionScope?: Array<{ subject: string; classLevel: string }>,
    allowedQuestionTopics: string[] = [],
  ): Promise<QuizQuestionItem[]> {
    const items: QuizQuestionItem[] = [];

    if (configs?.length) {
      const ids = configs.map((c) => new Types.ObjectId(c.questionId));
      const questionFilter: Record<string, unknown> = {
        _id: { $in: ids },
        schoolId: new Types.ObjectId(schoolId),
        ...(gkOnly ? { isApproved: true } : {}),
        ...(allowedCategories.length ? { category: { $in: allowedCategories } } : {}),
        ...(allowedQuestionTypes.length ? { type: { $in: allowedQuestionTypes } } : {}),
        ...(allowedQuestionTopics.length ? { topic: { $in: allowedQuestionTopics } } : {}),
      };
      const eligibilityFilters: Record<string, unknown>[] = [];
      if (allowedTeacherQuestionScope) {
        if (!allowedTeacherQuestionScope.length) {
          throw new ForbiddenException('No active subject/class assignments are available for this teacher');
        }
        eligibilityFilters.push({
          $or: allowedTeacherQuestionScope.map((item) => ({
            subject: item.subject,
            classLevel: item.classLevel,
          })),
        });
      }
      if (eligibilityFilters.length) questionFilter.$and = eligibilityFilters;
      const docs = await this.questionModel.find(questionFilter as never).lean();
      const docMap = new Map(docs.map((d) => [String(d._id), d]));

      configs.forEach((cfg, idx) => {
        const q = docMap.get(cfg.questionId);
        if (!q) {
          throw new NotFoundException(
            gkOnly
              ? `Question ${cfg.questionId} is not an eligible approved academic question in this school bank`
              : `Question ${cfg.questionId} not found in school bank`,
          );
        }
        if (q.visibility === 'private' && String(q.createdBy) !== userId) {
          throw new ForbiddenException('Cannot use another teacher’s private question');
        }
        items.push({
          questionId: q._id,
          order: idx + 1,
          marks: cfg.marks ?? q.marks ?? 1,
          negativeMarks: cfg.negativeMarks ?? q.negativeMarks ?? 0,
          timeLimitSeconds: cfg.timeLimitSeconds ?? q.timeLimitSeconds,
          text: q.text,
          type: q.type,
          options: q.options ?? [],
          correctAnswer: q.correctAnswer,
          explanation: q.explanation,
          mediaUrl: q.mediaUrl,
          mediaType: q.mediaType,
          subject: q.subject,
          category: q.category,
          topic: q.topic,
          curriculumUnitTitle: q.curriculumUnitTitle,
          curriculumChapterTitle: q.curriculumChapterTitle,
          curriculumLessonTitle: q.curriculumLessonTitle,
          curriculumTopicTitle: q.curriculumTopicTitle,
          compatibleRoundFormats: q.compatibleRoundFormats ?? [],
          difficulty: q.difficulty,
        });
      });
    } else if (autoPick) {
      const filter: Record<string, unknown> = {
        schoolId: new Types.ObjectId(schoolId),
        $or: [{ isApproved: true }],
        ...(autoPick.excludeQuestionIds?.length
          ? { _id: { $nin: autoPick.excludeQuestionIds.map((id) => new Types.ObjectId(id)) } }
          : {}),
      };
      if (autoPick.includeEventSpecific && autoPick.eventId) {
        (filter.$or as Record<string, unknown>[]).push({
          visibility: 'event_specific',
          eventId: new Types.ObjectId(autoPick.eventId),
        });
      }
      // GK Growth must never bypass approval, including event-specific questions.
      if (gkOnly) filter.isApproved = true;
      if (autoPick.subject) filter.subject = autoPick.subject;
      if (autoPick.classLevel) filter.classLevel = autoPick.classLevel;
      if (allowedTeacherQuestionScope) {
        if (!allowedTeacherQuestionScope.length) {
          throw new ForbiddenException('No active subject/class assignments are available for this teacher');
        }
        filter.$and = [{
          $or: allowedTeacherQuestionScope.map((item) => ({
            subject: item.subject,
            classLevel: item.classLevel,
          })),
        }];
      }
      if (autoPick.difficulty && autoPick.difficulty !== 'mixed') filter.difficulty = autoPick.difficulty;
      if (autoPick.types?.length) filter.type = { $in: autoPick.types };
      if (autoPick.categories?.length) filter.category = { $in: autoPick.categories };
      else if (autoPick.category) filter.category = autoPick.category;
      if (autoPick.topics?.length) filter.topic = { $in: autoPick.topics };
      if (autoPick.curriculumUnits?.length) filter.curriculumUnitTitle = { $in: autoPick.curriculumUnits };
      if (autoPick.curriculumChapters?.length) filter.curriculumChapterTitle = { $in: autoPick.curriculumChapters };
      if (autoPick.curriculumLessons?.length) filter.curriculumLessonTitle = { $in: autoPick.curriculumLessons };
      if (autoPick.roundFormat) {
        const roundCompatibility = { $or: [
          { compatibleRoundFormats: { $exists: false } },
          { compatibleRoundFormats: { $size: 0 } },
          { compatibleRoundFormats: autoPick.roundFormat },
        ] };
        const existingAnd = Array.isArray(filter.$and) ? filter.$and as Record<string, unknown>[] : [];
        filter.$and = [...existingAnd, roundCompatibility];
      }

      const candidates = await this.questionModel.find(filter).limit(autoPick.count * 3).lean();
      if (candidates.length < autoPick.count) {
        throw new BadRequestException(
          `Only ${candidates.length} eligible approved questions match these filters; ${autoPick.count} requested`,
        );
      }
      for (let i = candidates.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
      }
      candidates.slice(0, autoPick.count).forEach((q, idx) => {
        items.push({
          questionId: q._id,
          order: idx + 1,
          marks: q.marks ?? 1,
          negativeMarks: q.negativeMarks ?? 0,
          timeLimitSeconds: q.timeLimitSeconds,
          text: q.text,
          type: q.type,
          options: q.options ?? [],
          correctAnswer: q.correctAnswer,
          explanation: q.explanation,
          mediaUrl: q.mediaUrl,
          mediaType: q.mediaType,
          subject: q.subject,
          category: q.category,
          topic: q.topic,
          curriculumUnitTitle: q.curriculumUnitTitle,
          curriculumChapterTitle: q.curriculumChapterTitle,
          curriculumLessonTitle: q.curriculumLessonTitle,
          curriculumTopicTitle: q.curriculumTopicTitle,
          compatibleRoundFormats: q.compatibleRoundFormats ?? [],
          difficulty: q.difficulty,
        });
      });
    }

    return items;
  }

  private async buildSharedAcademicQuizQuestions(
    configs?: QuizQuestionConfigDto[],
    autoPick?: AutoPickQuestionsDto,
    questionLimit = 100,
    allowedTypes: QuestionType[] = [],
    allowedCategories: QuestionCategory[] = [],
    allowedTeacherQuestionScope?: Array<{ subject: string; classLevel: string }>,
    allowedQuestionTopics: string[] = [],
  ): Promise<QuizQuestionItem[]> {
    const scopeFilter: Record<string, unknown>[] = [];
    if (allowedTeacherQuestionScope) {
      if (!allowedTeacherQuestionScope.length) {
        throw new ForbiddenException('No active subject/class assignments are available for this teacher');
      }
      scopeFilter.push({
        $or: allowedTeacherQuestionScope.map((item) => ({
          subject: item.subject,
          classLevel: item.classLevel,
        })),
      });
    }

    if (configs?.length) {
      if (autoPick) throw new BadRequestException('Choose manual shared questions or automatic selection, not both');
      if (configs.length > questionLimit) {
        throw new BadRequestException(`This round allows at most ${questionLimit} questions`);
      }
      const filter: Record<string, unknown> = {
        _id: { $in: configs.map((config) => new Types.ObjectId(config.questionId)) },
        status: 'approved',
        ...(allowedTypes.length ? { type: { $in: allowedTypes } } : {}),
        ...(allowedCategories.length ? { category: { $in: allowedCategories } } : {}),
        ...(allowedQuestionTopics.length ? { topic: { $in: allowedQuestionTopics } } : {}),
      };
      if (scopeFilter.length) filter.$and = scopeFilter;
      const docs = await this.sharedQuestionModel.find(filter).lean();
      const byId = new Map(docs.map((question) => [String(question._id), question]));
      return configs.map((config, index) => {
        const question = byId.get(config.questionId);
        if (!question) {
          throw new NotFoundException(`Shared academic question ${config.questionId} was not found or is not approved and eligible`);
        }
        return {
          questionId: question._id,
          source: 'shared_academic',
          order: index + 1,
          marks: config.marks ?? 1,
          negativeMarks: config.negativeMarks ?? 0,
          timeLimitSeconds: config.timeLimitSeconds,
          text: question.text,
          textNepali: question.textNepali,
          type: question.type as QuestionType,
          options: (question.options ?? []).map((option) => ({
            text: option.text,
            textNepali: option.textNepali,
            knowledgeRecordId: option.knowledgeRecordId,
            isCorrect: option.isCorrect,
          })),
          correctAnswer: question.correctAnswer,
          correctAnswerNepali: question.correctAnswerNepali,
          explanation: question.explanation,
          explanationNepali: question.explanationNepali,
          mediaUrl: question.mediaUrl,
          mediaType: question.mediaType,
          presentationType: question.presentationType,
          subject: question.subject,
          category: question.category,
          topic: question.topic,
          curriculumUnitTitle: question.curriculumUnitTitle,
          curriculumChapterTitle: question.curriculumChapterTitle,
          curriculumLessonTitle: question.curriculumLessonTitle,
          curriculumTopicTitle: question.curriculumTopicTitle,
          compatibleRoundFormats: question.compatibleRoundFormats ?? [],
          difficulty: question.difficulty,
        };
      });
    }

    if (!autoPick) return [];
    if (autoPick.count > questionLimit) {
      throw new BadRequestException(`This round allows at most ${questionLimit} questions`);
    }
    const filter: Record<string, unknown> = {
      status: 'approved',
      verificationStatus: 'verified',
      ...(autoPick.excludeQuestionIds?.length
        ? { _id: { $nin: autoPick.excludeQuestionIds.map((id) => new Types.ObjectId(id)) } }
        : {}),
      ...(autoPick.subject ? { subject: autoPick.subject } : {}),
      ...(autoPick.classLevel ? { classLevel: autoPick.classLevel } : {}),
      ...(autoPick.difficulty && autoPick.difficulty !== 'mixed' ? { difficulty: autoPick.difficulty } : {}),
      ...(autoPick.types?.length ? { type: { $in: autoPick.types } } : {}),
      ...(autoPick.categories?.length ? { category: { $in: autoPick.categories } } : {}),
      ...(!autoPick.categories?.length && autoPick.category ? { category: autoPick.category } : {}),
      ...(autoPick.topics?.length ? { topic: { $in: autoPick.topics } } : {}),
      ...(autoPick.curriculumUnits?.length ? { curriculumUnitTitle: { $in: autoPick.curriculumUnits } } : {}),
      ...(autoPick.curriculumChapters?.length ? { curriculumChapterTitle: { $in: autoPick.curriculumChapters } } : {}),
      ...(autoPick.curriculumLessons?.length ? { curriculumLessonTitle: { $in: autoPick.curriculumLessons } } : {}),
      ...(allowedCategories.length && !autoPick.categories?.length && !autoPick.category
        ? { category: { $in: allowedCategories } }
        : {}),
      ...(allowedTypes.length && !autoPick.types?.length ? { type: { $in: allowedTypes } } : {}),
      ...(allowedQuestionTopics.length && !autoPick.topics?.length ? { topic: { $in: allowedQuestionTopics } } : {}),
    };
    if (scopeFilter.length) filter.$and = scopeFilter;
    const candidates = await this.sharedQuestionModel.find(filter).limit(500).lean();
    if (candidates.length < autoPick.count) {
      throw new BadRequestException(
        `Only ${candidates.length} approved shared academic questions match these filters; ${autoPick.count} requested`,
      );
    }
    for (let index = candidates.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(Math.random() * (index + 1));
      [candidates[index], candidates[swapIndex]] = [candidates[swapIndex], candidates[index]];
    }
    return candidates.slice(0, autoPick.count).map((question, index) => ({
      questionId: question._id,
      source: 'shared_academic',
      order: index + 1,
      marks: 1,
      negativeMarks: 0,
      timeLimitSeconds: undefined,
      text: question.text,
      textNepali: question.textNepali,
      type: question.type as QuestionType,
      options: (question.options ?? []).map((option) => ({
        text: option.text,
        textNepali: option.textNepali,
        knowledgeRecordId: option.knowledgeRecordId,
        isCorrect: option.isCorrect,
      })),
      correctAnswer: question.correctAnswer,
      correctAnswerNepali: question.correctAnswerNepali,
      explanation: question.explanation,
      explanationNepali: question.explanationNepali,
      mediaUrl: question.mediaUrl,
      mediaType: question.mediaType,
          presentationType: question.presentationType,
      subject: question.subject,
      category: question.category,
      topic: question.topic,
      curriculumUnitTitle: question.curriculumUnitTitle,
      curriculumLessonTitle: question.curriculumLessonTitle,
      curriculumTopicTitle: question.curriculumTopicTitle,
      compatibleRoundFormats: question.compatibleRoundFormats ?? [],
      difficulty: question.difficulty,
    }));
  }

  private async buildIndependentGkQuizQuestions(
    configs?: QuizQuestionConfigDto[],
    autoPick?: CreateQuizDto['autoPickGk'],
    questionLimit = 100,
    allowedTypes: QuestionType[] = [],
    roundFormat?: string,
  ): Promise<QuizQuestionItem[]> {
    if (configs?.length) {
      if (autoPick) throw new BadRequestException('Choose manual GK questions or automatic GK selection, not both');
      if (configs.length > questionLimit) throw new BadRequestException(`This round allows at most ${questionLimit} questions`);
      const configuredIds = configs.map((config) => config.questionId);
      if (new Set(configuredIds).size !== configuredIds.length) {
        throw new BadRequestException('A round cannot contain the same Independent GK question more than once');
      }
      const ids = configuredIds.map((id) => new Types.ObjectId(id));
      const docs = await this.gkQuestionModel.find({
        _id: { $in: ids },
        scope: 'global',
        status: 'approved',
        verificationStatus: 'verified',
      }).lean();
      const byId = new Map(docs.map((question) => [String(question._id), question]));
      return configs.map((config, index) => {
        const question = byId.get(config.questionId);
        if (!question) {
          throw new NotFoundException(`GK question ${config.questionId} was not found or is not approved in the global bank`);
        }
        const now = new Date();
        if ((question.validFrom && question.validFrom > now) || (question.validUntil && question.validUntil < now)) {
          throw new BadRequestException('This GK question is outside its valid date range');
        }
        if (roundFormat && question.compatibleRoundFormats?.length && !question.compatibleRoundFormats.includes(roundFormat)) {
          throw new BadRequestException(`GK question is not marked compatible with the ${roundFormat} round`);
        }
        if (allowedTypes.length && !allowedTypes.includes(question.type as QuestionType)) {
          throw new BadRequestException('A selected GK question does not match this round question format');
        }
        return {
          questionId: question._id,
          source: 'independent_gk',
          order: index + 1,
          marks: config.marks ?? 1,
          negativeMarks: config.negativeMarks ?? 0,
          timeLimitSeconds: config.timeLimitSeconds,
          text: question.text,
          textNepali: question.textNepali,
          type: question.type as QuestionType,
          options: (question.options ?? []).map((option) => ({
            text: option.text,
            textNepali: option.textNepali,
            knowledgeRecordId: option.knowledgeRecordId,
            isCorrect: option.isCorrect,
          })),
          correctAnswer: question.correctAnswer,
          correctAnswerNepali: question.correctAnswerNepali,
          explanation: question.explanation,
          explanationNepali: question.explanationNepali,
          mediaUrl: question.mediaUrl,
          mediaType: question.mediaType,
          knowledgeRecordIds: question.knowledgeRecordIds ?? [],
          presentationType: question.presentationType,
          compatibleRoundFormats: question.compatibleRoundFormats ?? [],
          subject: 'General Knowledge',
          difficulty: question.difficulty,
        };
      });
    }
    if (!autoPick) return [];
    if (autoPick.count > questionLimit) {
      throw new BadRequestException(`This round allows at most ${questionLimit} questions`);
    }
    const filter: Record<string, unknown> = {
      scope: 'global',
      status: 'approved',
      verificationStatus: 'verified',
      ...(autoPick.excludeQuestionIds?.length
        ? { _id: { $nin: autoPick.excludeQuestionIds.map((id) => new Types.ObjectId(id)) } }
        : {}),
    };
    if (autoPick.categoryIds?.length) {
      filter.categoryId = { $in: autoPick.categoryIds.map((id) => new Types.ObjectId(id)) };
    }
    if (autoPick.subcategoryIds?.length) {
      filter.subcategoryId = { $in: autoPick.subcategoryIds.map((id) => new Types.ObjectId(id)) };
    }
    if (autoPick.subtopicIds?.length) {
      filter.subtopicId = { $in: autoPick.subtopicIds.map((id) => new Types.ObjectId(id)) };
    }
    if (autoPick.difficulty && autoPick.difficulty !== 'mixed') filter.difficulty = autoPick.difficulty;
    const typeFilter = autoPick.types?.length && allowedTypes.length
      ? autoPick.types.filter((type) => allowedTypes.includes(type as QuestionType))
      : autoPick.types?.length
        ? autoPick.types
        : allowedTypes;
    if (autoPick.types?.length && allowedTypes.length && !typeFilter.length) {
      throw new BadRequestException('The selected GK question types do not match this round question format');
    }
    if (typeFilter.length) filter.type = { $in: typeFilter };
    const now = new Date();
    const eligibilityConditions: Record<string, unknown>[] = [
      { $or: [{ validFrom: { $exists: false } }, { validFrom: null }, { validFrom: { $lte: now } }] },
      { $or: [{ validUntil: { $exists: false } }, { validUntil: null }, { validUntil: { $gte: now } }] },
    ];
    if (roundFormat) eligibilityConditions.push({
      $or: [
        { compatibleRoundFormats: { $exists: false } },
        { compatibleRoundFormats: { $size: 0 } },
        { compatibleRoundFormats: roundFormat },
      ],
    });
    filter.$and = eligibilityConditions;
    const candidates = await this.gkQuestionModel.find(filter).limit(500).lean();
    if (candidates.length < autoPick.count) {
      throw new BadRequestException(`Only ${candidates.length} approved Independent GK questions match these filters; ${autoPick.count} requested`);
    }
    for (let index = candidates.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(Math.random() * (index + 1));
      [candidates[index], candidates[swapIndex]] = [candidates[swapIndex], candidates[index]];
    }
    return candidates.slice(0, autoPick.count).map((question, index) => ({
      questionId: question._id,
      source: 'independent_gk',
      order: index + 1,
      marks: 1,
      negativeMarks: 0,
      timeLimitSeconds: undefined,
      text: question.text,
      textNepali: question.textNepali,
      type: question.type as QuestionType,
      options: (question.options ?? []).map((option) => ({
        text: option.text,
        textNepali: option.textNepali,
        knowledgeRecordId: option.knowledgeRecordId,
        isCorrect: option.isCorrect,
      })),
      correctAnswer: question.correctAnswer,
      correctAnswerNepali: question.correctAnswerNepali,
      explanation: question.explanation,
      explanationNepali: question.explanationNepali,
      mediaUrl: question.mediaUrl,
      mediaType: question.mediaType,
      knowledgeRecordIds: question.knowledgeRecordIds ?? [],
          presentationType: question.presentationType,
      compatibleRoundFormats: question.compatibleRoundFormats ?? [],
      subject: 'General Knowledge',
      difficulty: question.difficulty,
    }));
  }

  private questionTypesForFormat(format?: string): QuestionType[] {
    switch (format) {
      case 'mcq': return ['mcq', 'single_choice'];
      case 'single_choice': return ['single_choice', 'mcq'];
      case 'true_false': return ['true_false'];
      case 'fill_blank': return ['fill_blank'];
      case 'short_answer': return ['short_answer'];
      case 'written': return ['short_answer', 'essay'];
      case 'matching': return ['matching'];
      case 'multiple_select': return ['multiple_choice'];
      case 'numerical': return ['numerical'];
      case 'image': return ['image_based'];
      case 'audio': return ['audio_based'];
      case 'video': return ['video_based'];
      default: return [];
    }
  }

  private evaluateAnswer(
    question: QuizQuestionItem,
    rawAnswer: string,
    selectedOptions: string[],
    negativeMarkingEnabled: boolean,
  ): { isCorrect?: boolean; marksAwarded: number } {
    const normalized = rawAnswer.trim().toLowerCase();

    if (question.type === 'short_answer' || question.type === 'essay' || question.type === 'matching') {
      // Exact case-insensitive match awards full marks immediately; otherwise leaves 0 for teacher review
      const acceptedAnswers = [question.correctAnswer, question.correctAnswerNepali].filter(Boolean).map((answer) => answer!.trim().toLowerCase());
      if (normalized && acceptedAnswers.includes(normalized)) {
        return { isCorrect: true, marksAwarded: question.marks };
      }
      return { isCorrect: undefined, marksAwarded: 0 };
    }

    let isCorrect = false;
    if (question.type === 'multiple_choice' && question.options?.length) {
      const expected = question.options
        .filter((o) => o.isCorrect)
        .map((o) => o.text.trim().toLowerCase())
        .sort();
      const given = (selectedOptions.length ? selectedOptions : rawAnswer.split(','))
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean)
        .sort();
      isCorrect =
        expected.length > 0 &&
        expected.length === given.length &&
        expected.every((val, i) => val === given[i]);
    } else if ((question.type === 'mcq' || question.type === 'single_choice' || question.type === 'image_based' || question.type === 'audio_based' || question.type === 'video_based') && question.options?.length) {
      const correctOpts = question.options
        .filter((o) => o.isCorrect)
        .map((o) => o.text.trim().toLowerCase());
      const picked = (selectedOptions[0] ?? rawAnswer).trim().toLowerCase();
      isCorrect = correctOpts.includes(picked) || picked === question.correctAnswer.trim().toLowerCase();
    } else if (question.type === 'numerical') {
      const expectedNum = Number(question.correctAnswer.trim());
      const givenNum = Number(normalized);
      isCorrect = !Number.isNaN(expectedNum) && !Number.isNaN(givenNum) && Math.abs(expectedNum - givenNum) < 1e-4;
    } else {
      // true_false, fill_blank
      const acceptedAnswers = [question.correctAnswer, question.correctAnswerNepali].filter(Boolean).map((answer) => answer!.trim().toLowerCase());
      isCorrect = normalized !== '' && acceptedAnswers.includes(normalized);
    }

    const marksAwarded = isCorrect
      ? question.marks
      : negativeMarkingEnabled && (normalized || selectedOptions.length)
        ? -(question.negativeMarks ?? 0)
        : 0;

    return { isCorrect, marksAwarded };
  }

  private recalculateAttemptTotals(attempt: QuizAttempt, quiz: Quiz) {
    let totalScore = 0;
    let correctCount = 0;
    let wrongCount = 0;

    for (const ans of attempt.answers) {
      totalScore += ans.marksAwarded ?? 0;
      if (ans.isCorrect === true) correctCount += 1;
      else if (ans.isCorrect === false) wrongCount += 1;
    }

    attempt.totalScore = Math.round(totalScore * 100) / 100;
    attempt.maxScore = quiz.totalMarks;
    attempt.correctCount = correctCount;
    attempt.wrongCount = wrongCount;
    attempt.unansweredCount = Math.max(0, (quiz.totalQuestionCount || quiz.questions.length) - attempt.answers.length);
    attempt.percentage = quiz.totalMarks > 0
      ? Math.max(0, Math.round((attempt.totalScore / quiz.totalMarks) * 10000) / 100)
      : 0;
  }

  /**
   * Competition ranking uses an explicit, stable tie-break sequence:
   * total score, correct answers, fewer wrong answers, then submission time.
   * A remaining exact tie shares the same rank (standard competition ranking).
   */
  private async recomputeRanks(quizId: Types.ObjectId) {
    const attempts = await this.attemptModel
      .find({ quizId })
      .sort({
        totalScore: -1,
        correctCount: -1,
        wrongCount: 1,
        submittedAt: 1,
        startedAt: 1,
        _id: 1,
      });
    let currentRank = 0;
    let previousKey = '';
    for (let i = 0; i < attempts.length; i += 1) {
      const attempt = attempts[i];
      const key = [
        Number(attempt.totalScore ?? 0),
        Number(attempt.correctCount ?? 0),
        Number(attempt.wrongCount ?? 0),
        attempt.submittedAt ? new Date(attempt.submittedAt).getTime() : Number.MAX_SAFE_INTEGER,
        attempt.startedAt ? new Date(attempt.startedAt).getTime() : Number.MAX_SAFE_INTEGER,
      ].join(':');
      if (i === 0 || key !== previousKey) currentRank = i + 1;
      previousKey = key;
      attempt.rank = currentRank;
      await attempt.save();
    }
  }

  private async syncScoresToEvent(quiz: Quiz & { _id: Types.ObjectId }) {
    const event = await this.eventModel.findById(quiz.eventId);
    if (!event) return;
    const attempts = await this.attemptModel.find({ quizId: quiz._id }).lean();
    const isWrittenSelectionQuiz = String(event.selectionQuizId || '') === String(quiz._id);

    for (const attempt of attempts) {
      if (isWrittenSelectionQuiz) {
        // Written qualification marks must populate the selection fields used
        // by ranking/qualification, never the final-round score field.
        // Match only by the registered student ID; name matching can assign
        // one learner's marks to another learner with the same name.
        if (!attempt.studentId) continue;
        const match = event.participants.find(
          (participant) => String(participant.studentId || '') === String(attempt.studentId),
        );
        if (!match) continue;
        const quizMaximum = Number(quiz.totalMarks ?? 0);
        const eventMaximum = Number(event.selectionTotalMarks ?? quizMaximum);
        const rawScore = Number(attempt.totalScore ?? 0);
        const normalizedScore = quizMaximum > 0
          ? (rawScore / quizMaximum) * eventMaximum
          : rawScore;
        match.selectionScore = Math.max(0, Math.min(eventMaximum || normalizedScore, Math.round(normalizedScore)));
        match.selectionScoreRecorded = true;
        continue;
      }

      const match = event.participants.find((participant) =>
        (attempt.studentId && String(participant.studentId || '') === String(attempt.studentId)) ||
        (attempt.houseId && String(participant.houseId || '') === String(attempt.houseId)) ||
        participant.name.toLowerCase() === attempt.participantName.toLowerCase(),
      );
      if (match) {
        match.score = Math.max(0, Math.round(attempt.totalScore));
      }
    }
    await event.save();
  }

  private redactQuizAnswers<T extends { status?: string; questions?: QuizQuestionItem[] }>(quiz: T) {
    if (quiz.status === 'completed') return quiz;
    return {
      ...quiz,
      questions: (quiz.questions ?? []).map((q) => ({
        ...q,
        correctAnswer: '',
        correctAnswerNepali: '',
        explanation: undefined,
        options: q.options?.map((o) => ({ text: o.text, textNepali: o.textNepali })),
      })),
    };
  }

  private assertCanManageQuiz(quiz: Quiz, userId: string, role: UserRole) {
    // Subject-period and GK Growth quizzes are controlled only by the teacher
    // who created them; academic/admin roles cannot start or operate them.
    if (quiz.programmeType === 'subject_classroom') {
      if (role !== UserRole.TEACHER || String(quiz.createdBy) !== userId) {
        throw new ForbiddenException('Only the assigned teacher who created this subject-period quiz can manage it');
      }
      return;
    }
    if ((ACADEMIC_STAFF_ROLES as readonly UserRole[]).includes(role)) return;
    if (role === UserRole.ECA_COORDINATOR || role === UserRole.QUIZ_CLUB_COACH || role === UserRole.QUIZ_COORDINATOR || role === UserRole.QUIZ_ORGANIZER || role === UserRole.HOUSE_COORDINATOR) return;
    if (String(quiz.createdBy) === userId) return;
    if (quiz.organizerIds?.some((id) => String(id) === userId)) return;
    if ((TEACHING_STAFF_ROLES as readonly UserRole[]).includes(role) && String(quiz.createdBy) === userId) return;
    throw new ForbiddenException('You do not have permission to manage this quiz');
  }

  private async findDoc(id: string) {
    const quizQuery = this.quizModel.findById(this.objectId(id, 'quiz'));
    const quiz = await (typeof quizQuery.select === 'function'
      ? quizQuery.select('+accessPinHash')
      : quizQuery);
    if (!quiz) throw new NotFoundException('Quiz not found');

    // Backward compatibility for quiz records created before title and
    // participationMode became required schema fields.
    const legacyQuiz = quiz as typeof quiz & { name?: string };
    if (!legacyQuiz.title?.trim()) {
      legacyQuiz.title = legacyQuiz.name?.trim()
        || legacyQuiz.subject?.trim()
        || 'Untitled Quiz';
    }
    if (!legacyQuiz.participationMode) {
      legacyQuiz.participationMode = legacyQuiz.programmeType === 'class_house'
        ? 'house'
        : 'individual';
    }
    return legacyQuiz;
  }

  private objectId(value: string, label: string) {
    if (!isValidObjectId(value)) throw new BadRequestException(`Invalid ${label} ID`);
    return new Types.ObjectId(value);
  }
}
