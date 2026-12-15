import mongoose, { Types } from 'mongoose';

export const EXPECTED_DATABASE_NAME = 'edutrack-db';
export const DEMO_DATABASE_NAME = 'edutrack-demo-db';

export const SCHOOL_WORKING_DAYS = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
] as const;

export const WEEKDAY_ORDER = [
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
] as const;

/**
 * One source of truth for the real school's grade/section labels.
 * Keep this list in sync with the curriculum grade definitions.
 */
export const GRADE_SECTIONS = [
  { className: 'Nursery', code: 'NUR', sections: ['Albert Einstein', 'Isaac Newton'] },
  { className: 'LKG', code: 'LKG', sections: ['Nikola Tesla', 'Thomas Edison'] },
  { className: 'UKG', code: 'UKG', sections: ['Charles Darwin', 'Marie Curie'] },
  { className: 'Class 1', code: 'C01', sections: ['Mahatma Gandhi', 'Nelson Mandela'] },
  { className: 'Class 2', code: 'C02', sections: ['Abraham Lincoln', 'Florence Nightingale'] },
  { className: 'Class 3', code: 'C03', sections: ['Gautama Buddha', 'Confucius'] },
  { className: 'Class 4', code: 'C04', sections: ['Mount Everest', 'Annapurna'] },
  { className: 'Class 5', code: 'C05', sections: ['Manaslu', 'Kanchenjunga'] },
  { className: 'Class 6', code: 'C06', sections: ['Kathmandu', 'Pokhara'] },
  { className: 'Class 7', code: 'C07', sections: ['Lumbini', 'Janakpur'] },
  { className: 'Class 8', code: 'C08', sections: ['Oxford', 'Cambridge'] },
  { className: 'Class 9', code: 'C09', sections: ['Alan Turing', 'Srinivasa Ramanujan'] },
  { className: 'Class 10', code: 'C10', sections: ['Galileo Galilei', 'Stephen Hawking'] },
] as const;

export type SeedMode = 'dry-run' | 'apply';

export function parseSchoolSeedArguments(args: string[], commandName: string) {
  const modeArguments = args.filter((argument) =>
    argument === '--dry-run' || argument === '--apply',
  );
  const otherArguments = args.filter((argument) =>
    argument !== '--dry-run' && argument !== '--apply',
  );
  if (
    modeArguments.length !== 1
    || otherArguments.length !== 1
    || !Types.ObjectId.isValid(otherArguments[0])
  ) {
    throw new Error(
      `Usage: ${commandName} -- --dry-run|--apply <school-id>`,
    );
  }
  return {
    mode: modeArguments[0] === '--apply' ? 'apply' as const : 'dry-run' as const,
    schoolId: new Types.ObjectId(otherArguments[0]),
  };
}

export function databaseNameFromMongoUri(uri: string): string {
  let parsed: URL;
  try {
    parsed = new URL(uri);
  } catch {
    throw new Error('MONGODB_URI is not a valid MongoDB connection URI.');
  }
  if (parsed.protocol !== 'mongodb:' && parsed.protocol !== 'mongodb+srv:') {
    throw new Error('MONGODB_URI must use mongodb:// or mongodb+srv://.');
  }
  const path = parsed.pathname.startsWith('/')
    ? parsed.pathname.slice(1).split('/')[0]
    : parsed.pathname.split('/')[0];
  return path ? decodeURIComponent(path) : 'test';
}

export function assertSeedDatabaseName(uri: string, expected = EXPECTED_DATABASE_NAME): void {
  const actual = databaseNameFromMongoUri(uri);
  if (actual !== expected) {
    throw new Error(
      `Seed refused: connection URI targets database "${actual}", but this seed requires "${expected}". No data was changed.`,
    );
  }
}

export function assertConnectedDatabaseName(
  databaseName: string | undefined,
  expected = EXPECTED_DATABASE_NAME,
): void {
  if (databaseName !== expected) {
    throw new Error(
      `Seed refused: connected database is "${databaseName ?? 'unknown'}", expected "${expected}". No data was changed.`,
    );
  }
}

export async function connectSeedDatabase(
  uri: string,
  expected = EXPECTED_DATABASE_NAME,
) {
  assertSeedDatabaseName(uri, expected);
  await mongoose.connect(uri);
  const db = mongoose.connection.db;
  if (!db) {
    await mongoose.disconnect();
    throw new Error('Database connection was not established.');
  }
  try {
    assertConnectedDatabaseName(db.databaseName, expected);
  } catch (error) {
    await mongoose.disconnect();
    throw error;
  }
  return db;
}
