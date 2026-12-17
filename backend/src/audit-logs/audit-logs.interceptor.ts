import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable, mergeMap } from 'rxjs';
import { AuditLogsService } from './audit-logs.service.js';

interface AuditRequest {
  method: string;
  originalUrl?: string;
  route?: { path?: string };
  params?: Record<string, string>;
  user?: { userId?: string; role?: string };
}

@Injectable()
export class AuditLogsInterceptor implements NestInterceptor {
  constructor(private readonly auditLogsService: AuditLogsService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<AuditRequest>();
    const actorId = request.user?.userId;
    if (!actorId || !['POST', 'PUT', 'PATCH', 'DELETE'].includes(request.method.toUpperCase())) {
      return next.handle();
    }

    const entityId = request.params?.id
      ?? request.params?.linkId
      ?? request.params?.studentId
      ?? request.params?.parentId
      ?? request.params?.classId
      ?? request.params?.assignmentId
      ?? request.params?.responseId
      ?? null;
    const entityType = context.getClass().name.replace(/Controller$/, '') || 'Unknown';
    const route = request.route?.path || request.originalUrl || 'unknown';
    const action = request.method.toUpperCase() + ' ' + route;

    return next.handle().pipe(mergeMap(async (result) => {
      await this.auditLogsService.record({
        actorId,
        actorRole: request.user?.role || 'unknown',
        action,
        entityType,
        entityId,
        route,
        method: request.method,
      });
      return result;
    }));
  }
}
