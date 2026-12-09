
import { NestFactory } from '@nestjs/core';
import { getModelToken } from '@nestjs/mongoose';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';

import { AppModule } from '../../app.module.js';
import { User, UserRole } from '../../users/schemas/user.schema.js';
import { School } from '../../schools/schemas/school.schema.js';
import { withSchoolId } from '../../schools/school-context.js';

async function seedAdmin() {
  const app = await NestFactory.createApplicationContext(AppModule);

  try {
    const config = app.get(ConfigService);

    const userModel = app.get(getModelToken(User.name));
    const schoolModel = app.get(getModelToken(School.name));
    const school = await schoolModel.findOne({ code: 'EDUTRACK' }).lean();
    if (!school) throw new Error('The default EduTrack school is unavailable.');

    const email = config.getOrThrow<string>('ADMIN_EMAIL')
      .toLowerCase()
      .trim();

    const password = config.getOrThrow<string>('ADMIN_PASSWORD');

    const username = config.getOrThrow<string>('ADMIN_USERNAME')
      .trim();

    const administrator = await withSchoolId(school._id.toString(), async () => {
      const existingEmail = await userModel.findOne({ email });
      if (existingEmail) {
        if (
          existingEmail.role !== UserRole.ADMIN ||
          existingEmail.schoolId?.toString() !== school._id.toString()
        ) {
          throw new Error('This email already belongs to another user.');
        }
        return existingEmail;
      }

      const existingUsername = await userModel.findOne({ username });
      if (existingUsername) {
        if (
          existingUsername.role !== UserRole.ADMIN ||
          existingUsername.schoolId?.toString() !== school._id.toString()
        ) {
          throw new Error('This username is already taken.');
        }
        return existingUsername;
      }

      const passwordHash = await bcrypt.hash(password, 12);
      return userModel.create({
        schoolId: school._id,
        email,
        username,
        displayName: username,
        passwordHash,
        role: UserRole.ADMIN,
        isActive: true,
        isEmailVerified: true,
      });
    });

    if (school.administratorId?.toString() !== administrator._id.toString()) {
      await schoolModel.updateOne(
        { _id: school._id },
        { $set: { administratorId: administrator._id } },
      ).exec();
    }

    console.log(`Administrator ${administrator.email} is ready for school code ${school.code}.`);
  } finally {
    await app.close();
  }
}

seedAdmin().catch((error: unknown) => {
  console.error('Admin seed failed:', error);
  process.exitCode = 1;
});
