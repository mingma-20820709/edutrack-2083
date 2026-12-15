import bcrypt from 'bcryptjs';
import type { AnyBulkWriteOperation } from 'mongodb';
import mongoose, { Types } from 'mongoose';
import { connectSeedDatabase, GRADE_SECTIONS } from './seed-config.js';

// Synthetic Nepali sample data for portal walkthroughs. These are not real people.
const studentsPerSection = 20;
const expectedSections = GRADE_SECTIONS;
const expectedSectionKeys: string[] = [];
const expectedSectionOrder = new Map<string, number>();
for (const grade of expectedSections) {
  for (const section of grade.sections) {
    const key = grade.className + ':' + section;
    expectedSectionOrder.set(key, expectedSectionKeys.length);
    expectedSectionKeys.push(key);
  }
}
const givenNames = [
  { first: 'Aarav', np: 'आरव', last: 'Shrestha', lastNp: 'श्रेष्ठ' },
  { first: 'Aayusha', np: 'आयुषा', last: 'Gurung', lastNp: 'गुरुङ' },
  { first: 'Bibek', np: 'विवेक', last: 'Tamang', lastNp: 'तामाङ' },
  { first: 'Prakriti', np: 'प्रकृति', last: 'Rai', lastNp: 'राई' },
  { first: 'Sujan', np: 'सुजन', last: 'Khadka', lastNp: 'खड्का' },
  { first: 'Nisha', np: 'निशा', last: 'Thapa', lastNp: 'थापा' },
  { first: 'Roshan', np: 'रोशन', last: 'Lama', lastNp: 'लामा' },
  { first: 'Sanjana', np: 'सञ्जना', last: 'Adhikari', lastNp: 'अधिकारी' },
  { first: 'Manish', np: 'मनिष', last: 'Poudel', lastNp: 'पौडेल' },
  { first: 'Sabina', np: 'सबिना', last: 'Karki', lastNp: 'कार्की' },
  { first: 'Suman', np: 'सुमन', last: 'Bista', lastNp: 'बिष्ट' },
  { first: 'Anusha', np: 'अनुषा', last: 'Bhattarai', lastNp: 'भट्टराई' },
  { first: 'Prabin', np: 'प्रविण', last: 'Magar', lastNp: 'मगर' },
  { first: 'Rojina', np: 'रोजिना', last: 'KC', lastNp: 'केसी' },
  { first: 'Niraj', np: 'निरज', last: 'Ghimire', lastNp: 'घिमिरे' },
  { first: 'Asmita', np: 'अस्मिता', last: 'Maharjan', lastNp: 'महर्जन' },
  { first: 'Kiran', np: 'किरण', last: 'Rana', lastNp: 'राना' },
  { first: 'Samiksha', np: 'समीक्षा', last: 'Shah', lastNp: 'शाह' },
  { first: 'Dipesh', np: 'दिपेश', last: 'Acharya', lastNp: 'आचार्य' },
  { first: 'Puja', np: 'पूजा', last: 'Limbu', lastNp: 'लिम्बू' },
  { first: 'Amit', np: 'अमित', last: 'Basnet', lastNp: 'बस्नेत' },
  { first: 'Srijana', np: 'सृजना', last: 'Pariyar', lastNp: 'परियार' },
  { first: 'Ramesh', np: 'रमेश', last: 'Yadav', lastNp: 'यादव' },
  { first: 'Menuka', np: 'मेनुका', last: 'Koirala', lastNp: 'कोइराला' },
] as const;

const fathers = [
  { name: 'Ramesh', np: 'रमेश' }, { name: 'Bikash', np: 'विकास' },
  { name: 'Hari', np: 'हरि' }, { name: 'Milan', np: 'मिलन' },
  { name: 'Suresh', np: 'सुरेश' }, { name: 'Rajendra', np: 'राजेन्द्र' },
] as const;
const mothers = [
  { name: 'Sita', np: 'सीता' }, { name: 'Mina', np: 'मीना' },
  { name: 'Laxmi', np: 'लक्ष्मी' }, { name: 'Bimala', np: 'बिमला' },
  { name: 'Kamala', np: 'कमला' }, { name: 'Sarita', np: 'सरिता' },
] as const;
const locations = ['Kathmandu', 'Lalitpur', 'Bhaktapur', 'Pokhara', 'Dhulikhel', 'Banepa'];

