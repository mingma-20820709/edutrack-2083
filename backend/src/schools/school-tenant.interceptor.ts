import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { withSchoolId } from './school-context.js';

interface AuthenticatedRequest {
  user?: {
    schoolId?: string;
  };
}

@Injectable()
export class SchoolTenantInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler) {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const schoolId = request.user?.schoolId;
    if (!schoolId) return next.handle();

    return new Observable((subscriber) =>
      withSchoolId(schoolId, () => next.handle().subscribe(subscriber)),
    );
  }
}
