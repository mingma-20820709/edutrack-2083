import {
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import {
  ALLOW_PASSWORD_CHANGE_KEY,
} from '../decorators/allow-password-change.decorator.js';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private readonly reflector: Reflector) {
    super();
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const authenticated = await super.canActivate(context);

    if (!authenticated) {
      return false;
    }

    const allowPasswordChange = this.reflector.getAllAndOverride<boolean>(
      ALLOW_PASSWORD_CHANGE_KEY,
      [context.getHandler(), context.getClass()],
    );

    const request = context.switchToHttp().getRequest<{
      user?: {
        mustChangePassword?: boolean;
      };
    }>();

    if (
      request.user?.mustChangePassword &&
      !allowPasswordChange
    ) {
      throw new ForbiddenException(
        'You must change your temporary password before accessing this resource',
      );
    }

    return true;
  }
} 