function readArgs() {
  const args = process.argv.slice(2);
  const mode = args.includes('--apply') ? 'apply' : args.includes('--dry-run') ? 'dry-run' : undefined;
  const schoolId = args.find((value) => !value.startsWith('--'));
  if (!mode || !schoolId || !Types.ObjectId.isValid(schoolId) || args.length !== 2) {
    throw new Error('Usage: npm run seed:nepali-students -- --dry-run|--apply <school-id>');
  }
  return { mode, schoolId: new Types.ObjectId(schoolId) };
}

async function seed() {
  const { mode, schoolId } = readArgs();
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is not configured.');
  const db = await connectSeedDatabase(uri);

  const schools = db.collection('schools');
  const users = db.collection('users');
  const academicYears = db.collection('academic_years');
  const classes = db.collection('schoolclasses');
  const students = db.collection('students');
  const enrollments = db.collection('enrollments');
  const parentLinks = db.collection('parent_student_links');
  const school = await schools.findOne({ _id: schoolId, isActive: true }, { projection: { name: 1 } });
  if (!school) throw new Error('Active school not found.');
  const year = await academicYears.findOne({ schoolId, isCurrent: true, status: 'active' });
  if (!year) throw new Error('No current active academic year found. Run academic setup first.');
  const classList = await classes.find({
    schoolId,
    academicYear: year.name,
    isActive: true,
  }).toArray();
  const actualSectionKeys = classList.map(
    (schoolClass) => schoolClass.className + ':' + schoolClass.section,
  );
  const expectedSectionSet = new Set(expectedSectionKeys);
  const actualSectionSet = new Set(actualSectionKeys);
  const missingSections = expectedSectionKeys.filter((key) => !actualSectionSet.has(key));
  const unexpectedSections = actualSectionKeys.filter((key) => !expectedSectionSet.has(key));
  if (
    classList.length !== expectedSectionKeys.length
    || actualSectionSet.size !== actualSectionKeys.length
    || missingSections.length > 0
    || unexpectedSections.length > 0
  ) {
    throw new Error(
      'Academic setup must contain exactly 26 active named sections before student seeding. '
      + 'Missing: ' + (missingSections.join(', ') || 'none')
      + '. Unexpected: ' + (unexpectedSections.join(', ') || 'none')
      + '. Run the academic setup seed first and review its dry-run output.',
    );
  }
  classList.sort((left, right) => {
    const leftKey = left.className + ':' + left.section;
    const rightKey = right.className + ':' + right.section;
    return (expectedSectionOrder.get(leftKey) ?? Number.MAX_SAFE_INTEGER)
      - (expectedSectionOrder.get(rightKey) ?? Number.MAX_SAFE_INTEGER);
  });
  const administrator = await users.findOne({ schoolId, role: 'admin', isActive: true });
  if (!administrator) throw new Error('The school does not have an active administrator.');

  const totalTarget = classList.length * studentsPerSection;
  const expectedAdmissionNumbers = Array.from(
    { length: totalTarget },
    (_, index) => `NP-SAMPLE-2083-${String(index + 1).padStart(3, '0')}`,
  );
  const existingSampleAdmissions = await students.find(
    { schoolId, admissionNumber: /^NP-SAMPLE-2083-/ },
    { projection: { admissionNumber: 1 } },
  ).toArray();
  const globalAdmissionMatches = await students.find(
    { admissionNumber: { $in: expectedAdmissionNumbers } },
    { projection: { schoolId: 1, admissionNumber: 1 } },
  ).toArray();
  const crossSchoolAdmissions = globalAdmissionMatches.filter(
    (student) => student.schoolId?.toString() !== schoolId.toString(),
  );
  if (crossSchoolAdmissions.length) {
    throw new Error(
      'Sample admission numbers already belong to another school: '
      + crossSchoolAdmissions.map((student) => String(student.admissionNumber)).join(', '),
    );
  }

  const expectedAccounts = Array.from({ length: totalTarget }, (_, index) => {
    const suffix = String(index + 1).padStart(3, '0');
    return [
      { username: `np-student-${suffix}`, role: 'student' },
      { username: `np-parent-f-${suffix}`, role: 'parent' },
      { username: `np-parent-m-${suffix}`, role: 'parent' },
    ];
  }).flat();
  const expectedUsernames = expectedAccounts.map((account) => account.username);
  const existingAccounts = await users.find(
    { username: { $in: expectedUsernames } },
    { projection: { schoolId: 1, username: 1, role: 1, isActive: 1 } },
  ).toArray();
  const expectedRoleByUsername = new Map(
    expectedAccounts.map((account) => [account.username, account.role]),
  );
  const expectedEmailSet = new Set(
    expectedUsernames.map((username) => `${username}@sample.edutrack.invalid`),
  );
  const emailCollisions = await users.find(
    { email: { $in: [...expectedEmailSet] } },
    { projection: { schoolId: 1, username: 1, email: 1 } },
  ).toArray();
  for (const account of emailCollisions) {
    if (
      account.schoolId?.toString() !== schoolId.toString()
      || !expectedEmailSet.has(String(account.email))
      || !expectedUsernames.includes(String(account.username))
    ) {
      throw new Error(
        'A generated sample email already belongs to another account: ' + String(account.email) + '.',
      );
    }
  }
  for (const account of existingAccounts) {
    if (
      account.schoolId?.toString() !== schoolId.toString()
      || account.role !== expectedRoleByUsername.get(String(account.username))
      || account.isActive === false
    ) {
      throw new Error(
        'Sample login already exists with a different school, role, or inactive status: '
        + String(account.username) + '.',
      );
    }
  }
  const expectedAdmissions = new Set(expectedAdmissionNumbers);
  const unexpectedSampleAdmissions = existingSampleAdmissions
    .map((student) => String(student.admissionNumber))
    .filter((admissionNumber) => !expectedAdmissions.has(admissionNumber));
  if (unexpectedSampleAdmissions.length) {
    throw new Error(
      'Unexpected sample admission numbers exist outside the 520-student plan: '
      + unexpectedSampleAdmissions.join(', ')
      + '. Reconcile these sample records before seeding.',
    );
  }
  const existingAdmissionSet = new Set(
    existingSampleAdmissions.map((student) => String(student.admissionNumber)),
  );
  const existingCount = expectedAdmissionNumbers.filter((number) => existingAdmissionSet.has(number)).length;
  if (mode === 'dry-run') {
    console.log(JSON.stringify({
      mode,
      database: db.databaseName,
      school: school.name,
      academicYear: year.name,
      sections: classList.length,
      sectionNamesByGrade: expectedSections,
      studentsPerSection,
      targetStudents: totalTarget,
      existingStudents: existingCount,
      studentsToAdd: totalTarget - existingCount,
      studentAccountsToEnsure: totalTarget,
      parentAccountsToEnsure: totalTarget * 2,
    }, null, 2));
    return;
  }

  const seedPassword = process.env.SEED_DEFAULT_PASSWORD;
  if (!seedPassword || seedPassword.length < 12) {
    throw new Error('Set SEED_DEFAULT_PASSWORD to a password of at least 12 characters for local seed runs.');
  }
  const now = new Date();
  const passwordHash = await bcrypt.hash(seedPassword, 12);
  const plans = Array.from({ length: totalTarget }, (_, index) => {
    const personIndex = index % givenNames.length;
    const person = givenNames[personIndex];
    const surname = givenNames[(personIndex + Math.floor(index / givenNames.length)) % givenNames.length];
    const suffix = String(index + 1).padStart(3, '0');
    const father = fathers[index % fathers.length];
    const mother = mothers[index % mothers.length];
    const location = locations[index % locations.length];
    const fullPerson = { ...person, last: surname.last, lastNp: surname.lastNp };
    const fatherPhoneNumber = `980000${String(1000 + index * 2).slice(-4)}`;
    const motherPhoneNumber = `980000${String(1001 + index * 2).slice(-4)}`;
    const fatherName = `${father.name} ${fullPerson.last}`;
    const motherName = `${mother.name} ${fullPerson.last}`;
    const fatherUsername = `np-parent-f-${suffix}`;
    const motherUsername = `np-parent-m-${suffix}`;
    const studentUsername = `np-student-${suffix}`;
    const emailDomain = 'sample.edutrack.invalid';
    return {
      index,
      suffix,
      person: fullPerson,
      father,
      mother,
      location,
      fatherName,
      motherName,
      fatherPhoneNumber,
      motherPhoneNumber,
      fatherUsername,
      motherUsername,
      studentUsername,
      emailDomain,
      admissionNumber: `NP-SAMPLE-2083-${suffix}`,
      schoolClass: classList[Math.floor(index / studentsPerSection)],
      gender: index % 2 === 0 ? 'male' : 'female' };
  });
  const usernames = plans.flatMap((plan) => [plan.studentUsername, plan.fatherUsername, plan.motherUsername]);
  const existingUsers = await users.find(
    { schoolId, username: { $in: usernames } },
    { projection: { _id: 1, username: 1, role: 1, isActive: 1 } },
  ).toArray();
  for (const user of existingUsers) {
    const username = String(user.username);
    const expectedRole = username.startsWith('np-student-') ? 'student' : 'parent';
    if (user.role !== expectedRole || user.isActive === false) {
      throw new Error(
        'Refusing to reuse inactive or wrong-role sample account: ' + username + '.',
      );
    }
  }
  const userIdByName = new Map(existingUsers.map((user) => [String(user.username), user._id]));
  const admissionNumbers = plans.map((plan) => plan.admissionNumber);
  const existingStudents = await students.find(
    { admissionNumber: { $in: admissionNumbers } },
    { projection: { _id: 1, admissionNumber: 1, schoolId: 1, userId: 1 } },
  ).toArray();
  const crossSchoolStudents = existingStudents.filter(
    (student) => student.schoolId?.toString() !== schoolId.toString(),
  );
  if (crossSchoolStudents.length) {
    throw new Error(
      'Sample admission numbers already belong to another school: '
      + crossSchoolStudents.map((item) => String(item.admissionNumber)).join(', '),
    );
  }
  const studentIdByAdmission = new Map(existingStudents.map((student) => [String(student.admissionNumber), student._id]));
  const existingStudentUserByAdmission = new Map(
    existingStudents.map((student) => [String(student.admissionNumber), student.userId?.toString()]),
  );
  for (const plan of plans) {
    const existingUserId = existingStudentUserByAdmission.get(plan.admissionNumber);
    const expectedUserId = userIdByName.get(plan.studentUsername)?.toString();
    if (existingUserId && (!expectedUserId || existingUserId !== expectedUserId)) {
      throw new Error(
        'Student ' + plan.admissionNumber
        + ' is already linked to a different or missing login account. Reconcile the account before seeding.',
      );
    }
  }
  const userOperations: AnyBulkWriteOperation[] = [];
  const studentOperations: AnyBulkWriteOperation[] = [];
  const parentLinkOperations: AnyBulkWriteOperation[] = [];
  const enrollmentOperations: AnyBulkWriteOperation[] = [];

  for (const plan of plans) {
    const {
      index,
      person,
      father,
      mother,
      location,
      fatherName,
      motherName,
      fatherPhoneNumber,
      motherPhoneNumber,
      fatherUsername,
      motherUsername,
      studentUsername,
      emailDomain,
      admissionNumber,
      schoolClass,
      gender,
      suffix,
    } = plan;
    const studentUserId = userIdByName.get(studentUsername) ?? new Types.ObjectId();
    const fatherUserId = userIdByName.get(fatherUsername) ?? new Types.ObjectId();
    const motherUserId = userIdByName.get(motherUsername) ?? new Types.ObjectId();
    const studentId = studentIdByAdmission.get(admissionNumber) ?? new Types.ObjectId();
    for (const [accountIndex, username, displayName, displayNameNepali, role] of [
      [0, studentUsername, `${person.first} ${person.last}`, `${person.np} ${person.lastNp}`, 'student'],
      [1, fatherUsername, fatherName, `${father.np} ${person.lastNp}`, 'parent'],
      [2, motherUsername, motherName, `${mother.np} ${person.lastNp}`, 'parent'],
    ] as const) {
      const userId = accountIndex === 0 ? studentUserId : accountIndex === 1 ? fatherUserId : motherUserId;
      userOperations.push({ updateOne: { filter: { schoolId, username }, update: { $setOnInsert: {
        _id: userId, schoolId, username, email: `${username}@${emailDomain}`, displayName, displayNameNepali,
        ...(role === 'parent' ? {
          phoneNumber: accountIndex === 1 ? fatherPhoneNumber : motherPhoneNumber,
          occupation: ['Teacher', 'Small business owner', 'Agriculture', 'Health worker'][index % 4],
          employerName: ['Local school', 'Family business', 'Family farm', 'Community clinic'][index % 4],
          workplaceAddress: `${location}, Nepal`, permanentAddress: `${location}, Ward ${(index % 10) + 1}, Nepal`,
          temporaryAddress: `${location}, Ward ${(index % 10) + 1}, Nepal`,
          spouseName: accountIndex === 1 ? motherName : fatherName,
          spousePhoneNumber: accountIndex === 1 ? motherPhoneNumber : fatherPhoneNumber,
        } : {}),
        passwordHash, role, isActive: true, isEmailVerified: false, isPhoneVerified: false,
        mustChangePassword: true, createdAt: now, updatedAt: now,
      } }, upsert: true } });
    }
    studentOperations.push({ updateOne: { filter: { schoolId, admissionNumber }, update: {
      $set: {
        currentClassId: schoolClass._id,
        rollNumber: (index % studentsPerSection) + 1,
        userId: studentUserId,
        status: 'active',
        updatedAt: now,
      },
      $setOnInsert: {
      _id: studentId, schoolId, admissionNumber, firstName: person.first, middleName: '', lastName: person.last,
      nameNepali: `${person.np} ${person.lastNp}`, gender,
      dateOfBirth: new Date(Date.UTC(2013 + (index % 7), index % 12, 5 + (index % 22))),
      guardianName: motherName, guardianNameNepali: `${mother.np} ${person.lastNp}`,
      guardianEmail: `${motherUsername}@${emailDomain}`, guardianPhone: `980000${String(1000 + index).slice(-4)}`,
      address: `${location}, Ward ${(index % 10) + 1}, Nepal`, permanentAddress: `${location}, Ward ${(index % 10) + 1}, Nepal`,
      temporaryAddress: `${location}, Ward ${(index % 10) + 1}, Nepal`, livesWith: 'Both parents',
      bloodGroup: ['A+', 'B+', 'O+', 'AB+'][index % 4], status: 'active',
      admissionDate: now, createdAt: now, updatedAt: now,
    } }, upsert: true } });
    for (const [parentUserId, relationship, primary] of [
      [fatherUserId, 'father', false], [motherUserId, 'mother', true],
    ] as const) {
      parentLinkOperations.push({ updateOne: { filter: { schoolId, parentUserId, studentId }, update: { $setOnInsert: {
        schoolId, parentUserId, studentId, relationship, isPrimaryContact: primary, canViewResults: true,
        canViewAttendance: true, canReceiveNotifications: true,
        remarks: 'Synthetic Nepali portal sample record', createdAt: now,
      } }, $set: { isActive: true, updatedAt: now }, upsert: true } });
    }
    enrollmentOperations.push({ updateOne: { filter: { schoolId, studentId, academicYearId: year._id }, update: {
      $set: { classId: schoolClass._id, status: 'active', updatedAt: now },
      $setOnInsert: {
      schoolId, studentId, academicYearId: year._id, enrollmentType: 'new',
      enrollmentDate: now, statusHistory: [],
      remarks: 'Synthetic Nepali portal sample record', createdAt: now, updatedAt: now,
    } }, upsert: true } });
  }

  await users.bulkWrite(userOperations, { ordered: false });
  await students.bulkWrite(studentOperations, { ordered: false });
  await parentLinks.bulkWrite(parentLinkOperations, { ordered: false });
  await enrollments.bulkWrite(enrollmentOperations, { ordered: false });
  const verification = await students.aggregate([
    { $match: { schoolId, admissionNumber: /^NP-SAMPLE-2083-/ } },
    { $group: { _id: '$currentClassId', count: { $sum: 1 } } },
  ]).toArray();
  if (verification.length !== classList.length || verification.some((section) => section.count !== studentsPerSection)) {
    throw new Error('Post-seed verification failed: every active section must have exactly 20 sample students.');
  }
  console.log(JSON.stringify({
    database: db.databaseName,
    school: school.name,
    academicYear: year.name,
    sampleData: true,
    password: 'SEED_DEFAULT_PASSWORD (shared)',
    accountRole: 'student / parent',
    loginPath: '/login',
    sections: classList.length,
    sectionNamesByGrade: expectedSections,
    studentsPerSection,
    totalStudents: totalTarget,
    studentAccounts: totalTarget,
    parentAccounts: totalTarget * 2,
    newStudentsAdded: totalTarget - existingCount,
  }, null, 2));
}

seed()
  .catch((error: unknown) => {
    console.error('Nepali sample student seed failed:', error instanceof Error ? error.message : 'Unknown error');
    process.exitCode = 1;
  })
  .finally(async () => { await mongoose.disconnect(); });
