import bcrypt from 'bcryptjs';
import mongoose, { Types } from 'mongoose';
import { connectSeedDatabase } from './seed-config.js';

const demoYears = [
  {
    name: '2082-2083 DEMO (Fictional)',
    startDate: new Date('2025-04-14T00:00:00.000Z'),
    endDate: new Date('2026-04-13T23:59:59.999Z'),
    status: 'completed',
    isCurrent: false,
  },
  {
    name: '2083-2084 DEMO (Fictional)',
    startDate: new Date('2026-04-14T00:00:00.000Z'),
    endDate: new Date('2027-04-13T23:59:59.999Z'),
    status: 'active',
    isCurrent: true,
  },
];

const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const hobbies = ['Reading', 'Drawing', 'Football', 'Music', 'Gardening', 'Chess'];
const occupations = ['Fictional teacher', 'Fictional shopkeeper', 'Fictional farmer', 'Fictional craft worker'];
const employers = ['Demo Learning Centre', 'Demo Market', 'Demo Community Farm', 'Demo Workshop'];
const physicalNotes = [
  'FICTIONAL DEMO: no physical health note recorded',
  'FICTIONAL DEMO: wears glasses',
  'FICTIONAL DEMO: mobility accommodation example',
];
const supportNotes = [
  'FICTIONAL DEMO: no mental health note recorded',
  'FICTIONAL DEMO: benefits from clear task checklists',
  'FICTIONAL DEMO: quiet study breaks are helpful',
];

function parseArguments() {
  const args = process.argv.slice(2);
  const modes = args.filter((value) => value === '--apply' || value === '--dry-run');
  const ids = args.filter((value) => value !== '--apply' && value !== '--dry-run');
  if (modes.length !== 1 || ids.length !== 1 || !Types.ObjectId.isValid(ids[0])) {
    throw new Error('Usage: npm run seed:demo-roster -- --dry-run|--apply <school-id>');
  }
  return {
    mode: modes[0] === '--apply' ? 'apply' as const : 'dry-run' as const,
    schoolId: new Types.ObjectId(ids[0]),
  };
}

function demoAddress(label: string, index: string) {
  return `FICTIONAL DEMO · ${label} · Sample Ward ${String(Number(index) % 9 + 1).padStart(2, '0')}, Sample Town`;
}

