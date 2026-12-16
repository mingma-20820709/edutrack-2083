
import {
  BadRequestException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';

import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

import { createHash, createHmac, randomBytes, randomInt } from 'node:crypto';
import * as bcrypt from 'bcryptjs';

import { UsersService } from '../users/users.service.js';
import { SchoolsService } from '../schools/schools.service.js';
import { withSchoolId } from '../schools/school-context.js';
import { LoginDto } from './dto/login.dto.js';
import {
  CompletePasswordResetDto,
  PasswordRecoveryChannel,
  RequestPasswordResetDto,
} from './dto/request-password-reset.dto.js';
import { PasswordResetToken } from './schemas/password-reset-token.schema.js';
import { RecoveryDeliveryService } from './recovery-delivery.service.js';

interface RefreshPayload {
  sub: string;
  schoolId: string;
  email?: string;
  username?: string;
  role: string;
  tokenType: 'refresh';
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly schoolsService: SchoolsService,
    private readonly recoveryDelivery: RecoveryDeliveryService,
    @InjectModel(PasswordResetToken.name)
    private readonly passwordResetModel: Model<PasswordResetToken>,
  ) {}

  private hashToken(token: string): string {
    return createHash('sha256')
      .update(token)
      .digest('hex');
  }

  private async generateTokens(
    user: {
      _id: { toString(): string };
      schoolId: { toString(): string };
      email?: string;
      username?: string;
      role: string;
    },
  ) {
    const payload = {
      sub: user._id.toString(),
      schoolId: user.schoolId.toString(),
      email: user.email,
      username: user.username,
      role: user.role,
    };

    const accessToken = await this.jwtService.signAsync(
      payload,
      {
        secret: this.configService.getOrThrow<string>(
          'JWT_SECRET',
        ),
        expiresIn: this.configService.get<string>(
          'JWT_EXPIRES_IN',
          '15m',
        ) as any,
      },
    );

    const refreshToken = await this.jwtService.signAsync(
      {
        ...payload,
        tokenType: 'refresh',
      },
      {
        secret: this.configService.getOrThrow<string>(
          'JWT_REFRESH_SECRET',
        ),
        expiresIn: this.configService.get<string>(
          'JWT_REFRESH_EXPIRES_IN',
          '7d',
        ) as any,
      },
    );

    await this.usersService.setRefreshTokenHash(
      payload.sub,
      this.hashToken(refreshToken),
    );

    return {
      accessToken,
      refreshToken,
      tokenType: 'Bearer',
      expiresIn: this.configService.get<string>(
        'JWT_EXPIRES_IN',
        '15m',
      ),
    };
  }

  async login(dto: LoginDto) {
    const school = await this.schoolsService.findByCode(dto.schoolCode);
    return withSchoolId(school._id.toString(), async () => {
      const user = await this.usersService.findByIdentifierForAuth(
        dto.identifier,
      );

      if (!user || !user.isActive) {
        throw new UnauthorizedException(
          'Invalid school code, username/email, or password',
        );
      }

      const passwordMatches = await bcrypt.compare(
        dto.password,
        user.passwordHash,
      );

      if (!passwordMatches) {
        throw new UnauthorizedException(
          'Invalid school code, username/email, or password',
        );
      }

      const tokens = await this.generateTokens(user);
      return {
        message: 'Login successful',
        ...tokens,
        mustChangePassword: user.mustChangePassword,
        user: {
          id: user._id.toString(),
          schoolId: school._id.toString(),
          schoolCode: school.code,
          email: user.email,
          username: user.username,
          role: user.role,
          mustChangePassword: user.mustChangePassword,
        },
      };
    });
  }

  async refresh(refreshToken: string) {
    let payload: RefreshPayload;

    try {
      payload =
        await this.jwtService.verifyAsync<RefreshPayload>(
          refreshToken,
          {
            secret: this.configService.getOrThrow<string>(
              'JWT_REFRESH_SECRET',
            ),
          },
        );
    } catch {
      throw new UnauthorizedException(
        'Invalid or expired refresh token',
      );
    }

    if (
      !payload.sub ||
      payload.tokenType !== 'refresh'
    ) {
      throw new UnauthorizedException(
        'Invalid refresh token',
      );
    }

    if (!payload.schoolId) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    if (!(await this.schoolsService.isActiveById(payload.schoolId))) {
      throw new UnauthorizedException('The school account is suspended or unavailable');
    }

    return withSchoolId(payload.schoolId, async () => {
      const user = await this.usersService.findByIdForAuth(payload.sub);

      if (!user || !user.isActive || !user.refreshTokenHash) {
        throw new UnauthorizedException('Refresh token is no longer valid');
      }

      const storedHash = user.refreshTokenHash;
      const suppliedHash = this.hashToken(refreshToken);

      if (storedHash !== suppliedHash) {
        throw new UnauthorizedException(
          'Refresh token has already been used or revoked',
        );
      }

      const tokens = await this.generateTokens(user);
      return {
        message: 'Token refreshed successfully',
        ...tokens,
        mustChangePassword: user.mustChangePassword,
      };
    });
  }

  async requestPasswordReset(dto: RequestPasswordResetDto) {
    const school = await this.schoolsService.findByCodeOrNull(dto.schoolCode);
    if (!school) return this.passwordResetRequested();

    return withSchoolId(school._id.toString(), async () => {
      const user = await this.usersService.findForPasswordRecovery(dto.identifier);
      if (!user?.isActive) return this.passwordResetRequested();

      const destination = dto.channel === PasswordRecoveryChannel.EMAIL
        ? user.email
        : user.phoneNumber;
      if (!destination) return this.passwordResetRequested();

      const rawToken = dto.channel === PasswordRecoveryChannel.SMS
        ? randomInt(100000, 1000000).toString()
        : randomBytes(32).toString('base64url');
      const tokenHash = this.hashRecoveryToken(rawToken);
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

      await this.passwordResetModel.deleteMany({
        schoolId: school._id,
        userId: user._id,
      }).exec();
      const resetToken = await this.passwordResetModel.create({
        schoolId: school._id,
        userId: user._id,
        tokenHash,
        channel: dto.channel,
        expiresAt,
      });

      try {
        if (dto.channel === PasswordRecoveryChannel.EMAIL) {
          const frontendUrl = this.configService.get<string>(
            'FRONTEND_URL',
            'http://localhost:5173',
          ).replace(/\/$/, '');
          const resetUrl = `${frontendUrl}/reset-password?token=${encodeURIComponent(rawToken)}`;
          await this.recoveryDelivery.sendEmailResetLink(destination, resetUrl);
        } else {
          await this.recoveryDelivery.sendSmsResetCode(destination, rawToken);
        }
      } catch (error) {
        await this.passwordResetModel.deleteOne({ _id: resetToken._id }).exec();
        this.logger.error(
          `Password recovery delivery failed (${dto.channel})`,
          error instanceof Error ? error.name : 'Unknown delivery error',
        );
      }

      return this.passwordResetRequested();
    });
  }

  async completePasswordReset(dto: CompletePasswordResetDto) {
    const now = new Date();
    const resetToken = await this.passwordResetModel.findOneAndUpdate(
      {
        tokenHash: this.hashRecoveryToken(dto.token),
        expiresAt: { $gt: now },
        usedAt: { $exists: false },
      },
      { $set: { usedAt: now } },
      { new: false },
    ).lean().exec();

    if (!resetToken) {
      throw new BadRequestException('The reset token is invalid or expired');
    }

    await withSchoolId(resetToken.schoolId.toString(), async () => {
      await this.usersService.resetPassword(
        resetToken.userId.toString(),
        dto.newPassword,
        resetToken.channel,
      );
      await this.passwordResetModel.deleteMany({
        schoolId: resetToken.schoolId,
        userId: resetToken.userId,
        _id: { $ne: resetToken._id },
      }).exec();
    });

    return {
      message: 'Password reset successfully. Please sign in again.',
    };
  }

  private hashRecoveryToken(token: string) {
    return createHmac(
      'sha256',
      this.configService.getOrThrow<string>('JWT_SECRET'),
    ).update(token).digest('hex');
  }

  private passwordResetRequested() {
    return {
      message: 'If the details match an active account, recovery instructions have been sent.',
    };
  }

  async logout(userId: string) {
    await this.usersService.clearRefreshTokenHash(userId);

    return {
      message: 'Logout successful',
    };
  }

  async getProfile(userId: string) {
    const user = await this.usersService.findOne(userId);

    if (!user || !user.isActive) {
      throw new UnauthorizedException(
        'User account is unavailable',
      );
    }

    return user;
  }
}
