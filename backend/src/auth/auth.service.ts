
import {
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';

import { createHash } from 'crypto';
import * as bcrypt from 'bcryptjs';

import { UsersService } from '../users/users.service.js';
import { LoginDto } from './dto/login.dto.js';

interface RefreshPayload {
  sub: string;
  email?: string;
  username?: string;
  role: string;
  tokenType: 'refresh';
}

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  private hashToken(token: string): string {
    return createHash('sha256')
      .update(token)
      .digest('hex');
  }

  private async generateTokens(
    user: {
      _id: { toString(): string };
      email?: string;
      username?: string;
      role: string;
    },
  ) {
    const payload = {
      sub: user._id.toString(),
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
    const user =
      await this.usersService.findByIdentifierForAuth(
        dto.identifier,
      );

    if (!user || !user.isActive) {
      throw new UnauthorizedException(
        'Invalid username/email or password',
      );
    }

    const passwordMatches = await bcrypt.compare(
      dto.password,
      user.passwordHash,
    );

    if (!passwordMatches) {
      throw new UnauthorizedException(
        'Invalid username/email or password',
      );
    }

    const tokens = await this.generateTokens(user);

    return {
      message: 'Login successful',
      ...tokens,
      mustChangePassword: user.mustChangePassword,
      user: {
        id: user._id.toString(),
        email: user.email,
        username: user.username,
        role: user.role,
        mustChangePassword: user.mustChangePassword,
      },
    };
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

    const user = await this.usersService.findByIdForAuth(
      payload.sub,
    );

    if (
      !user ||
      !user.isActive ||
      !user.refreshTokenHash
    ) {
      throw new UnauthorizedException(
        'Refresh token is no longer valid',
      );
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
