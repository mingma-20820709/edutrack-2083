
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

    const created = await withSchoolId(school._id.toString(), async () => {
      const existingAdmin = await userModel.findOne({
        role: UserRole.ADMIN,
      });

      if (existingAdmin) return false;

      const existingEmail = await userModel.findOne({ email });
      if (existingEmail) {
        throw new Error('This email already belongs to another user.');
      }

      const existingUsername = await userModel.findOne({ username });
      if (existingUsername) {
        throw new Error('This username is already taken.');
      }

      const passwordHash = await bcrypt.hash(password, 12);
      await userModel.create({
        email,
        username,
        displayName: username,
        passwordHash,
        role: UserRole.ADMIN,
        isActive: true,
        isEmailVerified: true,
      });
      return true;
    });

    if (!created) {
      console.log(`An administrator already exists in ${school.code}. No account created.`);
      return;
    }

    console.log(`Initial administrator created for school code ${school.code}.`);
  } finally {
    await app.close();
  }
}

seedAdmin().catch((error: unknown) => {
  console.error('Admin seed failed:', error);
  process.exitCode = 1;
});
