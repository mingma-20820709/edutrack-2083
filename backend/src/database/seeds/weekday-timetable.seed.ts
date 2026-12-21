import bcrypt from 'bcryptjs';
import mongoose, { Types } from 'mongoose';

const gradeNames = [
  'Nursery',
  'LKG',
  'UKG',
  'Class 1',
  'Class 2',
  'Class 3',
  'Class 4',
  'Class 5',
  'Class 6',
  'Class 7',
  'Class 8',
  'Class 9',
  'Class 10',
] as const;

const lowerGradeSuffixes = ['NEP', 'ENG', 'MATH', 'ENV', 'ART', 'PE'];
const upperGradeSuffixes = ['NEP', 'ENG', 'MATH', 'SCI', 'SOC', 'HPE', 'COMP'];
const seniorGradeSuffixes = [...upperGradeSuffixes, 'OMATH'];
const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'] as const;
const seedKey = 'weekday-school-timetable-2083-2084-v1';
const upperTeacherOffsetBySubjectIndex = [3, 6, 9, 12, 15, 18, 1, 18];

const additionalTeachers = [
  { displayName: 'राधिका तामाङ', username: 'radhika.tamang' },
  { displayName: 'गोपाल भण्डारी', username: 'gopal.bhandari' },
  { displayName: 'शारदा ढकाल', username: 'sharada.dhakal' },
  { displayName: 'सञ्जय श्रेष्ठ', username: 'sanjay.shrestha' },
  { displayName: 'पूजा खनाल', username: 'puja.khanal' },
  { displayName: 'कृष्ण गुरुङ', username: 'krishna.gurung' },
  { displayName: 'माया लामिछाने', username: 'maya.lamichhane' },
  { displayName: 'सुरेश कार्की', username: 'suresh.karki' },
  { displayName: 'रमा पौडेल', username: 'rama.paudel' },
  { displayName: 'दिनेश थापा', username: 'dinesh.thapa' },
  { displayName: 'लक्ष्मण बस्नेत', username: 'laxman.basnet' },
  { displayName: 'इन्दिरा अधिकारी', username: 'indira.adhikari' },
  { displayName: 'प्रकाश तामाङ', username: 'prakash.tamang' },
  { displayName: 'कुसुम न्यौपाने', username: 'kusum.neupane' },
  { displayName: 'नवराज राई', username: 'navaraj.rai' },
  { displayName: 'सरोज भट्टराई', username: 'saroj.bhattarai' },
  { displayName: 'अनिल गुरुङ', username: 'anil.gurung' },
  { displayName: 'मञ्जु श्रेष्ठ', username: 'manju.shrestha' },
  { displayName: 'विकास अधिकारी', username: 'bikash.adhikari' },
] as const;

type TeacherPlan = {
  userId: Types.ObjectId;
  teacherId: Types.ObjectId;
  employeeId: string;
  displayName: string;
  username: string;
  accountExists: boolean;
  profileExists: boolean;
};

function parseArguments() {
  const args = process.argv.slice(2);
  const mode = args.includes('--apply')
    ? 'apply'
    : args.includes('--dry-run')
      ? 'dry-run'
      : undefined;
  const schoolId = args.find((argument) => !argument.startsWith('--'))?.trim();
  if (
    !mode ||
    !schoolId ||
    !Types.ObjectId.isValid(schoolId) ||
    args.length !== 2
  ) {
    throw new Error(
      'Usage: npm run seed:weekday-timetable -- --dry-run <school-id> | --apply <school-id>',
    );
  }
  return { mode, schoolId: new Types.ObjectId(schoolId) };
}

function nameParts(displayName: string) {
  const parts = displayName.trim().split(/\s+/);
  const firstName = parts.shift();
  const lastName = parts.pop();
  if (!firstName || !lastName)
    throw new Error(
      `Teacher name must contain at least two words: ${displayName}`,
    );
  return { firstName, middleName: parts.join(' '), lastName };
}

