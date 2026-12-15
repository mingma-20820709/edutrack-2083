import mongoose, { Types } from 'mongoose';
import {
  connectSeedDatabase,
  SCHOOL_WORKING_DAYS,
  WEEKDAY_ORDER,
} from './seed-config.js';

type AttendanceStatus = 'present' | 'absent' | 'late' | 'leave';

function parseArguments() {
  const args = process.argv.slice(2);
  const modes = args.filter((value) => value === '--apply' || value === '--dry-run');
  const ids = args.filter((value) => value !== '--apply' && value !== '--dry-run');
  if (modes.length !== 1 || ids.length !== 1 || !Types.ObjectId.isValid(ids[0])) {
    throw new Error('Usage: npm run seed:attendance-year -- --dry-run|--apply <school-id>');
  }
  return {
    mode: modes[0] === '--apply' ? 'apply' as const : 'dry-run' as const,
    schoolId: new Types.ObjectId(ids[0]),
  };
}

function kathmanduDateKey(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kathmandu',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

function dateKeyFromDate(value: Date | string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new Error('Academic-year dates are invalid.');
  }
  return date.toISOString().slice(0, 10);
}

function dateRange(startKey: string, endKey: string) {
  const keys: string[] = [];
  const workingDays = new Set<string>(SCHOOL_WORKING_DAYS);
  const current = new Date(`${startKey}T00:00:00.000Z`);
  const end = new Date(`${endKey}T00:00:00.000Z`);
  while (current <= end) {
    const weekday = WEEKDAY_ORDER[current.getUTCDay()];
    if (workingDays.has(weekday)) {
      keys.push(current.toISOString().slice(0, 10));
    }
    current.setUTCDate(current.getUTCDate() + 1);
  }
  return keys;
}

