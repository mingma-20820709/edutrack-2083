import { NestFactory } from '@nestjs/core';
import { getConnectionToken, getModelToken } from '@nestjs/mongoose';
import { ConfigService } from '@nestjs/config';
import type { Connection } from 'mongoose';
import * as bcrypt from 'bcryptjs';

import { AppModule } from '../../app.module.js';
import { User, UserRole } from '../../users/schemas/user.schema.js';
import { School } from '../../schools/schemas/school.schema.js';
import { withSchoolId } from '../../schools/school-context.js';
import {
  assertConnectedDatabaseName,
  assertSeedDatabaseName,
} from './seed-config.js';

function parseMode() {
  const args = process.argv.slice(2);
  if (args.length !== 1 || !['--dry-run', '--apply'].includes(args[0])) {
    throw new Error('Usage: npm run seed:admin -- --dry-run|--apply');
  }
  return args[0] === '--apply' ? 'apply' as const : 'dry-run' as const;
}

async function seedAdmin() {
  const mode = parseMode();
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) throw new Error('MONGODB_URI is not configured.');
  assertSeedDatabaseName(mongoUri);

  const app = await NestFactory.createApplicationContext(AppModule);

  try {
    const config = app.get(ConfigService);
    assertSeedDatabaseName(config.getOrThrow<string>('MONGODB_URI'));
    const connection = app.get<Connection>(getConnectionToken());
    assertConnectedDatabaseName(connection.db?.databaseName);

    const userModel = app.get(getModelToken(User.name));
    const schoolModel = app.get(getModelToken(School.name));
    const school = await schoolModel.findOne({ code: 'EDUTRACK', isActive: true }).lean();
    if (!school) throw new Error('The active EduTrack school is unavailable.');

    const email = config.getOrThrow<string>('ADMIN_EMAIL').toLowerCase().trim();
    const password = config.getOrThrow<string>('ADMIN_PASSWORD');
    const username = config.getOrThrow<string>('ADMIN_USERNAME').trim();

    const existingAccounts = await withSchoolId(school._id.toString(), async () => {
      const [byEmail, byUsername] = await Promise.all([
        userModel.findOne({ email }).lean(),
        userModel.findOne({ username }).select('+passwordHash').lean(),
      ]);
      if (byEmail && byUsername && byEmail._id.toString() !== byUsername._id.toString()) {
        throw new Error('ADMIN_EMAIL and ADMIN_USERNAME resolve to different accounts; reconcile them manually.');
      }
      return { account: byEmail ?? byUsername };
    });

    const existing = existingAccounts.account;
    if (existing) {
      if (
        existing.role !== UserRole.ADMIN
        || existing.schoolId?.toString() !== school._id.toString()
      ) {
        throw new Error('The configured administrator identity belongs to a different role or school.');
      }
      if (existing.isActive !== true) {
        throw new Error('The configured administrator account is inactive; activate it deliberately before seeding.');
      }
      if (String(existing.email ?? '').toLowerCase() !== email || existing.username !== username) {
        throw new Error('The existing administrator email and username do not both match the configured values.');
      }
    }

    const plan = {
      mode,
      database: connection.db?.databaseName,
      school: school.name,
      schoolCode: school.code,
      adminEmail: email,
      adminUsername: username,
      action: existing ? 'reuse-existing-active-admin' : 'create-admin',
      administratorLinkNeedsUpdate: school.administratorId?.toString() !== (existing ? existing._id.toString() : undefined),
      passwordWillBeChanged: false,
    };
    if (mode === 'dry-run') {
      console.log(JSON.stringify(plan, null, 2));
      return;
    }

    let administrator = existing;
    if (!administrator) {
      administrator = await withSchoolId(school._id.toString(), async () => {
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
          mustChangePassword: false,
        });
      });
    }

    if (school.administratorId?.toString() !== administrator._id.toString()) {
      await schoolModel.updateOne(
        { _id: school._id },
        { $set: { administratorId: administrator._id } },
      ).exec();
    }

    console.log(JSON.stringify({
      ...plan,
      result: 'administrator-ready',
      administratorId: administrator._id.toString(),
    }, null, 2));
  } finally {
    await app.close();
  }
}

seedAdmin().catch((error: unknown) => {
  console.error('Admin seed failed:', error instanceof Error ? error.message : 'Unknown error');
  process.exitCode = 1;
});
