import {
  BadRequestException, ConflictException, Injectable, NotFoundException,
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
    private readonly configService: ConfigService,
  ) {}

  async getSummary() {
    const [totalSchools, activeSchools, inactiveSchools, totalUsers, pendingCredentialRequests] = await Promise.all([
      this.schoolModel.countDocuments({}).exec(),
      this.schoolModel.countDocuments({ isActive: true }).exec(),
      this.schoolModel.countDocuments({ isActive: false }).exec(),
      this.userModel.collection.countDocuments({}),
      this.requestModel.countDocuments({ status: CredentialRequestStatus.PENDING }).exec(),
    ]);
    return {
      schools: { total: totalSchools, active: activeSchools, inactive: inactiveSchools },
      users: { total: totalUsers },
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
      const userCount = await this.userModel.collection.countDocuments({ schoolId });
      return {
        _id: String(school._id), name: school.name, code: school.code,
        contactEmail: school.contactEmail, contactPhone: school.contactPhone,
        administratorId: school.administratorId ? String(school.administratorId) : null,
        isActive: school.isActive, createdAt: school.createdAt,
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
      return this.requestModel.create({
        schoolId, requestedBy: userId, requestType: input.requestType,
        reason: input.reason.trim(), proposedValue,
        status: CredentialRequestStatus.PENDING,
      });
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
      return { message: 'Credential request rejected', requestId };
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
    return { ...result, requestId };
  }
}
