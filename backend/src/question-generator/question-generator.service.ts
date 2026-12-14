import {
  BadRequestException, ForbiddenException, Injectable, NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ACADEMIC_STAFF_ROLES, UserRole } from '../users/schemas/user.schema.js';
import { QuestionsService } from '../questions/questions.service.js';
import { Student, StudentStatus } from '../students/schemas/student.schema.js';
import { GenerateForStudentsDto } from './dto/generate-for-students.dto.js';
import { QueryQuestionsDto } from '../questions/dto/query-questions.dto.js';
import { Question, QuestionDifficulty, QuestionStatus } from '../questions/schemas/question.schema.js';
import { GenerateQuestionSetDto } from './dto/generate-question-set.dto.js';
import { GeneratedQuestionSet } from './schemas/generated-question-set.schema.js';

@Injectable()
export class QuestionGeneratorService {
  constructor(
    @InjectModel(GeneratedQuestionSet.name)
    private readonly setModel: Model<GeneratedQuestionSet>,
    private readonly questionsService: QuestionsService,
    @InjectModel(Student.name) private readonly studentModel: Model<Student>,
  ) {}

  async generate(dto: GenerateQuestionSetDto, userId: string, role: UserRole) {
    const counts = dto.difficultyCounts;
    const totalRequested = counts.easy + counts.medium + counts.hard;
    if (totalRequested < 1 || totalRequested > 100) {
      throw new BadRequestException('Request between 1 and 100 questions in total');
    }

    const recentIds = await this.findRecentlyUsedIds(dto.subjectId, dto.avoidRecentDays);
    const selected: Array<{
      questionId: Types.ObjectId;
      questionVersion: number;
      marks: number;
      difficulty: QuestionDifficulty;
    }> = [];

    const requested: Array<[QuestionDifficulty, number]> = [
      [QuestionDifficulty.EASY, counts.easy],
      [QuestionDifficulty.MEDIUM, counts.medium],
      [QuestionDifficulty.HARD, counts.hard],
    ];

    for (const [difficulty, count] of requested) {
      if (!count) continue;
      const query: QueryQuestionsDto = {
        subjectId: dto.subjectId,
        topicId: dto.topicId,
        classId: dto.classId,
        questionType: dto.questionType,
        difficulty,
        status: QuestionStatus.PUBLISHED,
        isRandomizable: true,
        page: 1,
        limit: 100,
      };
      const result = await this.questionsService.findAll(query, userId, role);
      const candidates = (result.data as unknown as Question[])
        .filter((question) => !recentIds.has(String(question._id)));
      this.shuffle(candidates);

      if (candidates.length < count) {
        throw new BadRequestException(
          `Not enough unused ${difficulty} questions. Requested ${count}, available ${candidates.length}. Add more published questions or reduce the recent-repeat window.`,
        );
      }

      selected.push(...candidates.slice(0, count).map((question) => ({
        questionId: new Types.ObjectId(String(question._id)),
        questionVersion: question.version,
        marks: question.marks,
        difficulty: question.difficulty,
      })));
    }

    this.shuffle(selected);
    return this.setModel.create({
      subjectId: new Types.ObjectId(dto.subjectId),
      topicId: dto.topicId ? new Types.ObjectId(dto.topicId) : undefined,
      classId: dto.classId ? new Types.ObjectId(dto.classId) : undefined,
      questionType: dto.questionType,
      difficultyCounts: counts,
      questions: selected,
      status: 'draft',
      createdBy: new Types.ObjectId(userId),
      avoidRecentDays: dto.avoidRecentDays,
    });
  }

