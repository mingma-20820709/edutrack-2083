import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { School, SchoolSchema } from '../schools/schemas/school.schema.js';
import { User, UserSchema } from '../users/schemas/user.schema.js';
import { PasswordResetToken, PasswordResetTokenSchema } from '../auth/schemas/password-reset-token.schema.js';
import { CredentialRequest, CredentialRequestSchema } from './schemas/credential-request.schema.js';
import { PlatformAuditLog, PlatformAuditLogSchema } from './schemas/platform-audit-log.schema.js';
import { PlatformController } from './platform.controller.js';
import { SchoolCredentialRequestsController } from './school-credential-requests.controller.js';
import { PlatformService } from './platform.service.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: School.name, schema: SchoolSchema },
      { name: User.name, schema: UserSchema },
      { name: PasswordResetToken.name, schema: PasswordResetTokenSchema },
      { name: CredentialRequest.name, schema: CredentialRequestSchema },
      { name: PlatformAuditLog.name, schema: PlatformAuditLogSchema },
    ]),
  ],
  controllers: [PlatformController, SchoolCredentialRequestsController],
  providers: [PlatformService, JwtAuthGuard, RolesGuard],
})
export class PlatformModule {}
