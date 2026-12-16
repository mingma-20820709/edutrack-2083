
import {
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

import { UsersService } from '../../users/users.service.js';
import { SchoolsService } from '../../schools/schools.service.js';
import { withSchoolId } from '../../schools/school-context.js';

export interface JwtPayload {
  sub: string;
  schoolId: string;
  email?: string;
  username?: string;
  role: string;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private readonly configService: ConfigService,
    private readonly usersService: UsersService,
    private readonly schoolsService: SchoolsService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey:
        configService.getOrThrow<string>('JWT_SECRET'),
    });
  }

  async validate(payload: JwtPayload) {
    if (!payload.sub || !payload.schoolId) {
      throw new UnauthorizedException(
        'Invalid authentication token',
      );
    }

    if (!(await this.schoolsService.isActiveById(payload.schoolId))) {
      throw new UnauthorizedException('The school account is suspended or unavailable');
    }

    return withSchoolId(payload.schoolId, async () => {
      const user = await this.usersService.findOne(payload.sub);

      if (!user || !user.isActive) {
        throw new UnauthorizedException(
          'User account is inactive or unavailable',
        );
      }

      return {
        userId: payload.sub,
        schoolId: payload.schoolId,
        email: user.email,
        username: user.username,
        role: user.role,
        mustChangePassword: user.mustChangePassword,
      };
    });
  }
}