  async generateForStudents(dto: GenerateForStudentsDto, userId: string, role: UserRole) {
    if (!dto.classId) {
      throw new BadRequestException('Select a class section when generating individual student sets');
    }
    const uniqueStudentIds = [...new Set(dto.studentIds)];
    const students = await this.studentModel.find({
      _id: { $in: uniqueStudentIds.map((id) => new Types.ObjectId(id)) },
      currentClassId: new Types.ObjectId(dto.classId),
      status: StudentStatus.ACTIVE,
    }).select('_id').lean();
    if (students.length !== uniqueStudentIds.length) {
      throw new BadRequestException('Every selected student must be active and enrolled in the selected class section');
    }

    const counts = dto.difficultyCounts;
    const totalPerStudent = counts.easy + counts.medium + counts.hard;
    if (totalPerStudent < 1 || totalPerStudent > 100) {
      throw new BadRequestException('Request between 1 and 100 questions per student');
    }

    const recentIds = await this.findRecentlyUsedIds(dto.subjectId, dto.avoidRecentDays);
    const selectedByStudent = new Map<string, Array<{
      questionId: Types.ObjectId;
      questionVersion: number;
      marks: number;
      difficulty: QuestionDifficulty;
    }>>();
    for (const studentId of uniqueStudentIds) selectedByStudent.set(studentId, []);

    const requested: Array<[QuestionDifficulty, number]> = [
      [QuestionDifficulty.EASY, counts.easy],
      [QuestionDifficulty.MEDIUM, counts.medium],
      [QuestionDifficulty.HARD, counts.hard],
    ];

    for (const [difficulty, count] of requested) {
      if (!count) continue;
      const candidates: Question[] = [];
      let page = 1;
      let totalPages = 1;
      do {
        const query: QueryQuestionsDto = {
          subjectId: dto.subjectId,
          topicId: dto.topicId,
          classId: dto.classId,
          questionType: dto.questionType,
          difficulty,
          status: QuestionStatus.PUBLISHED,
          isRandomizable: true,
          page,
          limit: 100,
        };
        const result = await this.questionsService.findAll(query, userId, role);
        candidates.push(...(result.data as unknown as Question[]));
        totalPages = result.pagination.totalPages;
        page += 1;
      } while (page <= totalPages);

      const available = candidates.filter((question) => !recentIds.has(String(question._id)));
      this.shuffle(available);
      const required = count * uniqueStudentIds.length;
      if (available.length < required) {
        throw new BadRequestException(
          `Not enough unused ${difficulty} questions to create different sets for all selected students. Required ${required}, available ${available.length}.`,
        );
      }

      uniqueStudentIds.forEach((studentId, studentIndex) => {
        const start = studentIndex * count;
        const studentQuestions = available.slice(start, start + count);
        selectedByStudent.get(studentId)?.push(...studentQuestions.map((question) => ({
          questionId: new Types.ObjectId(String(question._id)),
          questionVersion: question.version,
          marks: question.marks,
          difficulty: question.difficulty,
        })));
      });
    }

    const batchId = new Types.ObjectId();
    const sets = await Promise.all(uniqueStudentIds.map(async (studentId) => {
      const questions = selectedByStudent.get(studentId) ?? [];
      this.shuffle(questions);
      return this.setModel.create({
        subjectId: new Types.ObjectId(dto.subjectId),
        topicId: dto.topicId ? new Types.ObjectId(dto.topicId) : undefined,
        classId: new Types.ObjectId(dto.classId!),
        studentId: new Types.ObjectId(studentId),
        batchId,
        questionType: dto.questionType,
        difficultyCounts: counts,
        questions,
        status: 'draft',
        createdBy: new Types.ObjectId(userId),
        avoidRecentDays: dto.avoidRecentDays,
      });
    }));

    return {
      batchId,
      studentCount: sets.length,
      uniqueQuestionSets: true,
      sets,
    };
  }

  async findOne(id: string, userId: string, role: UserRole) {
    const set = await this.findSet(id);
    this.assertOwnerOrAcademic(set, userId, role);
    await set.populate([
      { path: 'subjectId', select: 'code name' },
      { path: 'topicId', select: 'title nodeType' },
      { path: 'classId', select: 'className section' },
      { path: 'studentId', select: 'firstName middleName lastName admissionNumber' },
      {
        path: 'questions.questionId',
        select: 'questionText questionType questionLatex options difficulty marks version +answerKey +explanation +markingRubric',
      },
    ]);
    return set;
  }