function periodTime(periodNumber: number) {
  const startMinutes = 9 * 60 + (periodNumber - 1) * 45;
  const endMinutes = startMinutes + 40;
  const format = (minutes: number) =>
    `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
  return { startTime: format(startMinutes), endTime: format(endMinutes) };
}

function subjectSuffix(code: unknown) {
  if (typeof code !== 'string')
    throw new Error('A curriculum subject is missing its code.');
  return code.slice(code.lastIndexOf('-') + 1);
}

function orderedSuffixes(gradeIndex: number) {
  if (gradeIndex < 3) return lowerGradeSuffixes;
  if (gradeIndex < 6) return upperGradeSuffixes;
  if (gradeIndex < 8) return upperGradeSuffixes;
  return seniorGradeSuffixes;
}

function gradeIndexOf(className: string) {
  const index = gradeNames.indexOf(className as (typeof gradeNames)[number]);
  if (index < 0) throw new Error(`Unsupported class name: ${className}`);
  return index;
}

async function seedWeekdayTimetable() {
  const { mode, schoolId } = parseArguments();
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) throw new Error('MONGODB_URI is not configured.');

  await mongoose.connect(mongoUri);
  const db = mongoose.connection.db;
  if (!db) throw new Error('Database connection was not established.');

  const schools = db.collection('schools');
  const users = db.collection('users');
  const academicYears = db.collection('academic_years');
  const classes = db.collection('schoolclasses');
  const subjects = db.collection('subjects');
  const teachers = db.collection('teachers');
  const assignments = db.collection('teacherassignments');
  const periods = db.collection('academic_periods');
  const classPeriodSettings = db.collection('class_period_settings');
  const timetables = db.collection('timetables');

  const school = await schools.findOne(
    { _id: schoolId, isActive: true },
    { projection: { name: 1, code: 1 } },
  );
  if (!school) throw new Error('The requested active school was not found.');

  const currentYears = await academicYears
    .find({ schoolId, isCurrent: true }, { projection: { _id: 1, name: 1 } })
    .toArray();
  if (currentYears.length !== 1) {
    throw new Error('The school must have exactly one current academic year.');
  }
  const academicYear = currentYears[0];

  const activeClasses = await classes
    .find({
      schoolId,
      academicYear: academicYear.name,
      isActive: true,
    })
    .toArray();
  if (!activeClasses.length)
    throw new Error(
      'No active class sections were found for the current year.',
    );
  activeClasses.sort(
    (first, second) =>
      gradeIndexOf(first.className) - gradeIndexOf(second.className) ||
      first.section.localeCompare(second.section),
  );

  const activeTeacherProfiles = await teachers
    .find({ schoolId, isActive: true })
    .toArray();
  activeTeacherProfiles.sort((first, second) =>
    first.employeeId.localeCompare(second.employeeId, undefined, {
      numeric: true,
    }),
  );
  const activeTeacherUserIds = activeTeacherProfiles.map(
    (teacher) => teacher.userId,
  );
  const activeTeacherAccounts = activeTeacherUserIds.length
    ? await users
        .find(
          {
            _id: { $in: activeTeacherUserIds },
            schoolId,
            role: 'teacher',
            isActive: true,
          },
          { projection: { _id: 1 } },
        )
        .toArray()
    : [];
  const activeTeacherAccountIds = new Set(
    activeTeacherAccounts.map((account) => account._id.toString()),
  );
  const usableTeacherProfiles = activeTeacherProfiles.filter((teacher) =>
    activeTeacherAccountIds.has(teacher.userId.toString()),
  );
  if (usableTeacherProfiles.length !== activeTeacherProfiles.length) {
    throw new Error('An active teacher profile has no active teacher account.');
  }

  const teacherPlans: TeacherPlan[] = [];
  for (let index = 0; index < additionalTeachers.length; index += 1) {
    const definition = additionalTeachers[index];
    const employeeId = `EDU-T${String(17 + index).padStart(3, '0')}`;
    const account = await users.findOne(
      { username: definition.username },
      { projection: { _id: 1, schoolId: 1, role: 1, isActive: 1 } },
    );
    if (
      account &&
      (account.schoolId?.toString() !== schoolId.toString() ||
        account.role !== 'teacher' ||
        account.isActive !== true)
    ) {
      throw new Error(
        `Refusing to overwrite inactive or unrelated account ${definition.username}.`,
      );
    }

    const userId = account?._id ?? new Types.ObjectId();
    const profile = await teachers.findOne(
      { schoolId, userId },
      { projection: { _id: 1, employeeId: 1, isActive: 1 } },
    );
    if (
      profile &&
      (profile.isActive !== true || profile.employeeId !== employeeId)
    ) {
      throw new Error(
        `Teacher profile for ${definition.username} does not match ${employeeId}.`,
      );
    }
    const employeeConflict = await teachers.findOne(
      {
        employeeId,
        userId: { $ne: userId },
      },
      { projection: { _id: 1 } },
    );
    if (employeeConflict)
      throw new Error(`Employee ID ${employeeId} is already in use.`);

    teacherPlans.push({
      userId,
      teacherId: profile?._id ?? new Types.ObjectId(),
      employeeId,
      displayName: definition.displayName,
      username: definition.username,
      accountExists: Boolean(account),
      profileExists: Boolean(profile),
    });
  }

  const teacherProfileByUserId = new Map(
    usableTeacherProfiles.map((teacher) => [
      teacher.userId.toString(),
      teacher,
    ]),
  );
  for (const plan of teacherPlans) {
    if (!plan.profileExists) {
      teacherProfileByUserId.set(plan.userId.toString(), {
        _id: plan.teacherId,
        schoolId,
        userId: plan.userId,
        employeeId: plan.employeeId,
        isActive: true,
      });
    }
  }
  const teacherRoster = [...teacherProfileByUserId.values()].sort(
    (first, second) =>
      first.employeeId.localeCompare(second.employeeId, undefined, {
        numeric: true,
      }),
  );
  if (teacherRoster.length < activeClasses.length) {
    throw new Error(
      `The schedule needs at least ${activeClasses.length} active teachers for ${activeClasses.length} simultaneous sections; found ${teacherRoster.length}.`,
    );
  }

  const lowerClasses = activeClasses.filter(
    (schoolClass) => gradeIndexOf(schoolClass.className) < 6,
  );
  const upperClasses = activeClasses.filter(
    (schoolClass) => gradeIndexOf(schoolClass.className) >= 6,
  );
  if (lowerClasses.length > usableTeacherProfiles.length) {
    throw new Error(
      'There are not enough existing class teachers for Nursery through Class 3.',
    );
  }
  const lowerTeacherByClassId = new Map(
    lowerClasses.map((schoolClass, index) => [
      schoolClass._id.toString(),
      usableTeacherProfiles[index],
    ]),
  );
  const upperTeacherRoster = teacherRoster.filter(
    (teacher) =>
      !new Set(
        [...lowerTeacherByClassId.values()].map((item) => item._id.toString()),
      ).has(teacher._id.toString()),
  );
  if (upperTeacherRoster.length < upperClasses.length) {
    throw new Error(
      'There are not enough subject teachers to cover every upper-grade section.',
    );
  }
  if (upperTeacherRoster.length !== upperClasses.length + 3) {
    throw new Error(
      'The seven-period upper-grade schedule requires three subject teachers beyond the active upper-grade section count.',
    );
  }

  const activeSubjects = await subjects
    .find({
      schoolId,
      isActive: true,
      classIds: { $in: activeClasses.map((schoolClass) => schoolClass._id) },
    })
    .toArray();
  const subjectsByClassId = new Map<string, typeof activeSubjects>();
  for (const subject of activeSubjects) {
    for (const classId of subject.classIds || []) {
      const key = classId.toString();
      if (
        !activeClasses.some((schoolClass) => schoolClass._id.toString() === key)
      )
        continue;
      subjectsByClassId.set(key, [
        ...(subjectsByClassId.get(key) || []),
        subject,
      ]);
    }
  }

  const subjectsOrderedByClass = new Map<string, typeof activeSubjects>();
  for (const schoolClass of activeClasses) {
    const gradeIndex = gradeIndexOf(schoolClass.className);
    const expectedSuffixes = orderedSuffixes(gradeIndex);
    const classSubjects =
      subjectsByClassId.get(schoolClass._id.toString()) || [];
    const suffixToSubject = new Map(
      classSubjects.map((subject) => [subjectSuffix(subject.code), subject]),
    );
    const orderedSubjects = expectedSuffixes.map((suffix) =>
      suffixToSubject.get(suffix),
    );
    if (orderedSubjects.some((subject) => !subject)) {
      throw new Error(
        `The curriculum subjects for ${schoolClass.className} ${schoolClass.section} are incomplete.`,
      );
    }
    subjectsOrderedByClass.set(
      schoolClass._id.toString(),
      orderedSubjects.filter(
        (subject): subject is (typeof activeSubjects)[number] =>
          Boolean(subject),
      ),
    );
  }

  const teacherByAssignmentKey = new Map<string, Types.ObjectId>();
  let upperClassIndex = 0;
  for (const schoolClass of activeClasses) {
    const classId = schoolClass._id.toString();
    const gradeIndex = gradeIndexOf(schoolClass.className);
    const orderedSubjects = subjectsOrderedByClass.get(classId) || [];
    const lowerTeacher = lowerTeacherByClassId.get(classId);
    for (const [subjectIndex, subject] of orderedSubjects.entries()) {
      let teacher = lowerTeacher;
      if (gradeIndex >= 6) {
        const effectiveSubjectIndex = subjectSuffix(subject.code) === 'OMATH'
          ? 7
          : subjectIndex;
        teacher =
          upperTeacherRoster[
            (upperClassIndex + upperTeacherOffsetBySubjectIndex[effectiveSubjectIndex]) %
              upperTeacherRoster.length
          ];
      }
      if (!teacher)
        throw new Error(
          `A teacher was not assigned to ${schoolClass.className} ${schoolClass.section}.`,
        );
      teacherByAssignmentKey.set(
        `${classId}:${subject._id.toString()}`,
        teacher._id,
      );
    }
    if (gradeIndex >= 6) upperClassIndex += 1;
  }

  const teacherProfileById = new Map(
    teacherRoster.map((teacher) => [teacher._id.toString(), teacher]),
  );
  const classTeacherUserIdByClassId = new Map<string, Types.ObjectId>();
  for (const schoolClass of activeClasses) {
    const classId = schoolClass._id.toString();
    const gradeIndex = gradeIndexOf(schoolClass.className);
    const orderedSubjects = subjectsOrderedByClass.get(classId) || [];
    const lowerTeacher = lowerTeacherByClassId.get(classId);
    const firstAssignedTeacherId = orderedSubjects[0]
      ? teacherByAssignmentKey.get(`${classId}:${orderedSubjects[0]._id.toString()}`)
      : undefined;
    const selectedTeacher = gradeIndex < 6
      ? lowerTeacher
      : firstAssignedTeacherId
        ? teacherProfileById.get(firstAssignedTeacherId.toString())
        : undefined;
    if (!selectedTeacher?.userId) {
      throw new Error(
        `A class teacher could not be resolved for ${schoolClass.className} ${schoolClass.section}.`,
      );
    }
    classTeacherUserIdByClassId.set(classId, selectedTeacher.userId);
  }
  const classTeacherChanges = activeClasses.filter(
    (schoolClass) => !schoolClass.classTeacherId,
  );

  const existingAssignments = await assignments
    .find(
      {
        schoolId,
        academicYearId: academicYear._id,
        classId: { $in: activeClasses.map((schoolClass) => schoolClass._id) },
      },
      { projection: { classId: 1, subjectId: 1, teacherId: 1, isActive: 1 } },
    )
    .toArray();
  const assignmentByKey = new Map(
    existingAssignments.map((assignment) => [
      `${assignment.classId.toString()}:${assignment.subjectId.toString()}`,
      assignment,
    ]),
  );
  const assignmentChanges = [...teacherByAssignmentKey].filter(
    ([key, teacherId]) => {
      const current = assignmentByKey.get(key);
      return (
        !current ||
        current.isActive !== true ||
        current.teacherId?.toString() !== teacherId.toString()
      );
    },
  );

  const expectedPeriodTimes = Array.from({ length: 7 }, (_, index) => ({
    periodNumber: index + 1,
    ...periodTime(index + 1),
  }));
  const existingPeriods = await periods
    .find({
      academicYearId: academicYear._id,
      $or: [{ sessionType: 'regular' }, { sessionType: { $exists: false } }],
    })
    .toArray();
  const periodByNumber = new Map<number, (typeof existingPeriods)[number]>();
  for (const period of existingPeriods) {
    if (period.periodNumber > 7 || periodByNumber.has(period.periodNumber)) {
      throw new Error(
        'Existing regular-session periods do not match the seven-period timetable.',
      );
    }
    periodByNumber.set(period.periodNumber, period);
  }
  for (const expected of expectedPeriodTimes) {
    const existing = periodByNumber.get(expected.periodNumber);
    if (
      existing &&
      (existing.startTime !== expected.startTime ||
        existing.endTime !== expected.endTime ||
        existing.isActive === false)
    ) {
      throw new Error(
        `Period ${expected.periodNumber} is already configured differently; refusing to overwrite it.`,
      );
    }
  }

  const existingTimetables = await timetables
    .find({
      academicYearId: academicYear._id,
      $or: [{ sessionType: 'regular' }, { sessionType: { $exists: false } }],
    })
    .toArray();
  const timetableByClassId = new Map(
    existingTimetables.map((timetable) => [
      timetable.classId.toString(),
      timetable,
    ]),
  );
  const activeClassIds = new Set(
    activeClasses.map((schoolClass) => schoolClass._id.toString()),
  );
  for (const timetable of existingTimetables) {
    if (timetable.seedKey !== seedKey) {
      throw new Error(
        'An existing regular timetable was found; refusing to overwrite a manually managed schedule.',
      );
    }
    if (!activeClassIds.has(timetable.classId.toString())) {
      throw new Error(
        'A seeded timetable does not reference an active target-school section.',
      );
    }
  }

  const plannedEntriesByClass = new Map<
    string,
    Array<{
      dayOfWeek: (typeof days)[number];
      periodNumber: number;
      subjectId: Types.ObjectId;
      teacherId: Types.ObjectId;
    }>
  >();
  const collisionSlots = new Set<string>();
  const teachingLoadByDay = new Map<string, number>();
  for (const schoolClass of activeClasses) {
    const classId = schoolClass._id.toString();
    const gradeIndex = gradeIndexOf(schoolClass.className);
    const orderedSubjects = subjectsOrderedByClass.get(classId) || [];
    const entries = [];
    for (const [dayIndex, dayOfWeek] of days.entries()) {
      const dailyPeriods = gradeIndex < 6 ? 6 : 7;
      for (let periodIndex = 0; periodIndex < dailyPeriods; periodIndex += 1) {
        let subjectIndex: number;
        if (gradeIndex < 6) {
          subjectIndex = (dayIndex + periodIndex) % orderedSubjects.length;
        } else if (periodIndex === 5 && gradeIndex >= 8 && dayIndex === 0) {
          subjectIndex = 7;
        } else {
          subjectIndex = periodIndex;
        }
        const subject = orderedSubjects[subjectIndex];
        if (!subject)
          throw new Error(
            `No subject is configured for ${schoolClass.className} ${schoolClass.section}.`,
          );
        const assignmentKey = `${classId}:${subject._id.toString()}`;
        const teacherId = teacherByAssignmentKey.get(assignmentKey);
        if (!teacherId)
          throw new Error(
            `No teacher allocation exists for ${schoolClass.className} ${schoolClass.section}.`,
          );

        const collisionKey = `${dayOfWeek}:${periodIndex + 1}:${teacherId.toString()}`;
        if (collisionSlots.has(collisionKey)) {
          throw new Error(
            `Teacher conflict detected on ${dayOfWeek}, period ${periodIndex + 1}.`,
          );
        }
        collisionSlots.add(collisionKey);
        const loadKey = `${dayOfWeek}:${teacherId.toString()}`;
        teachingLoadByDay.set(
          loadKey,
          (teachingLoadByDay.get(loadKey) || 0) + 1,
        );
        entries.push({
          dayOfWeek,
          periodNumber: periodIndex + 1,
          subjectId: subject._id,
          teacherId,
        });
      }
    }
    plannedEntriesByClass.set(classId, entries);
  }
  if ([...teachingLoadByDay.values()].some((load) => load > 6)) {
    throw new Error(
      'The timetable exceeds the six-teaching-period daily teacher limit.',
    );
  }

  const credentials: Array<{ username: string; password: string }> =
    [];
  let newProfiles = 0;
  let periodCount = 0;
  let updatedAssignments = 0;
  let assignedClassTeachers = 0;
  let publishedTimetables = 0;
  if (mode === 'apply') {
    const now = new Date();
    const newAccountPlans = teacherPlans.filter(
      (teacher) => !teacher.accountExists,
    );
    for (const teacher of newAccountPlans) {
      const seedPassword = process.env.SEED_DEFAULT_PASSWORD;
      if (!seedPassword || seedPassword.length < 12) {
        throw new Error('Set SEED_DEFAULT_PASSWORD to a password of at least 12 characters for local seed runs.');
      }
      await users.insertOne({
        _id: teacher.userId,
        schoolId,
        username: teacher.username,
        displayName: teacher.displayName,
        passwordHash: await bcrypt.hash(seedPassword, 12),
        role: 'teacher',
        isActive: true,
        isEmailVerified: false,
        isPhoneVerified: false,
        mustChangePassword: true,
        createdAt: now,
        updatedAt: now,
      });
      credentials.push({ username: teacher.username, password: 'SEED_DEFAULT_PASSWORD (shared)' });
    }

    for (const teacher of teacherPlans.filter((item) => !item.profileExists)) {
      await teachers.insertOne({
        _id: teacher.teacherId,
        schoolId,
        userId: teacher.userId,
        employeeId: teacher.employeeId,
        ...nameParts(teacher.displayName),
        isActive: true,
        createdAt: now,
        updatedAt: now,
      });
      newProfiles += 1;
    }

    const periodIds = new Map<number, Types.ObjectId>();
    for (const expected of expectedPeriodTimes) {
      let period = periodByNumber.get(expected.periodNumber);
      if (!period) {
        await periods.insertOne({
          _id: new Types.ObjectId(),
          schoolId,
          academicYearId: academicYear._id,
          sessionType: 'regular',
          ...expected,
          isActive: true,
          createdAt: now,
          updatedAt: now,
        });
        const insertedPeriod = await periods.findOne({
          schoolId,
          academicYearId: academicYear._id,
          periodNumber: expected.periodNumber,
          sessionType: 'regular',
        });
        if (!insertedPeriod)
          throw new Error(
            `Could not create or read period ${expected.periodNumber}.`,
          );
        period = insertedPeriod;
        periodCount += 1;
      } else if (period.schoolId?.toString() !== schoolId.toString()) {
        await periods.updateOne(
          { _id: period._id },
          { $set: { schoolId, updatedAt: now } },
        );
      }
      await periods.updateOne(
        { _id: period._id, schoolId },
        {
          $set: {
            sessionType: 'regular',
            startTime: expected.startTime,
            endTime: expected.endTime,
            isActive: true,
            updatedAt: now,
          },
          $unset: { name: '' },
        },
      );
      periodIds.set(expected.periodNumber, period._id);
    }

    for (const [index, className] of gradeNames.entries()) {
      const periodCount = index < 6 ? 6 : 7;
      await classPeriodSettings.updateOne(
        { schoolId, academicYearId: academicYear._id, sessionType: 'regular', className },
        {
          $set: { periodCount, updatedAt: now },
          $setOnInsert: {
            schoolId,
            academicYearId: academicYear._id,
            sessionType: 'regular',
            className,
            createdAt: now,
          },
        },
        { upsert: true },
      );
    }

    for (const schoolClass of classTeacherChanges) {
      const classTeacherId = classTeacherUserIdByClassId.get(
        schoolClass._id.toString(),
      );
      if (!classTeacherId) {
        throw new Error(
          `A class teacher could not be resolved for ${schoolClass.className} ${schoolClass.section}.`,
        );
      }
      await classes.updateOne(
        { _id: schoolClass._id, schoolId, $or: [{ classTeacherId: { $exists: false } }, { classTeacherId: null }] },
        { $set: { classTeacherId, updatedAt: now } },
      );
      assignedClassTeachers += 1;
    }

    for (const [key, teacherId] of assignmentChanges) {
      const [classId, subjectId] = key.split(':');
      const result = await assignments.updateOne(
        {
          schoolId,
          classId: new Types.ObjectId(classId),
          subjectId: new Types.ObjectId(subjectId),
          academicYearId: academicYear._id,
        },
        {
          $set: { teacherId, isActive: true, updatedAt: now },
          $setOnInsert: {
            schoolId,
            classId: new Types.ObjectId(classId),
            subjectId: new Types.ObjectId(subjectId),
            academicYearId: academicYear._id,
            createdAt: now,
          },
        },
        { upsert: true },
      );
      if (result.modifiedCount || result.upsertedCount) updatedAssignments += 1;
    }

    for (const schoolClass of activeClasses) {
      const classId = schoolClass._id.toString();
      const actualEntries = (plannedEntriesByClass.get(classId) || []).map(
        (entry) => {
          const periodId = periodIds.get(entry.periodNumber);
          if (!periodId)
            throw new Error(`Could not resolve period ${entry.periodNumber}.`);
          return {
            dayOfWeek: entry.dayOfWeek,
            periodId,
            subjectId: entry.subjectId,
            teacherId: entry.teacherId,
          };
        },
      );
      const timetableFields = {
        schoolId,
        classId: schoolClass._id,
        academicYearId: academicYear._id,
        sessionType: 'regular',
        status: 'published',
        publishedAt: now,
        entries: actualEntries,
        seedKey,
        updatedAt: now,
      };
      const existing = timetableByClassId.get(classId);
      if (existing) {
        await timetables.updateOne(
          { _id: existing._id },
          {
            $set: timetableFields,
            $setOnInsert: { createdAt: now },
          },
        );
      } else {
        await timetables.updateOne(
          {
            schoolId,
            classId: schoolClass._id,
            academicYearId: academicYear._id,
            sessionType: 'regular',
          },
          {
            $set: timetableFields,
            $setOnInsert: { createdAt: now },
          },
          { upsert: true },
        );
      }
      publishedTimetables += 1;
    }
  }

  console.log(
    JSON.stringify({
      mode,
      school: school.name,
      schoolCode: school.code,
      academicYear: academicYear.name,
      schedule: {
        sections: activeClasses.length,
        lowerGradeSections: lowerClasses.length,
        subjectTaughtSections: upperClasses.length,
        additionalTeacherAccounts: teacherPlans.filter(
          (teacher) => !teacher.accountExists,
        ).length,
        additionalTeacherProfiles: teacherPlans.filter(
          (teacher) => !teacher.profileExists,
        ).length,
        periods: expectedPeriodTimes.length,
        weekdays: days,
        lowerGradePeriodsPerDay: 6,
        upperGradePeriodsPerDay: 7,
        teacherDailyLimit: 6,
        teacherConflicts: 0,
        maximumTeachingLoadPerTeacherPerDay: Math.max(
          ...teachingLoadByDay.values(),
        ),
        assignmentsToUpdate: assignmentChanges.length,
        assignmentsUpdated: updatedAssignments,
        classTeacherDesignationsToCreate: classTeacherChanges.length,
        classTeachersAssigned: assignedClassTeachers,
        timetablesPublished: publishedTimetables,
        periodsCreated: periodCount,
      },
      oneTimeCredentials: credentials,
    }),
  );
}

seedWeekdayTimetable()
  .catch((error: unknown) => {
    console.error(
      'Weekday timetable seed failed:',
      error instanceof Error ? error.message : 'Unknown error',
    );
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
