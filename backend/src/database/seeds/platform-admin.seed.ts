import { NestFactory } from '@nestjs/core';
import { getModelToken } from '@nestjs/mongoose';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';
import { AppModule } from '../../app.module.js';
import { User, UserRole } from '../../users/schemas/user.schema.js';
import { School } from '../../schools/schemas/school.schema.js';
import { withSchoolId } from '../../schools/school-context.js';

async function seedPlatformAdmin() {
  const app = await NestFactory.createApplicationContext(AppModule);
  try {
    const config = app.get(ConfigService);
    const userModel = app.get(getModelToken(User.name));
    const schoolModel = app.get(getModelToken(School.name));
    const school = await schoolModel.findOne({ code: 'EDUTRACK', isActive: true }).lean();
    if (!school) throw new Error('Active system school with code EDUTRACK was not found.');

    const email = config.getOrThrow<string>('PLATFORM_ADMIN_EMAIL').trim().toLowerCase();
    const username = config.getOrThrow<string>('PLATFORM_ADMIN_USERNAME').trim().toLowerCase();
    const password = config.getOrThrow<string>('PLATFORM_ADMIN_PASSWORD');
    if (!email || !username || password.length < 12) {
      throw new Error('Set PLATFORM_ADMIN_EMAIL, PLATFORM_ADMIN_USERNAME and a PLATFORM_ADMIN_PASSWORD of at least 12 characters.');
    }

    await withSchoolId(school._id.toString(), async () => {
      const existing = await userModel.findOne({ $or: [{ email }, { username }] });
      if (existing) {
        if (
          existing.role !== UserRole.PLATFORM_ADMIN ||
          existing.schoolId?.toString() !== school._id.toString() ||
          existing.email !== email ||
          existing.username !== username
        ) {
          throw new Error('The configured platform-admin email or username is already assigned to a different account. No changes were made.');
        }
        console.log('Platform administrator account already exists; credentials were not changed.');
        return;
      }

      const passwordHash = await bcrypt.hash(password, 12);
      await userModel.create({
        schoolId: school._id,
        email,
        username,
        displayName: 'EduTrack Platform Administrator',
        passwordHash,
        role: UserRole.PLATFORM_ADMIN,
        isActive: true,
        isEmailVerified: true,
        mustChangePassword: true,
      });
      console.log('Platform administrator account created. Sign in using school code EDUTRACK and change the temporary password.');
    });
  } finally {
    await app.close();
  }
}

seedPlatformAdmin().catch((error: unknown) => {
  console.error('Platform administrator seed failed:', error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
