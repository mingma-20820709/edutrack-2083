import { ConflictException, ForbiddenException } from '@nestjs/common';
import { Types } from 'mongoose';
import type { Model } from 'mongoose';
import { UserRole } from '../users/schemas/user.schema.js';
import { HousesService } from './houses.service.js';
import { House } from './schemas/house.schema.js';
import { HouseRecommendation } from './schemas/house-recommendation.schema.js';
import { CompetitionGroup } from './schemas/competition-group.schema.js';
import { Student, StudentStatus } from '../students/schemas/student.schema.js';
import { SchoolClass } from '../classes/schemas/class.schema.js';
import { User } from '../users/schemas/user.schema.js';
import { QuizEvent } from '../events/schemas/event.schema.js';

describe('HousesService (Recommendations & Competition Groups)', () => {
  const houseModel = { findById: vi.fn(), findOne: vi.fn(), find: vi.fn() };
  const recommendationModel = { findOne: vi.fn(), create: vi.fn(), findById: vi.fn() };
  const groupModel = { create: vi.fn(), findById: vi.fn(), findOne: vi.fn(), find: vi.fn() };
  const studentModel = { findById: vi.fn(), countDocuments: vi.fn(), findOne: vi.fn() };
  const classModel = { findById: vi.fn() };
  const userModel = { findOne: vi.fn() };
  const eventModel = { findById: vi.fn() };

  let service: HousesService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new HousesService(
      houseModel as unknown as Model<House>,
      recommendationModel as unknown as Model<HouseRecommendation>,
      groupModel as unknown as Model<CompetitionGroup>,
      studentModel as unknown as Model<Student>,
      classModel as unknown as Model<SchoolClass>,
      userModel as unknown as Model<User>,
      eventModel as unknown as Model<QuizEvent>,
    );
  });

  it('prevents class teachers from recommending students outside their assigned class', async () => {
    const teacherId = new Types.ObjectId().toString();
    const classId = new Types.ObjectId();
    const studentId = new Types.ObjectId().toString();
    const houseId = new Types.ObjectId().toString();

    studentModel.findById.mockReturnValue({
      lean: vi.fn().mockResolvedValue({
        _id: new Types.ObjectId(studentId),
        status: StudentStatus.ACTIVE,
        currentClassId: classId,
      }),
    });
    houseModel.findById.mockReturnValue({
      lean: vi.fn().mockResolvedValue({ _id: new Types.ObjectId(houseId), name: 'Red House' }),
    });
    classModel.findById.mockReturnValue({
      lean: vi.fn().mockResolvedValue({ _id: classId, classTeacherId: new Types.ObjectId() }),
    });

    await expect(
      service.recommendForHouse({ studentId, houseId }, teacherId, UserRole.TEACHER),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('blocks recommending a student who already belongs to a permanent house', async () => {
    const adminId = new Types.ObjectId().toString();
    const studentId = new Types.ObjectId().toString();
    const houseId = new Types.ObjectId().toString();

    studentModel.findById.mockReturnValue({
      lean: vi.fn().mockResolvedValue({
        _id: new Types.ObjectId(studentId),
        status: StudentStatus.ACTIVE,
        houseId: new Types.ObjectId(),
      }),
    });
    houseModel.findById.mockReturnValue({
      lean: vi.fn().mockResolvedValue({ _id: new Types.ObjectId(houseId), name: 'Blue House' }),
    });

    await expect(
      service.recommendForHouse({ studentId, houseId }, adminId, UserRole.ADMIN),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('ranks competition group applicants and auto-selects up to maxMembers honoring minQualifyingMarks', async () => {
    const groupId = new Types.ObjectId();
    const s1 = new Types.ObjectId();
    const s2 = new Types.ObjectId();
    const s3 = new Types.ObjectId();

    const groupDoc = {
      _id: groupId,
      maxMembers: 2,
      minQualifyingMarks: 10,
      autoSelect: true,
      tieBreakerRule: 'earliest_submission',
      applicants: [
        { studentId: s1, studentName: 'Aarav', appliedAt: new Date(), status: 'applied' },
        { studentId: s2, studentName: 'Bina', appliedAt: new Date(), status: 'applied' },
        { studentId: s3, studentName: 'Chirag', appliedAt: new Date(), status: 'applied' },
      ],
      save: vi.fn().mockImplementation(function (this: unknown) {
        return Promise.resolve(this);
      }),
    };
    groupModel.findById.mockResolvedValue(groupDoc);

    const result = await service.scoreGroupApplicants(groupId.toString(), {
      entries: [
        { studentId: s1.toString(), score: 18, timeTakenSeconds: 120 },
        { studentId: s2.toString(), score: 18, timeTakenSeconds: 90 },
        { studentId: s3.toString(), score: 8, timeTakenSeconds: 60 },
      ],
      runAutoSelect: true,
    });

    const bina = result.applicants.find((a) => String(a.studentId) === s2.toString());
    const aarav = result.applicants.find((a) => String(a.studentId) === s1.toString());
    const chirag = result.applicants.find((a) => String(a.studentId) === s3.toString());

    expect(bina?.rank).toBe(1); // faster submission broke tie
    expect(bina?.status).toBe('selected');
    expect(aarav?.rank).toBe(2);
    expect(aarav?.status).toBe('selected');
    expect(chirag?.rank).toBe(3);
    expect(chirag?.status).toBe('rejected'); // below minQualifyingMarks (10)
  });
});