function statusFor(studentId: string, dateKey: string): AttendanceStatus {
  let hash = 2166136261;
  for (const character of `${studentId}:${dateKey}`) {
    hash ^= character.charCodeAt(0);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  const value = hash % 100;
  if (value < 6) return 'absent';
  if (value < 10) return 'late';
  if (value < 12) return 'leave';
  return 'present';
}

async function firstPeriodTeacherUserId(
  db: NonNullable<typeof mongoose.connection.db>,
  schoolId: Types.ObjectId,
  schoolClass: { _id: Types.ObjectId; classTeacherId?: Types.ObjectId },
) {
  const timetable = await db.collection('timetables').findOne({
    schoolId,
    classId: schoolClass._id,
    sessionType: 'regular',
  });
  if (timetable) {
    const firstPeriod = await db.collection('academic_periods').findOne({
      schoolId,
      academicYearId: timetable.academicYearId,
      sessionType: 'regular',
      periodNumber: 1,
    }, { projection: { _id: 1 } });
    const entries = (timetable.entries ?? []) as Array<{
      dayOfWeek: string;
      periodId: Types.ObjectId;
      teacherId: Types.ObjectId;
    }>;
    const entry = firstPeriod && entries
      .filter((item) => item.periodId.toString() === firstPeriod._id.toString())
      .sort((a, b) =>
        WEEKDAY_ORDER.indexOf(a.dayOfWeek as (typeof WEEKDAY_ORDER)[number])
        - WEEKDAY_ORDER.indexOf(b.dayOfWeek as (typeof WEEKDAY_ORDER)[number]),
      )[0];
    if (entry) {
      const teacher = await db.collection('teachers').findOne({
        schoolId,
        _id: entry.teacherId,
      }, { projection: { userId: 1 } });
      if (teacher?.userId) {
        const account = await db.collection('users').findOne({
          _id: teacher.userId,
          schoolId,
          role: 'teacher',
          isActive: true,
        }, { projection: { _id: 1 } });
        if (account) return new Types.ObjectId(account._id);
      }
    }
  }

  if (!schoolClass.classTeacherId) return undefined;
  const classTeacher = await db.collection('users').findOne({
    _id: schoolClass.classTeacherId,
    schoolId,
    role: 'teacher',
    isActive: true,
  }, { projection: { _id: 1 } });
  return classTeacher ? new Types.ObjectId(classTeacher._id) : undefined;
}

async function seed() {
  const { mode, schoolId } = parseArguments();
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is not configured.');
  const db = await connectSeedDatabase(uri);

  const school = await db.collection('schools').findOne(
    { _id: schoolId, isActive: true },
    { projection: { name: 1 } },
  );
  if (!school) throw new Error('Active school not found.');

  const academicYear = await db.collection('academic_years').findOne({
    schoolId,
    isCurrent: true,
    status: 'active',
  });
  if (!academicYear) throw new Error('No current active academic year was found.');
  if (!academicYear.startDate || !academicYear.endDate) {
    throw new Error('The current academic year must have both startDate and endDate configured.');
  }

  const schoolClasses = await db.collection('schoolclasses').find({
    schoolId,
    academicYear: academicYear.name,
    isActive: true,
  }).sort({ className: 1, section: 1 }).toArray();
  if (!schoolClasses.length) {
    throw new Error(`No active classes found for ${academicYear.name}.`);
  }

  const todayKey = kathmanduDateKey();
  const yesterday = new Date(`${todayKey}T00:00:00.000Z`);
  yesterday.setUTCDate(yesterday.getUTCDate() - 1);
  const yesterdayKey = yesterday.toISOString().slice(0, 10);
  const academicStartKey = dateKeyFromDate(academicYear.startDate);
  const academicEndKey = dateKeyFromDate(academicYear.endDate);
  const throughKey = academicEndKey < yesterdayKey ? academicEndKey : yesterdayKey;
  const schoolDays = academicStartKey <= throughKey
    ? dateRange(academicStartKey, throughKey)
    : [];

  const plans: Array<{
    schoolClass: (typeof schoolClasses)[number];
    teacherUserId: Types.ObjectId;
    students: Array<{ _id: Types.ObjectId }>;
  }> = [];
  for (const schoolClass of schoolClasses) {
    const [teacherUserId, students] = await Promise.all([
      firstPeriodTeacherUserId(
        db,
        schoolId,
        schoolClass as { _id: Types.ObjectId; classTeacherId?: Types.ObjectId },
      ),
      db.collection('students').find({
        schoolId,
        currentClassId: schoolClass._id,
        status: 'active',
      }, { projection: { _id: 1 } }).toArray(),
    ]);
    if (!teacherUserId) {
      throw new Error(
        `No active class teacher can be resolved for ${schoolClass.className} ${schoolClass.section}.`,
      );
    }
    plans.push({
      schoolClass,
      teacherUserId,
      students: students as Array<{ _id: Types.ObjectId }>,
    });
  }

  const classIds = schoolClasses.map((schoolClass) => schoolClass._id);
  const dateFilter = { $gte: academicStartKey, $lte: throughKey };
  const existingRecords = await db.collection('dailyattendances').countDocuments({
    schoolId,
    classId: { $in: classIds },
    dateKey: dateFilter,
  });
  const unscopedRecordsToRepair = await db.collection('dailyattendances').countDocuments({
    schoolId: { $exists: false },
    classId: { $in: classIds },
    dateKey: dateFilter,
  });

  // Reconcile per-student entries as well as missing class/date documents.
  // This lets a later rerun add newly enrolled students to existing dates.
  const missingEntriesByClass = await Promise.all(plans.map(async (plan) => {
    const records = await db.collection('dailyattendances').find({
      classId: plan.schoolClass._id,
      dateKey: dateFilter,
      $or: [{ schoolId }, { schoolId: { $exists: false } }],
    }, { projection: { dateKey: 1, entries: 1 } }).toArray();
    const recordByDate = new Map(records.map((record) => [String(record.dateKey), record]));

    return schoolDays.map((dateKey) => {
      const record = recordByDate.get(dateKey);
      const existingStudentIds = new Set(
        ((record?.entries ?? []) as Array<{ studentId: Types.ObjectId }>).map(
          (entry) => entry.studentId.toString(),
        ),
      );
      return {
        dateKey,
        isNewRecord: !record,
        students: plan.students.filter(
          (student) => !existingStudentIds.has(student._id.toString()),
        ),
      };
    }).filter((item) => item.isNewRecord || item.students.length > 0);
  }));

  const recordsToCreate = missingEntriesByClass.reduce(
    (sum, dates) => sum + dates.filter((item) => item.isNewRecord && item.students.length > 0).length,
    0,
  );
  const entriesToCreate = missingEntriesByClass.reduce(
    (sum, dates) => sum + dates.reduce((count, item) => count + item.students.length, 0),
    0,
  );
  const summary = {
    mode,
    database: db.databaseName,
    school: school.name,
    academicYear: academicYear.name,
    academicYearStart: academicStartKey,
    academicYearEnd: academicEndKey,
    through: throughKey,
    workingDays: SCHOOL_WORKING_DAYS,
    schoolDays: schoolDays.length,
    sections: plans.length,
    activeStudents: plans.reduce((sum, plan) => sum + plan.students.length, 0),
    existingRecords,
    unscopedRecordsToRepair,
    recordsToCreate,
    studentEntriesToCreate: entriesToCreate,
    dataLabel: 'Generated test attendance; existing entries are preserved and missing student entries are added.',
  };

  if (mode === 'dry-run') {
    console.log(JSON.stringify(summary, null, 2));
    return;
  }

  const now = new Date();
  const repaired = unscopedRecordsToRepair
    ? await db.collection('dailyattendances').updateMany({
      schoolId: { $exists: false },
      classId: { $in: classIds },
      dateKey: dateFilter,
    }, { $set: { schoolId, updatedAt: now } })
    : undefined;

  const operations = plans.flatMap((plan, index) =>
    missingEntriesByClass[index].filter((item) => item.students.length > 0).map((item) => ({
      updateOne: {
        filter: {
          schoolId,
          classId: plan.schoolClass._id,
          dateKey: item.dateKey,
        },
        update: {
          $setOnInsert: {
            schoolId,
            classId: plan.schoolClass._id,
            dateKey: item.dateKey,
            markedBy: plan.teacherUserId,
            createdAt: now,
          },
          $addToSet: {
            entries: {
              $each: item.students.map((student) => ({
                studentId: student._id,
                status: statusFor(student._id.toString(), item.dateKey),
                remarks: 'Generated test attendance data',
              })),
            },
          },
          $set: { updatedAt: now },
        },
        upsert: true,
      },
    })),
  );

  const result = operations.length
    ? await db.collection('dailyattendances').bulkWrite(operations, { ordered: false })
    : undefined;
  console.log(JSON.stringify({
    ...summary,
    repairedUnscopedRecords: repaired?.modifiedCount ?? 0,
    insertedRecords: result?.upsertedCount ?? 0,
    addedStudentEntries: result?.modifiedCount ?? 0,
  }, null, 2));
}

seed()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : 'Unknown attendance seed error');
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
