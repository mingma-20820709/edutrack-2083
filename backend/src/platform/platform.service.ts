import {
  BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { ConfigService } from '@nestjs/config';
import { Model, Types } from 'mongoose';
import { createHmac, randomBytes } from 'node:crypto';
import { School } from '../schools/schemas/school.schema.js';
import { User, UserRole } from '../users/schemas/user.schema.js';
import { withSchoolId } from '../schools/school-context.js';
import { PasswordResetToken } from '../auth/schemas/password-reset-token.schema.js';
import { PasswordRecoveryChannel } from '../auth/dto/request-password-reset.dto.js';
import { PlatformAuditLog } from './schemas/platform-audit-log.schema.js';
import {
  CredentialRequest, CredentialRequestStatus, CredentialRequestType,
} from './schemas/credential-request.schema.js';

interface SchoolListQuery {
  search?: string;
  status?: 'active' | 'inactive';
  page?: string;
  limit?: string;
}

@Injectable()
export class PlatformService {
  constructor(
    @InjectModel(School.name) private readonly schoolModel: Model<School>,
    @InjectModel(User.name) private readonly userModel: Model<User>,
    @InjectModel(CredentialRequest.name) private readonly requestModel: Model<CredentialRequest>,
    @InjectModel(PasswordResetToken.name) private readonly passwordResetModel: Model<PasswordResetToken>,
    @InjectModel(PlatformAuditLog.name) private readonly auditLogModel: Model<PlatformAuditLog>,
    private readonly configService: ConfigService,
  ) {}

  async getSummary() {
    // EDUTRACK is a valid tenant school code in existing deployments. Do not
    // exclude it by code; exclude platform-admin accounts from tenant user totals.
    const [schoolRows, totalUsers, totalStudents, totalTeachers, pendingCredentialRequests] = await Promise.all([
      this.schoolModel.find({}).select('_id isActive createdAt').lean().exec(),
      this.userModel.collection.countDocuments({ role: { $ne: UserRole.PLATFORM_ADMIN } }),
      this.userModel.db.collection('students').countDocuments({}),
      this.userModel.collection.countDocuments({ role: UserRole.TEACHER }),
      this.requestModel.countDocuments({ status: CredentialRequestStatus.PENDING }).exec(),
    ]);
    const schoolIds = schoolRows.map((school) => school._id);
    const totalSchools = schoolRows.length;
    const activeSchools = schoolRows.filter((school) => school.isActive).length;
    const monthlyGrowth = Array.from({ length: 12 }, (_, index) => {
      const date = new Date();
      date.setDate(1);
      date.setMonth(date.getMonth() - (11 - index));
      const year = date.getFullYear();
      const month = date.getMonth();
      const count = schoolRows.filter((school) => {
        const created = school.createdAt ? new Date(school.createdAt) : null;
        return created && created.getFullYear() === year && created.getMonth() === month;
      }).length;
      return { month: date.toLocaleString('en', { month: 'short' }), year, count };
    });
    return {
      schools: { total: totalSchools, active: activeSchools, inactive: totalSchools - activeSchools },
      students: { total: totalStudents },
      teachers: { total: totalTeachers },
      users: { total: totalUsers },
      monthlyGrowth,
      revenue: { monthlyRecurring: null, currency: 'NPR', available: false },
      credentialRequests: { pending: pendingCredentialRequests },
      generatedAt: new Date().toISOString(),
    };
  }

  async listSchools(query: SchoolListQuery) {
    const page = Math.max(Number.parseInt(query.page ?? '1', 10) || 1, 1);
    const limit = Math.min(Math.max(Number.parseInt(query.limit ?? '20', 10) || 20, 1), 100);
    const filter: Record<string, unknown> = {};
    if (query.status === 'active') filter.isActive = true;
    if (query.status === 'inactive') filter.isActive = false;
    if (query.search?.trim()) {
      const escaped = query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\$&');
      filter.$or = [
        { name: { $regex: escaped, $options: 'i' } },
        { code: { $regex: escaped, $options: 'i' } },
        { contactEmail: { $regex: escaped, $options: 'i' } },
        { contactPhone: { $regex: escaped, $options: 'i' } },
      ];
    }
    const skip = (page - 1) * limit;
    const [schools, total] = await Promise.all([
      this.schoolModel.find(filter).sort({ createdAt: -1, _id: -1 }).skip(skip).limit(limit).lean().exec(),
      this.schoolModel.countDocuments(filter).exec(),
    ]);
    const data = await Promise.all(schools.map(async (school) => {
      const schoolId = new Types.ObjectId(String(school._id));
      const [userCount, studentCount, teacherCount] = await Promise.all([
        this.userModel.collection.countDocuments({ schoolId, role: { $ne: UserRole.PLATFORM_ADMIN } }),
        this.userModel.db.collection('students').countDocuments({ schoolId }),
        this.userModel.collection.countDocuments({ schoolId, role: UserRole.TEACHER }),
      ]);
      return {
        _id: String(school._id), name: school.name, code: school.code,
        contactEmail: school.contactEmail, contactPhone: school.contactPhone,
        administratorId: school.administratorId ? String(school.administratorId) : null,
        isActive: school.isActive, createdAt: school.createdAt, studentCount, teacherCount,
        updatedAt: school.updatedAt, userCount,
      };
    }));
    return {
      data,
      pagination: {
        total, page, limit, totalPages: Math.ceil(total / limit),
        hasNextPage: skip + data.length < total, hasPreviousPage: page > 1,
      },
    };
  }


  async getSchoolDetail(schoolId: string) {
    if (!Types.ObjectId.isValid(schoolId)) throw new BadRequestException('Invalid school ID');
    const school = await this.schoolModel.findById(schoolId).lean().exec();
    if (!school) throw new NotFoundException('School not found');
    const id = new Types.ObjectId(schoolId);
    const [userCount, activeUserCount, admin] = await Promise.all([
      this.userModel.collection.countDocuments({ schoolId: id }),
      this.userModel.collection.countDocuments({ schoolId: id, isActive: true }),
      school.administratorId
        ? withSchoolId(schoolId, () => this.userModel.findById(school.administratorId)
            .select('email username displayName phoneNumber role isActive lastLogin')
            .lean().exec())
        : Promise.resolve(null),
    ]);
    return {
      school: {
        id: String(school._id), name: school.name, code: school.code,
        contactEmail: school.contactEmail, contactPhone: school.contactPhone,
        isActive: school.isActive, administratorId: school.administratorId ? String(school.administratorId) : null,
        createdAt: school.createdAt, updatedAt: school.updatedAt,
      },
      users: { total: userCount, active: activeUserCount, inactive: userCount - activeUserCount },
      administrator: admin ? {
        id: String(admin._id), email: admin.email, username: admin.username,
        displayName: admin.displayName, phoneNumber: admin.phoneNumber,
        isActive: admin.isActive, lastLogin: admin.lastLogin,
      } : null,
    };
  }

  async updateSchoolStatus(schoolId: string, actorId: string, isActive: boolean) {
    if (!Types.ObjectId.isValid(schoolId) || !Types.ObjectId.isValid(actorId)) {
      throw new BadRequestException('Invalid school or administrator ID');
    }
    const school = await this.schoolModel.findById(schoolId).exec();
    if (!school) throw new NotFoundException('School not found');
    if (school.code === 'EDUTRACK' && !isActive) {
      throw new BadRequestException('The EduTrack system school cannot be suspended');
    }
    if (school.isActive === isActive) {
      return { message: `School is already ${isActive ? 'active' : 'inactive'}`, isActive };
    }
    const previousStatus = school.isActive;
    school.isActive = isActive;
    await school.save();
    if (!isActive) {
      // Force a fresh login after a suspended school is later reactivated.
      await this.userModel.collection.updateMany(
        { schoolId: school._id },
        { $unset: { refreshTokenHash: 1 } },
      );
    }
    await this.auditLogModel.create({
      actorId: new Types.ObjectId(actorId),
      targetSchoolId: school._id,
      action: isActive ? 'school.activated' : 'school.suspended',
      summary: `${school.name} status changed from ${previousStatus ? 'active' : 'inactive'} to ${isActive ? 'active' : 'inactive'}`,
      metadata: { previousStatus, newStatus: isActive, schoolCode: school.code },
    });
    return { message: `School ${isActive ? 'activated' : 'suspended'} successfully`, isActive };
  }

  async createCredentialRequest(
    schoolId: string,
    userId: string,
    input: { requestType: CredentialRequestType; reason: string; proposedValue?: string },
  ) {
    if (!Types.ObjectId.isValid(schoolId) || !Types.ObjectId.isValid(userId)) {
      throw new BadRequestException('Invalid school or account identity');
    }
    const school = await this.schoolModel.findOne({ _id: schoolId, isActive: true }).lean().exec();
    if (!school) throw new NotFoundException('Active school not found');
    if (!school.administratorId || school.administratorId.toString() !== userId) {
      throw new ForbiddenException('Only the registered primary school administrator can submit credential requests');
    }
    return withSchoolId(schoolId, async () => {
      const user = await this.userModel.findById(userId).exec();
      if (!user || user.role !== UserRole.ADMIN || !user.isActive) {
        throw new BadRequestException('Only the active school administrator can submit credential requests');
      }
      if (input.requestType !== CredentialRequestType.PASSWORD_RESET && !input.proposedValue?.trim()) {
        throw new BadRequestException('A proposed new email or username is required');
      }
      const pending = await this.requestModel.findOne({
        schoolId, requestedBy: userId, status: CredentialRequestStatus.PENDING,
        requestType: input.requestType,
      }).lean().exec();
      if (pending) throw new ConflictException('A request of this type is already pending');
      const proposedValue = input.proposedValue?.trim().toLowerCase();
      if (input.requestType === CredentialRequestType.EMAIL_CHANGE && proposedValue) {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(proposedValue)) {
          throw new BadRequestException('Enter a valid email address');
        }
      }
      if (input.requestType === CredentialRequestType.USERNAME_CHANGE && proposedValue && !/^[a-z0-9._-]{3,30}$/.test(proposedValue)) {
        throw new BadRequestException('Username must be 3–30 characters using letters, numbers, dots, underscores or hyphens');
      }
      const created = await this.requestModel.create({
        schoolId, requestedBy: userId, requestType: input.requestType,
        reason: input.reason.trim(), proposedValue,
        status: CredentialRequestStatus.PENDING,
      });
      await this.auditLogModel.create({
        actorId: new Types.ObjectId(userId),
        targetSchoolId: new Types.ObjectId(schoolId),
        action: 'credential_request.submitted',
        summary: 'School administrator submitted a credential change request',
        metadata: { requestId: String(created._id), requestType: input.requestType },
      });
      return created;
    });
  }


  async listMyCredentialRequests(schoolId: string, userId: string) {
    return this.requestModel.find({ schoolId, requestedBy: userId })
      .sort({ createdAt: -1 }).limit(50).lean().exec();
  }

  async listCredentialRequests(status?: CredentialRequestStatus) {
    const filter = status ? { status } : {};
    const requests = await this.requestModel.find(filter).sort({ createdAt: -1 }).limit(100).lean().exec();
    return Promise.all(requests.map(async (request) => {
      const [school, requester] = await Promise.all([
        this.schoolModel.findById(request.schoolId).lean().exec(),
        withSchoolId(request.schoolId.toString(), () =>
          this.userModel.findById(request.requestedBy).select('email username displayName role').lean().exec()),
      ]);
      return {
        id: String(request._id), schoolId: String(request.schoolId),
        schoolName: school?.name ?? 'Unknown school', schoolCode: school?.code ?? '',
        requester: requester ? {
          id: String(requester._id), name: requester.displayName,
          email: requester.email, username: requester.username,
        } : null,
        requestType: request.requestType, reason: request.reason,
        proposedValue: request.proposedValue, status: request.status,
        createdAt: request.createdAt, reviewedAt: request.reviewedAt,
        reviewNote: request.reviewNote,
      };
    }));
  }

  async reviewCredentialRequest(
    requestId: string,
    reviewerId: string,
    decision: 'approve' | 'reject',
    reviewNote?: string,
  ) {
    if (!Types.ObjectId.isValid(requestId)) throw new BadRequestException('Invalid request ID');
    const request = await this.requestModel.findById(requestId).exec();
    if (!request) throw new NotFoundException('Credential request not found');
    if (request.status !== CredentialRequestStatus.PENDING) {
      throw new ConflictException('This credential request has already been reviewed');
    }
    if (decision === 'reject') {
      request.status = CredentialRequestStatus.REJECTED;
      request.reviewedBy = new Types.ObjectId(reviewerId);
      request.reviewedAt = new Date();
      request.reviewNote = reviewNote?.trim();
      await request.save();
      await this.auditLogModel.create({
        actorId: new Types.ObjectId(reviewerId),
        targetSchoolId: request.schoolId,
        action: 'credential_request.rejected',
        summary: 'Platform administrator rejected a school credential request',
        metadata: { requestId, requestType: request.requestType, reviewNote: request.reviewNote },
      });
      return { message: 'Credential request rejected', requestId };
    }

    const schoolRecord = await this.schoolModel.findById(request.schoolId).lean().exec();
    if (!schoolRecord || !schoolRecord.administratorId || schoolRecord.administratorId.toString() !== request.requestedBy.toString()) {
      throw new ConflictException('The request is no longer associated with the registered school administrator');
    }
    const result = await withSchoolId(request.schoolId.toString(), async () => {
      const user = await this.userModel.findById(request.requestedBy).exec();
      if (!user || user.role !== UserRole.ADMIN || !user.isActive) {
        throw new ConflictException('The requesting school administrator is no longer active');
      }
      if (request.requestType === CredentialRequestType.EMAIL_CHANGE) {
        const email = request.proposedValue?.trim().toLowerCase();
        if (!email) throw new BadRequestException('Requested email is missing');
        const existing = await this.userModel.findOne({ email, _id: { $ne: user._id } }).lean().exec();
        if (existing) throw new ConflictException('That email address is already in use');
        user.email = email;
        user.isEmailVerified = false;
        await user.save();
        return { message: 'School administrator email updated' };
      }
      if (request.requestType === CredentialRequestType.USERNAME_CHANGE) {
        const username = request.proposedValue?.trim().toLowerCase();
        if (!username) throw new BadRequestException('Requested username is missing');
        const existing = await this.userModel.findOne({ username, _id: { $ne: user._id } }).lean().exec();
        if (existing) throw new ConflictException('That username is already in use');
        user.username = username;
        await user.save();
        return { message: 'School administrator username updated' };
      }
      if (request.requestType === CredentialRequestType.PASSWORD_RESET) {
        const rawToken = randomBytes(32).toString('base64url');
        const tokenHash = createHmac('sha256', this.configService.getOrThrow<string>('JWT_SECRET'))
          .update(rawToken).digest('hex');
        const expiresAt = new Date(Date.now() + 30 * 60 * 1000);
        await this.passwordResetModel.deleteMany({ schoolId: request.schoolId, userId: user._id }).exec();
        await this.passwordResetModel.create({
          schoolId: request.schoolId, userId: user._id, tokenHash,
          channel: PasswordRecoveryChannel.EMAIL, expiresAt,
        });
        const frontendUrl = this.configService.get<string>('FRONTEND_URL', 'http://localhost:5173').replace(/\/$/, '');
        return {
          message: 'One-time password reset link issued. Share it securely with the school administrator.',
          resetUrl: `${frontendUrl}/reset-password?token=${encodeURIComponent(rawToken)}`,
          expiresAt,
        };
      }
      throw new BadRequestException('Unsupported credential request type');
    });

    request.status = CredentialRequestStatus.APPROVED;
    request.reviewedBy = new Types.ObjectId(reviewerId);
    request.reviewedAt = new Date();
    request.reviewNote = reviewNote?.trim();
    await request.save();
    await this.auditLogModel.create({
      actorId: new Types.ObjectId(reviewerId),
      targetSchoolId: request.schoolId,
      action: 'credential_request.approved',
      summary: 'Platform administrator approved a school credential request',
      metadata: { requestId, requestType: request.requestType, reviewNote: request.reviewNote },
    });
    return { ...result, requestId };
  }
}