async function seedDemoRoster() {
  const { mode, schoolId } = parseArguments();
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) throw new Error('MONGODB_URI is not configured.');
  const db = await connectSeedDatabase(mongoUri);

  const schools = db.collection('schools');
  const users = db.collection('users');
  const academicYears = db.collection('academic_years');
  const classes = db.collection('schoolclasses');
  const students = db.collection('students');
  const enrollments = db.collection('enrollments');
  const parentLinks = db.collection('parent_student_links');

  const school = await schools.findOne(
    { _id: schoolId },
    { projection: { name: 1, code: 1, isActive: 1, administratorId: 1 } },
  );
  if (!school || !school.isActive) {
    throw new Error('The requested active school was not found.');
  }

  const administrator = await users.findOne(
    { _id: school.administratorId, schoolId, role: 'admin', isActive: true },
    { projection: { _id: 1 } },
  );
  if (!administrator) {
    throw new Error('The school does not have a matching active administrator.');
  }

  const existingYears = await academicYears
    .find({ schoolId }, { projection: { name: 1 } })
    .toArray();
  const demoYearNames = demoYears.map((year) => year.name);
  const nonDemoYears = existingYears.filter(
    (year) => !demoYearNames.includes(String(year.name)),
  );
  if (nonDemoYears.length > 0) {
    throw new Error(
      'The demo roster seed only runs on a school with no real academic years. '
      + 'Use an isolated demo school/database; real academic-year records were found.',
    );
  }

  const seedPassword = process.env.SEED_DEFAULT_PASSWORD;
  if (mode === 'apply' && (!seedPassword || seedPassword.length < 12)) {
    throw new Error('Set SEED_DEFAULT_PASSWORD to a password of at least 12 characters before applying demo data.');
  }

  const existingDemoClasses = await classes.find({
    schoolId,
    academicYear: { $in: demoYearNames },
    className: { $in: ['Class 3', 'Class 4', 'Class 5'] },
    section: { $in: ['A', 'B'] },
  }).toArray();
  const classConflicts = existingDemoClasses.filter(
    (schoolClass) => schoolClass.description !== 'FICTIONAL DEMO class for sample roster data',
  );
  if (classConflicts.length) {
    throw new Error(
      'Demo class keys already belong to non-demo classes: '
      + classConflicts.map((item) => item.className + ' ' + item.section + ' ' + item.academicYear).join(', '),
    );
  }

  const plans: Array<{
    admissionNumber: string;
    sequence: number;
    firstGrade: number;
    section: string;
    yearRecords: Array<{ yearIndex: number; grade: number; enrollmentType: string }>;
  }> = [];
  let sequence = 1;

  for (const grade of [3, 4, 5]) {
    for (const section of ['A', 'B']) {
      for (let index = 0; index < 15; index += 1) {
        const admissionNumber = `DEMO-ROSTER-${String(sequence).padStart(3, '0')}`;
        const yearRecords = [{ yearIndex: 0, grade, enrollmentType: 'new' }];
        if (grade < 5) {
          yearRecords.push({ yearIndex: 1, grade: grade + 1, enrollmentType: 'promotion' });
        }
        plans.push({ admissionNumber, sequence, firstGrade: grade, section, yearRecords });
        sequence += 1;
      }
    }
  }

  for (const section of ['A', 'B']) {
    for (let index = 0; index < 15; index += 1) {
      const admissionNumber = `DEMO-ROSTER-${String(sequence).padStart(3, '0')}`;
      plans.push({
        admissionNumber,
        sequence,
        firstGrade: 3,
        section,
        yearRecords: [{ yearIndex: 1, grade: 3, enrollmentType: 'new' }],
      });
      sequence += 1;
    }
  }

  const expectedDemoAdmissions = plans.map((plan) => plan.admissionNumber);
  const existingDemoStudents = await students.find(
    { admissionNumber: { $in: expectedDemoAdmissions } },
    { projection: { schoolId: 1, admissionNumber: 1 } },
  ).toArray();
  const studentConflicts = existingDemoStudents.filter(
    (student) => student.schoolId?.toString() !== schoolId.toString(),
  );
  if (studentConflicts.length) {
    throw new Error(
      'Demo admission numbers already belong to another school: '
      + studentConflicts.map((item) => String(item.admissionNumber)).join(', '),
    );
  }

  const expectedParentAccounts = plans.flatMap((plan) => {
    const suffix = String(plan.sequence).padStart(3, '0');
    return ['mother', 'father', 'neighbor'].map((role) => ({
      username: `demo-roster-${suffix}-${role}`,
      email: `demo-roster-${suffix}-${role}@example.invalid`,
    }));
  });
  const existingParentAccounts = await users.find(
    { username: { $in: expectedParentAccounts.map((item) => item.username) } },
    { projection: { schoolId: 1, username: 1, email: 1, role: 1, isActive: 1 } },
  ).toArray();
  for (const account of existingParentAccounts) {
    const expected = expectedParentAccounts.find((item) => item.username === account.username);
    if (
      account.schoolId?.toString() !== schoolId.toString()
      || account.role !== 'parent'
      || account.email !== expected?.email
      || account.isActive !== false
    ) {
      throw new Error(
        'Refusing to reuse a conflicting demo parent account: ' + String(account.username) + '.',
      );
    }
  }

  if (mode === 'dry-run') {
    console.log(JSON.stringify({
      mode,
      database: db.databaseName,
      school: school.name,
      academicYears: 2,
      sections: 12,
      fictionalStudents: 120,
      fictionalParentAccounts: 360,
      familyLinks: 360,
      enrollments: 180,
      note: 'This seed refuses to coexist with real academic-year records.',
    }, null, 2));
    return;
  }

  const now = new Date();
  await academicYears.updateMany(
    { schoolId, name: { $in: demoYearNames }, isCurrent: true },
    { $set: { isCurrent: false, updatedAt: now } },
  );
  for (const year of demoYears) {
    await academicYears.updateOne(
      { schoolId, name: year.name },
      {
        $set: { ...year, updatedAt: now },
        $setOnInsert: { schoolId, createdAt: now },
      },
      { upsert: true },
    );
  }

  const savedYears = await academicYears
    .find({ schoolId, name: { $in: demoYearNames } })
    .toArray();
  const yearByName = new Map(savedYears.map((year) => [String(year.name), year]));
  if (demoYears.some((year) => !yearByName.has(year.name))) {
    throw new Error('Could not create both fictional academic years.');
  }

  const classByKey = new Map<string, { _id: Types.ObjectId }>();
  for (let yearIndex = 0; yearIndex < demoYears.length; yearIndex += 1) {
    const year = demoYears[yearIndex];
    for (const grade of [3, 4, 5]) {
      for (const section of ['A', 'B']) {
        const key = `${year.name}:${grade}:${section}`;
        const classId = new Types.ObjectId();
        await classes.updateOne(
          { schoolId, className: `Class ${grade}`, section, academicYear: year.name },
          {
            $set: {
              isActive: yearIndex === 1,
              description: 'FICTIONAL DEMO class for sample roster data',
              updatedAt: now,
            },
            $setOnInsert: {
              _id: classId,
              schoolId,
              className: `Class ${grade}`,
              section,
              academicYear: year.name,
              createdAt: now,
            },
          },
          { upsert: true },
        );
        const savedClass = await classes.findOne(
          { schoolId, className: `Class ${grade}`, section, academicYear: year.name },
          { projection: { _id: 1 } },
        );
        if (!savedClass) throw new Error('A fictional demo class could not be created.');
        classByKey.set(key, { _id: savedClass._id });
      }
    }
  }

  const demoPasswordHash = await bcrypt.hash(seedPassword!, 12);
  const demoStudentIds: Types.ObjectId[] = [];

  for (const plan of plans) {
    const suffix = String(plan.sequence).padStart(3, '0');
    const currentRecord = plan.yearRecords[plan.yearRecords.length - 1];
    const currentYearName = demoYears[currentRecord.yearIndex].name;
    const currentClass = classByKey.get(`${currentYearName}:${currentRecord.grade}:${plan.section}`);
    if (!currentClass) throw new Error('Could not find a class for a fictional demo student.');

    await students.updateOne(
      { schoolId, admissionNumber: plan.admissionNumber },
      {
        $set: {
          currentClassId: currentClass._id,
          status: currentRecord.grade === 5 && plan.yearRecords.length === 1 ? 'graduated' : 'active',
          updatedAt: now,
        },
        $setOnInsert: {
          schoolId,
          admissionNumber: plan.admissionNumber,
          firstName: 'Demo',
          middleName: '',
          lastName: `Student ${suffix}`,
          gender: ['female', 'male', 'other'][plan.sequence % 3],
          dateOfBirth: new Date(Date.UTC(2015 + (plan.sequence % 4), plan.sequence % 12, 1 + (plan.sequence % 27))),
          guardianName: `Demo Mother ${suffix}`,
          guardianPhone: 'SAMPLE-NOT-A-REAL-PHONE',
          guardianEmail: `mother-${suffix}@example.invalid`,
          address: demoAddress('Current address', suffix),
          permanentAddress: demoAddress('Permanent address', suffix),
          temporaryAddress: demoAddress('Temporary address', suffix),
          bloodGroup: bloodGroups[(plan.sequence - 1) % bloodGroups.length],
          hobbies: `FICTIONAL DEMO · ${hobbies[(plan.sequence - 1) % hobbies.length]}`,
          physicalConditions: physicalNotes[(plan.sequence - 1) % physicalNotes.length],
          mentalHealthConditions: supportNotes[(plan.sequence - 1) % supportNotes.length],
          admissionDate: demoYears[0].startDate,
          createdAt: now,
        },
      },
      { upsert: true },
    );

    const student = await students.findOne(
      { schoolId, admissionNumber: plan.admissionNumber },
      { projection: { _id: 1 } },
    );
    if (!student) throw new Error('A fictional demo student could not be created.');
    demoStudentIds.push(student._id);

    const contacts = [
      {
        role: 'mother',
        relationship: 'mother',
        label: `Demo Mother ${suffix}`,
        occupation: occupations[plan.sequence % occupations.length],
        employerName: employers[plan.sequence % employers.length],
      },
      {
        role: 'father',
        relationship: 'father',
        label: `Demo Father ${suffix}`,
        occupation: occupations[(plan.sequence + 1) % occupations.length],
        employerName: employers[(plan.sequence + 1) % employers.length],
      },
      {
        role: 'neighbor',
        relationship: 'neighbor',
        label: `Demo Neighbor ${suffix}`,
        occupation: 'Fictional neighborhood contact',
        employerName: 'Not recorded in fictional sample',
      },
    ];

    for (const contact of contacts) {
      const username = `demo-roster-${suffix}-${contact.role}`;
      const email = `${username}@example.invalid`;
      await users.updateOne(
        { schoolId, username },
        {
          $setOnInsert: {
            schoolId,
            username,
            email,
            displayName: contact.label,
            phoneNumber: `SAMPLE-NOT-A-REAL-PHONE-${suffix}`,
            occupation: `FICTIONAL DEMO · ${contact.occupation}`,
            employerName: `FICTIONAL DEMO · ${contact.employerName}`,
            workplaceAddress: demoAddress('Fictional workplace', suffix),
            permanentAddress: demoAddress('Family permanent address', suffix),
            temporaryAddress: demoAddress('Family temporary address', suffix),
            passwordHash: demoPasswordHash,
            role: 'parent',
            isActive: false,
            isEmailVerified: false,
            isPhoneVerified: false,
            mustChangePassword: true,
            createdAt: now,
            updatedAt: now,
          },
        },
        { upsert: true },
      );
      const parent = await users.findOne(
        { schoolId, username },
        { projection: { _id: 1 } },
      );
      if (!parent) throw new Error('A fictional demo family contact could not be created.');

      await parentLinks.updateOne(
        { schoolId, parentUserId: parent._id, studentId: student._id },
        {
          $setOnInsert: {
            schoolId,
            parentUserId: parent._id,
            studentId: student._id,
            relationship: contact.relationship,
            isPrimaryContact: contact.role === 'mother',
            canViewResults: true,
            canViewAttendance: true,
            canReceiveNotifications: true,
            createdAt: now,
          },
          $set: {
            isActive: true,
            updatedAt: now,
          },
        },
        { upsert: true },
      );
    }

    for (const record of plan.yearRecords) {
      const academicYear = demoYears[record.yearIndex];
      const academicYearDocument = yearByName.get(academicYear.name);
      const schoolClass = classByKey.get(`${academicYear.name}:${record.grade}:${plan.section}`);
      if (!academicYearDocument || !schoolClass) {
        throw new Error('Could not resolve a fictional demo enrollment reference.');
      }
      const enrollmentDate = new Date(academicYear.startDate.getTime() + 14 * 24 * 60 * 60 * 1000);
      const status = record.yearIndex === 0 ? 'completed' : 'active';
      await enrollments.updateOne(
        { schoolId, studentId: student._id, academicYearId: academicYearDocument._id },
        {
          $set: {
            classId: schoolClass._id,
            enrollmentType: record.enrollmentType,
            status,
            enrollmentDate,
            updatedAt: now,
            ...(status === 'completed' ? { completionDate: academicYear.endDate } : {}),
          },
          ...(status === 'active' ? { $unset: { completionDate: '' } } : {}),
          $setOnInsert: {
            schoolId,
            studentId: student._id,
            academicYearId: academicYearDocument._id,
            remarks: 'FICTIONAL DEMO enrollment record',
            statusHistory: [],
            createdAt: now,
          },
        },
        { upsert: true },
      );
    }
  }

  const demoStudents = await students
    .find({ schoolId, admissionNumber: /^DEMO-ROSTER-/ }, { projection: { _id: 1 } })
    .toArray();
  const demoStudentIdsSet = demoStudents.map((student) => student._id);
  const finalCounts = {
    fictionalStudents: demoStudents.length,
    fictionalParentAccounts: await users.countDocuments({ schoolId, username: /^demo-roster-/ }),
    familyLinks: await parentLinks.countDocuments({ schoolId, studentId: { $in: demoStudentIdsSet } }),
    enrollments: await enrollments.countDocuments({ schoolId, studentId: { $in: demoStudentIdsSet } }),
    classes: await classes.countDocuments({ schoolId, academicYear: { $in: demoYearNames }, description: 'FICTIONAL DEMO class for sample roster data' }),
    academicYears: await academicYears.countDocuments({ schoolId, name: { $in: demoYearNames } }),
  };

  console.log(JSON.stringify({ database: db.databaseName, school: school.name, result: finalCounts }, null, 2));
}

seedDemoRoster()
  .catch((error: unknown) => {
    console.error('Fictional roster seed failed:', error instanceof Error ? error.name : 'Unknown error');
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
