import mongoose, { Types } from 'mongoose';

type AttendanceStatus = 'present' | 'absent' | 'late' | 'leave';

const weekdayOrder = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

function parseArguments() {
  const args = process.argv.slice(2);
  const mode = args.includes('--apply') ? 'apply' : args.includes('--dry-run') ? 'dry-run' : undefined;
  const schoolId = args.find((value) => !value.startsWith('--'));
  if (!mode || !schoolId || args.length !== 2 || !Types.ObjectId.isValid(schoolId)) {
    throw new Error('Usage: npm run seed:attendance-year -- --dry-run|--apply <school-id>');
  }
  return { mode, schoolId: new Types.ObjectId(schoolId) };
}

function kathmanduDateKey(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kathmandu', year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(date);
}

function dateRange(startKey: string, endKey: string) {
  const keys: string[] = [];
  const current = new Date(`${startKey}T00:00:00.000Z`);
  const end = new Date(`${endKey}T00:00:00.000Z`);
  while (current <= end) {
    // Nepal's weekly holiday is Saturday (UTC day 6 for these date keys).
    if (current.getUTCDay() !== 6) keys.push(current.toISOString().slice(0, 10));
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

async function firstPeriodTeacherUserId(db: NonNullable<typeof mongoose.connection.db>, schoolId: Types.ObjectId, schoolClass: { _id: Types.ObjectId; classTeacherId?: Types.ObjectId }) {
  const timetable = await db.collection('timetables').findOne({ schoolId, classId: schoolClass._id, sessionType: 'regular' });
  if (timetable) {
    const firstPeriod = await db.collection('academic_periods').findOne({
      schoolId, academicYearId: timetable.academicYearId, sessionType: 'regular', periodNumber: 1,
    }, { projection: { _id: 1 } });
    const entries = (timetable.entries ?? []) as Array<{ dayOfWeek: string; periodId: Types.ObjectId; teacherId: Types.ObjectId }>;
    const entry = firstPeriod && entries
      .filter((item) => item.periodId.toString() === firstPeriod._id.toString())
      .sort((a, b) => weekdayOrder.indexOf(a.dayOfWeek) - weekdayOrder.indexOf(b.dayOfWeek))[0];
    if (entry) {
      const teacher = await db.collection('teachers').findOne({ schoolId, _id: entry.teacherId }, { projection: { userId: 1 } });
      if (teacher?.userId) return new Types.ObjectId(teacher.userId);
    }
  }
  return schoolClass.classTeacherId ? new Types.ObjectId(schoolClass.classTeacherId) : undefined;
}

async function seed() {
  const { mode, schoolId } = parseArguments();
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is not configured.');
  await mongoose.connect(process.env.MONGODB_URI);
  const db = mongoose.connection.db;
  if (!db) throw new Error('Database connection was not established.');

  const school = await db.collection('schools').findOne({ _id: schoolId, isActive: true }, { projection: { name: 1 } });
  if (!school) throw new Error('Active school not found.');
  const academicYear = await db.collection('academic_years').findOne({ schoolId, isCurrent: true, status: 'active' });
  if (!academicYear) throw new Error('No current active academic year was found.');

  const schoolClasses = await db.collection('schoolclasses').find({ schoolId, academicYear: academicYear.name, isActive: true })
    .sort({ className: 1, section: 1 }).toArray();
  if (!schoolClasses.length) throw new Error(`No active classes found for ${academicYear.name}.`);

  const todayKey = kathmanduDateKey();
  const today = new Date(`${todayKey}T00:00:00.000Z`);
  today.setUTCDate(today.getUTCDate() - 1);
  const yesterdayKey = today.toISOString().slice(0, 10);
  const gregorianYear = Number(todayKey.slice(0, 4));
  const month = Number(todayKey.slice(5, 7));
  const day = Number(todayKey.slice(8, 10));
  const nepaliYearStart = `${month > 4 || (month === 4 && day >= 14) ? gregorianYear : gregorianYear - 1}-04-14`;
  const schoolDays = dateRange(nepaliYearStart, yesterdayKey);

  const plans: Array<{ schoolClass: (typeof schoolClasses)[number]; teacherUserId: Types.ObjectId; students: Array<{ _id: Types.ObjectId }> }> = [];
  for (const schoolClass of schoolClasses) {
    const [teacherUserId, students] = await Promise.all([
      firstPeriodTeacherUserId(db, schoolId, schoolClass as { _id: Types.ObjectId; classTeacherId?: Types.ObjectId }),
      db.collection('students').find({ schoolId, currentClassId: schoolClass._id, status: 'active' }, { projection: { _id: 1 } }).toArray(),
    ]);
    if (!teacherUserId) throw new Error(`No class teacher can be resolved for ${schoolClass.className} ${schoolClass.section}.`);
    plans.push({ schoolClass, teacherUserId, students: students as Array<{ _id: Types.ObjectId }> });
  }

  const existingRecords = await db.collection('dailyattendances').countDocuments({
    schoolId,
    classId: { $in: schoolClasses.map((schoolClass) => schoolClass._id) },
    dateKey: { $gte: nepaliYearStart, $lte: yesterdayKey },
  });
  const unscopedRecordsToRepair = await db.collection('dailyattendances').countDocuments({
    schoolId: { $exists: false },
    classId: { $in: schoolClasses.map((schoolClass) => schoolClass._id) },
    dateKey: { $gte: nepaliYearStart, $lte: yesterdayKey },
  });
  const missingDatesByClass = await Promise.all(plans.map(async (plan) => {
    const records = await db.collection('dailyattendances').find({
      classId: plan.schoolClass._id, dateKey: { $gte: nepaliYearStart, $lte: yesterdayKey },
    }, { projection: { dateKey: 1 } }).toArray();
    const existing = new Set(records.map((record) => record.dateKey as string));
    return schoolDays.filter((dateKey) => !existing.has(dateKey));
  }));
  const recordsToCreate = missingDatesByClass.reduce((sum, dates) => sum + dates.length, 0);
  const entriesToCreate = plans.reduce((sum, plan, index) => sum + missingDatesByClass[index].length * plan.students.length, 0);
  const summary = {
    mode,
    school: school.name,
    academicYear: academicYear.name,
    nepaliYearStart,
    through: yesterdayKey,
    schoolDays: schoolDays.length,
    sections: plans.length,
    activeStudents: plans.reduce((sum, plan) => sum + plan.students.length, 0),
    existingRecords,
    unscopedRecordsToRepair,
    recordsToCreate,
    studentEntriesToCreate: entriesToCreate,
    dataLabel: 'Generated test attendance; existing records are preserved; Saturdays are skipped.',
  };
  if (mode === 'dry-run') {
    console.log(JSON.stringify(summary, null, 2));
    return;
  }

  const now = new Date();
  const repaired = unscopedRecordsToRepair
    ? await db.collection('dailyattendances').updateMany({
      schoolId: { $exists: false },
      classId: { $in: schoolClasses.map((schoolClass) => schoolClass._id) },
      dateKey: { $gte: nepaliYearStart, $lte: yesterdayKey },
    }, { $set: { schoolId, updatedAt: now } })
    : undefined;
  const operations = plans.flatMap((plan, index) => missingDatesByClass[index].map((dateKey) => ({
    updateOne: {
      filter: { schoolId, classId: plan.schoolClass._id, dateKey },
      update: {
        $setOnInsert: {
          schoolId,
          classId: plan.schoolClass._id,
          dateKey,
          entries: plan.students.map((student) => ({
            studentId: student._id,
            status: statusFor(student._id.toString(), dateKey),
            remarks: 'Generated test attendance data',
          })),
          markedBy: plan.teacherUserId,
          createdAt: now,
          updatedAt: now,
        },
      },
      upsert: true,
    },
  })));

  const result = operations.length
    ? await db.collection('dailyattendances').bulkWrite(operations, { ordered: false })
    : undefined;
  console.log(JSON.stringify({ ...summary, repairedUnscopedRecords: repaired?.modifiedCount ?? 0, insertedRecords: result?.upsertedCount ?? 0 }, null, 2));
}

seed().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
}).finally(async () => {
  await mongoose.disconnect();
});