  async replaceQuestion(setId: string, oldQuestionId: string, userId: string, role: UserRole) {
    const set = await this.findSet(setId);
    this.assertOwnerOrAcademic(set, userId, role);
    if (set.status === 'saved') {
      throw new BadRequestException('A saved question set is locked. Create a new draft to make changes.');
    }

    const index = set.questions.findIndex((item) => String(item.questionId) === oldQuestionId);
    if (index < 0) throw new NotFoundException('Question is not part of this set');

    const oldQuestion = await this.questionsService.findOne(oldQuestionId, userId, role);
    const recentIds = await this.findRecentlyUsedIds(String(set.subjectId), set.avoidRecentDays);
    const batchSets = set.batchId
      ? await this.setModel.find({ batchId: set.batchId }).select('questions.questionId').lean()
      : [];
    const batchQuestionIds = batchSets.flatMap((item) =>
      item.questions.map((question) => String(question.questionId)),
    );
    const excluded = new Set([
      ...set.questions.map((item) => String(item.questionId)),
      ...batchQuestionIds,
      ...recentIds,
    ]);

    const query: QueryQuestionsDto = {
      subjectId: String(set.subjectId),
      topicId: set.topicId ? String(set.topicId) : undefined,
      classId: set.classId ? String(set.classId) : undefined,
      questionType: set.questionType,
      difficulty: oldQuestion.difficulty,
      status: QuestionStatus.PUBLISHED,
      isRandomizable: true,
      page: 1,
      limit: 100,
    };
    const result = await this.questionsService.findAll(query, userId, role);
    const candidates = (result.data as unknown as Question[])
      .filter((question) => !excluded.has(String(question._id)));
    if (!candidates.length) {
      throw new BadRequestException('No unused replacement question is available at this difficulty');
    }
    this.shuffle(candidates);
    const replacement = candidates[0];

    set.questions[index] = {
      questionId: new Types.ObjectId(String(replacement._id)),
      questionVersion: replacement.version,
      marks: replacement.marks,
      difficulty: replacement.difficulty,
    } as never;
    return set.save();
  }

  async save(id: string, userId: string, role: UserRole) {
    const set = await this.findSet(id);
    this.assertOwnerOrAcademic(set, userId, role);
    if (!set.questions.length) throw new BadRequestException('Cannot save an empty question set');
    set.status = 'saved';
    return set.save();
  }

  private async findRecentlyUsedIds(subjectId: string, days: number) {
    if (!days) return new Set<string>();
    const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    const sets = await this.setModel.find({
      subjectId: new Types.ObjectId(subjectId),
      status: 'saved',
      createdAt: { $gte: cutoff },
    }).select('questions.questionId').lean();
    return new Set(sets.flatMap((set) => set.questions.map((item) => String(item.questionId))));
  }

  private async findSet(id: string) {
    if (!Types.ObjectId.isValid(id)) throw new BadRequestException('Invalid question set ID');
    const set = await this.setModel.findById(id);
    if (!set) throw new NotFoundException('Generated question set not found');
    return set;
  }

  private assertOwnerOrAcademic(set: GeneratedQuestionSet, userId: string, role: UserRole) {
    if (
      String(set.createdBy) !== userId &&
      !(ACADEMIC_STAFF_ROLES as readonly UserRole[]).includes(role)
    ) {
      throw new ForbiddenException('You cannot access this generated question set');
    }
  }

  private shuffle<T>(items: T[]) {
    for (let index = items.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(Math.random() * (index + 1));
      [items[index], items[swapIndex]] = [items[swapIndex], items[index]];
    }
  }
}
