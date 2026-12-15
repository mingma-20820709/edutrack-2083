import bcrypt from 'bcryptjs';
import mongoose, { Types } from 'mongoose';
import { connectSeedDatabase, GRADE_SECTIONS, parseSchoolSeedArguments } from './seed-config.js';

const grades = GRADE_SECTIONS;
const teacherDefinitions = [
  { displayName: 'बिमला अधिकारी', username: 'bimala.adhikari' },
  { displayName: 'सरिता श्रेष्ठ', username: 'sarita.shrestha' },
  { displayName: 'सीता गुरुङ', username: 'sita.gurung' },
  { displayName: 'मीना राई', username: 'mina.rai' },
  { displayName: 'लक्ष्मी थापा', username: 'laxmi.thapa' },
  { displayName: 'कमला भट्टराई', username: 'kamala.bhattarai' },
  { displayName: 'अनिता कार्की', username: 'anita.karki' },
  { displayName: 'मनिषा श्रेष्ठ', username: 'manisha.shrestha' },
  { displayName: 'राम प्रसाद पौडेल', username: 'ram.poudel' },
  { displayName: 'हरि प्रसाद शर्मा', username: 'hari.sharma' },
  { displayName: 'बिजय गुरुङ', username: 'bijay.gurung' },
  { displayName: 'सुजन खड्का', username: 'sujan.khadka' },
  { displayName: 'प्रकाश अधिकारी', username: 'prakash.adhikari' },
  { displayName: 'रोशन लामा', username: 'roshan.lama' },
  { displayName: 'निर्मला केसी', username: 'nirmala.kc' },
  { displayName: 'दीपक आचार्य', username: 'deepak.acharya' },
] as const;

type SubjectDefinition = {
  name: string;
  suffix: string;
  subjectType: 'compulsory' | 'optional';
};

function subjectsForGrade(gradeIndex: number): SubjectDefinition[] {
  if (gradeIndex < 3) {
    return [
      { name: 'Nepali', suffix: 'NEP', subjectType: 'compulsory' },
      { name: 'English', suffix: 'ENG', subjectType: 'compulsory' },
      { name: 'Mathematics', suffix: 'MATH', subjectType: 'compulsory' },
      { name: 'Our Environment', suffix: 'ENV', subjectType: 'compulsory' },
      { name: 'Creative Arts', suffix: 'ART', subjectType: 'compulsory' },
      { name: 'Physical Education', suffix: 'PE', subjectType: 'compulsory' },
    ];
  }

  const subjects: SubjectDefinition[] = [
    { name: 'Nepali', suffix: 'NEP', subjectType: 'compulsory' },
    { name: 'English', suffix: 'ENG', subjectType: 'compulsory' },
    { name: 'Mathematics', suffix: 'MATH', subjectType: 'compulsory' },
    {
      name: gradeIndex < 6 ? 'Science and Environment' : 'Science and Technology',
      suffix: 'SCI',
      subjectType: 'compulsory',
    },
    { name: 'Social Studies', suffix: 'SOC', subjectType: 'compulsory' },
    { name: 'Health and Physical Education', suffix: 'HPE', subjectType: 'compulsory' },
    { name: 'Computer Science', suffix: 'COMP', subjectType: 'optional' },
  ];

  if (gradeIndex >= 6) {
    subjects.push({
      name: 'Optional Mathematics',
      suffix: 'OMATH',
      subjectType: 'optional',
    });
  }
  return subjects;
}

function parseArguments() {
  return parseSchoolSeedArguments(
    process.argv.slice(2),
    'npm run seed:academic-setup --',
  );
}

function splitName(displayName: string) {
  const parts = displayName.trim().split(/\s+/);
  const firstName = parts.shift();
  const lastName = parts.pop();
  if (!firstName || !lastName) {
    throw new Error(`Teacher display name must contain at least two words: ${displayName}`);
  }
  return { firstName, middleName: parts.join(' '), lastName };
}

async function seedAcademicSetup() {
  const { mode, schoolId } = parseArguments();
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) throw new Error('MONGODB_URI is not configured.');

  const db = await connectSeedDatabase(mongoUri);

  const schools = db.collection('schools');
  const users = db.collection('users');
  const academicYears = db.collection('academic_years');
  const classes = db.collection('schoolclasses');
  const subjects = db.collection('subjects');
  const teachers = db.collection('teachers');
  const assignments = db.collection('teacherassignments');
  const students = db.collection('students');
  const enrollments = db.collection('enrollments');

  const school = await schools.findOne(
    { _id: schoolId, isActive: true },
    { projection: { name: 1, code: 1, administratorId: 1 } },
  );
  if (!school) throw new Error('The requested active school was not found.');

  const activeAdministrator = school.administratorId
    ? Boolean(await users.findOne({
        _id: school.administratorId,
        schoolId,
        role: 'admin',
        isActive: true,
      }, { projection: { _id: 1 } }))
    : false;

  const yearRows = await academicYears.find({ schoolId }).toArray();
  const currentYears = yearRows.filter((year) => year.isCurrent === true);
  let academicYear = currentYears[0];
  let createAcademicYear = false;
  let activateExistingAcademicYear = false;
  let previousCurrentAcademicYear: { _id: Types.ObjectId; name: string } | undefined;

  if (currentYears.length > 1) {
    throw new Error('More than one academic year is marked current; resolve this before seeding.');
  }
  if (academicYear?.name === '2083-2084 DEMO (Fictional)') {
    previousCurrentAcademicYear = {
      _id: academicYear._id,
      name: academicYear.name,
    };
    const existingRealYear = yearRows.find((year) => year.name === '2083-2084');
    if (existingRealYear) {
      if (existingRealYear.status === 'completed') {
        throw new Error('The existing 2083-2084 year is completed and cannot be made current.');
      }
      academicYear = existingRealYear;
      activateExistingAcademicYear = true;
    } else {
      academicYear = {
        _id: new Types.ObjectId(),
        schoolId,
        name: '2083-2084',
        startDate: new Date('2026-04-14T00:00:00.000Z'),
        endDate: new Date('2027-04-13T23:59:59.999Z'),
        status: 'active',
        isCurrent: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      createAcademicYear = true;
    }
  } else if (!academicYear && yearRows.length === 0) {
    academicYear = {
      _id: new Types.ObjectId(),
      schoolId,
      name: '2083-2084',
      startDate: new Date('2026-04-14T00:00:00.000Z'),
      endDate: new Date('2027-04-13T23:59:59.999Z'),
      status: 'active',
      isCurrent: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    createAcademicYear = true;
  } else if (!academicYear) {
    throw new Error(
      'No current academic year is configured. Set one as current before running this seed.',
    );
  }

  const existingClasses = await classes.find({
    schoolId,
    academicYear: academicYear.name,
  }).toArray();
  const expectedGradeNames = new Set(grades.map((grade) => grade.className));
  const unexpectedActiveClasses = existingClasses.filter(
    (schoolClass) => schoolClass.isActive !== false
      && !expectedGradeNames.has(String(schoolClass.className)),
  );

  const classPlans = [];
  const classesToDeactivate: Array<{
    _id: Types.ObjectId;
    className: string;
    section: string;
    isActive: boolean;
  }> = [];

  // Reuse existing A/B class IDs for the new names so existing references remain valid.
  // A third legacy section is retained in MongoDB but made inactive, never deleted.
  for (const grade of grades) {
    const gradeExisting = existingClasses.filter(
      (schoolClass) => schoolClass.className === grade.className,
    );
    const usedExistingIds = new Set<string>();

    for (let sectionIndex = 0; sectionIndex < grade.sections.length; sectionIndex += 1) {
      const section = grade.sections[sectionIndex];
      const exactMatches = gradeExisting.filter(
        (schoolClass) => schoolClass.section === section,
      );
      if (exactMatches.length > 1) {
        throw new Error('Duplicate class records found for ' + grade.className + ' / ' + section + '.');
      }

      let existing = exactMatches.find(
        (schoolClass) => !usedExistingIds.has(String(schoolClass._id)),
      );
      if (!existing) {
        const legacySection = String.fromCharCode(65 + sectionIndex);
        const legacyMatches = gradeExisting.filter(
          (schoolClass) => schoolClass.section === legacySection
            && !usedExistingIds.has(String(schoolClass._id)),
        );
        if (legacyMatches.length > 1) {
          throw new Error('Duplicate legacy class records found for ' + grade.className + ' / ' + legacySection + '.');
        }
        existing = legacyMatches[0];
      }

      if (existing) usedExistingIds.add(String(existing._id));
      classPlans.push({
        _id: existing ? existing._id as Types.ObjectId : new Types.ObjectId(),
        className: grade.className,
        section,
        academicYear: academicYear.name,
        isActive: true,
        isNew: !existing,
        wasInactive: Boolean(existing && existing.isActive === false),
        previousSection: existing?.section,
        isRenamed: Boolean(existing && existing.section !== section),
      });
    }

    for (const existing of gradeExisting) {
      if (!usedExistingIds.has(String(existing._id))) {
        classesToDeactivate.push({
          _id: existing._id as Types.ObjectId,
          className: existing.className,
          section: existing.section,
          isActive: Boolean(existing.isActive),
        });
      }
    }
  }

  const obsoleteClassIds = classesToDeactivate.map((schoolClass) => schoolClass._id);
  const obsoleteStudentCount = obsoleteClassIds.length
    ? await students.countDocuments({
        schoolId,
        currentClassId: { $in: obsoleteClassIds },
        status: { $nin: ['inactive', 'transferred', 'graduated'] },
      })
    : 0;
  const obsoleteEnrollmentCount = obsoleteClassIds.length
    ? await enrollments.countDocuments({
        schoolId,
        academicYearId: academicYear._id,
        classId: { $in: obsoleteClassIds },
        status: 'active',
      })
    : 0;

  const teacherPlans = [];
  for (let index = 0; index < teacherDefinitions.length; index += 1) {
    const definition = teacherDefinitions[index];
    const account = await users.findOne(
      { username: definition.username },
      { projection: { _id: 1, schoolId: 1, role: 1, isActive: 1, displayName: 1 } },
    );
    if (
      account
      && (
        account.schoolId?.toString() !== schoolId.toString()
        || account.role !== 'teacher'
        || !account.isActive
      )
    ) {
      throw new Error(
        `Refusing to reuse inactive, wrong-role, or other-school account ${definition.username}.`,
      );
    }

    const userId = account?._id ?? new Types.ObjectId();
    const profile = await teachers.findOne(
      { schoolId, userId },
      { projection: { _id: 1, employeeId: 1, isActive: 1 } },
    );
    if (profile && !profile.isActive) {
      throw new Error(`Teacher profile ${profile.employeeId} is inactive; refusing to reactivate it.`);
    }
    const employeeId = `EDU-T${String(index + 1).padStart(3, '0')}`;
    const employeeConflict = await teachers.findOne({
      employeeId,
      userId: { $ne: userId },
    });
    if (employeeConflict) {
      throw new Error(`Employee ID ${employeeId} is already assigned to another teacher.`);
    }
    teacherPlans.push({
      ...definition,
      userId,
      employeeId,
      isNewAccount: !account,
      isNewProfile: !profile,
    });
  }

  const subjectPlans = [];
  for (let gradeIndex = 0; gradeIndex < grades.length; gradeIndex += 1) {
    const grade = grades[gradeIndex];
    const gradeClasses = classPlans.filter(
      (schoolClass) => schoolClass.className === grade.className && schoolClass.isActive,
    );
    for (const definition of subjectsForGrade(gradeIndex)) {
      const code = `${grade.code}-${definition.suffix}`;
      const existing = await subjects.findOne(
        { schoolId, code },
        { projection: { _id: 1, name: 1, subjectType: 1, isActive: 1, classIds: 1 } },
      );
      if (existing && (existing.name !== definition.name || existing.subjectType !== definition.subjectType)) {
        throw new Error(`Subject code ${code} already exists with different details.`);
      }
      subjectPlans.push({
        _id: existing?._id ?? new Types.ObjectId(),
        className: grade.className,
        code,
        name: definition.name,
        subjectType: definition.subjectType,
        classIds: gradeClasses.map((schoolClass) => schoolClass._id),
        isActive: existing?.isActive ?? true,
        isNew: !existing,
      });
    }
  }

  const inactiveSubjectPlans = subjectPlans.filter((subject) => !subject.isActive);
  const newAccounts = teacherPlans.filter((teacher) => teacher.isNewAccount);
  const newProfiles = teacherPlans.filter((teacher) => teacher.isNewProfile);
  const newClassCount = classPlans.filter((schoolClass) => schoolClass.isNew).length;
  const renamedClassCount = classPlans.filter((schoolClass) => schoolClass.isRenamed).length;
  const deactivatedClassCount = classesToDeactivate.filter((schoolClass) => schoolClass.isActive).length;
  const reactivatedClassCount = classPlans.filter((schoolClass) => schoolClass.wasInactive).length;
  const newSubjectCount = subjectPlans.filter((subject) => subject.isNew).length;
  const activeClasses = classPlans.filter((schoolClass) => schoolClass.isActive);
  const existingAssignmentRows = await assignments.find({
    schoolId,
    academicYearId: academicYear._id,
    classId: { $in: activeClasses.map((schoolClass) => schoolClass._id) },
  }, { projection: { classId: 1, subjectId: 1 } }).toArray();
  const existingAssignmentKeys = new Set(existingAssignmentRows.map((assignment) =>
    `${assignment.classId.toString()}:${assignment.subjectId.toString()}`,
  ));
  let newTeacherAllocationCount = 0;
  let preservedTeacherAllocationCount = 0;
  for (const schoolClass of activeClasses) {
    for (const subject of subjectPlans.filter((item) =>
      item.isActive && item.classIds.some((id) => id.toString() === schoolClass._id.toString()),
    )) {
      const key = `${schoolClass._id.toString()}:${subject._id.toString()}`;
      if (existingAssignmentKeys.has(key)) preservedTeacherAllocationCount += 1;
      else newTeacherAllocationCount += 1;
    }
  }

  if (mode === 'dry-run') {
    console.log(JSON.stringify({
      mode,
      database: db.databaseName,
      school: school.name,
      schoolCode: school.code,
      activeAdministrator,
      academicYear: academicYear.name,
      planned: {
        academicYear: createAcademicYear,
        activateExistingAcademicYear,
        previousCurrentAcademicYear: previousCurrentAcademicYear?.name,
        sections: activeClasses.length,
        sectionsToCreate: newClassCount,
        sectionsToRename: renamedClassCount,
        sectionsToDeactivate: deactivatedClassCount,
        sectionsToReactivate: reactivatedClassCount,
        unexpectedActiveClasses: unexpectedActiveClasses.map((schoolClass) => ({
          className: schoolClass.className,
          section: schoolClass.section,
        })),
        studentsInSectionsToDeactivate: obsoleteStudentCount,
        enrollmentsInSectionsToDeactivate: obsoleteEnrollmentCount,
        subjects: newSubjectCount,
        inactiveSubjects: inactiveSubjectPlans.map((subject) => ({
          code: subject.code,
          name: subject.name,
        })),
        teacherAccounts: newAccounts.length,
        teacherProfiles: newProfiles.length,
        teacherAllocations: newTeacherAllocationCount,
        preservedTeacherAllocations: preservedTeacherAllocationCount,
      },
    }));
    return;
  }

  if (unexpectedActiveClasses.length > 0) {
    throw new Error(
      'Unexpected active grade levels exist in this academic year: '
      + unexpectedActiveClasses.map((item) => item.className + ' ' + item.section).join(', ')
      + '. Resolve them before applying the 26-section roster; no database changes were made.',
    );
  }
  if (!activeAdministrator) {
    throw new Error('The school needs an active administrator before academic setup can be applied.');
  }
  if (inactiveSubjectPlans.length) {
    throw new Error(
      'Expected curriculum subjects are inactive. Activate or review them before applying: '
      + inactiveSubjectPlans.map((subject) => subject.code).join(', ')
      + '. No database changes were made.',
    );
  }
  const seedPassword = process.env.SEED_DEFAULT_PASSWORD;
  if (newAccounts.length && (!seedPassword || seedPassword.length < 12)) {
    throw new Error('Set SEED_DEFAULT_PASSWORD to a password of at least 12 characters before applying new teacher accounts; no database changes were made.');
  }
  if (obsoleteStudentCount > 0 || obsoleteEnrollmentCount > 0) {
    throw new Error(
      'Cannot retire legacy sections while they still contain students or active enrollments. ' +
      'Move those records to the two retained sections first; no database changes were made.',
    );
  }

  const now = new Date();
  if (previousCurrentAcademicYear) {
    await academicYears.updateOne(
      { schoolId, _id: previousCurrentAcademicYear._id, isCurrent: true },
      { $set: { isCurrent: false, updatedAt: now } },
    );
  }
  if (activateExistingAcademicYear) {
    await academicYears.updateOne(
      { schoolId, _id: academicYear._id },
      { $set: { isCurrent: true, status: 'active', updatedAt: now } },
    );
  }
  if (createAcademicYear) {
    await academicYears.insertOne(academicYear);
  }
  for (const schoolClass of classesToDeactivate) {
    await classes.updateOne(
      { schoolId, _id: schoolClass._id },
      { $set: { isActive: false, updatedAt: now } },
    );
  }

  for (const schoolClass of classPlans.filter((item) => item.isRenamed || item.wasInactive)) {
    await classes.updateOne(
      { schoolId, _id: schoolClass._id },
      { $set: { section: schoolClass.section, isActive: true, updatedAt: now } },
    );
  }

  for (const schoolClass of classPlans.filter((item) => item.isNew)) {
    await classes.insertOne({
      _id: schoolClass._id,
      schoolId,
      className: schoolClass.className,
      section: schoolClass.section,
      academicYear: schoolClass.academicYear,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    });
  }

  const credentials: Array<{ username: string; password: string }> = [];
  for (const teacher of newAccounts) {
    const passwordHash = await bcrypt.hash(seedPassword!, 12);
    await users.insertOne({
      _id: teacher.userId,
      schoolId,
      username: teacher.username,
      displayName: teacher.displayName,
      passwordHash,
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

  for (const teacher of newProfiles) {
    await teachers.insertOne({
      _id: new Types.ObjectId(),
      schoolId,
      userId: teacher.userId,
      employeeId: teacher.employeeId,
      ...splitName(teacher.displayName),
      isActive: true,
      createdAt: now,
      updatedAt: now,
    });
  }

  for (const subject of subjectPlans) {
    if (subject.isNew) {
      await subjects.insertOne({
        _id: subject._id,
        schoolId,
        code: subject.code,
        name: subject.name,
        subjectType: subject.subjectType,
        classIds: subject.classIds,
        isActive: true,
        createdAt: now,
        updatedAt: now,
      });
    } else {
      const obsoleteIdsForGrade = classesToDeactivate
        .filter((schoolClass) => schoolClass.className === subject.className)
        .map((schoolClass) => schoolClass._id);
      if (obsoleteIdsForGrade.length) {
        await subjects.updateOne(
          { schoolId, _id: subject._id },
          { $pull: { classIds: { $in: obsoleteIdsForGrade } }, $set: { updatedAt: now } },
        );
      }
      if (subject.classIds.length) {
        await subjects.updateOne(
          { schoolId, _id: subject._id },
          {
            $addToSet: { classIds: { $each: subject.classIds } },
            $set: { updatedAt: now },
          },
        );
      }
    }
  }

  const profileByUserId = new Map<string, Types.ObjectId>();
  for (const teacher of teacherPlans) {
    let profile = await teachers.findOne(
      { schoolId, userId: teacher.userId },
      { projection: { _id: 1 } },
    );
    if (!profile) throw new Error(`Teacher profile was not created for ${teacher.username}.`);
    profileByUserId.set(teacher.userId.toString(), profile._id);
  }

  if (obsoleteClassIds.length) {
    await assignments.updateMany(
      { schoolId, academicYearId: academicYear._id, classId: { $in: obsoleteClassIds } },
      { $set: { isActive: false, updatedAt: now } },
    );
  }

  let insertedAllocations = 0;
  let preservedAllocations = 0;
  for (let classIndex = 0; classIndex < classPlans.length; classIndex += 1) {
    const schoolClass = classPlans[classIndex];
    if (!schoolClass.isActive) continue;
    for (const subject of subjectPlans.filter((item) =>
      item.isActive && item.classIds.some((id) => id.toString() === schoolClass._id.toString()),
    )) {
      const existing = await assignments.findOne({
        schoolId,
        classId: schoolClass._id,
        subjectId: subject._id,
        academicYearId: academicYear._id,
      });
      if (existing) {
        preservedAllocations += 1;
        continue;
      }
      const gradeIndex = grades.findIndex((grade) => grade.className === schoolClass.className);
      const subjectIndex = subjectsForGrade(gradeIndex).findIndex(
        (definition) => `${grades[gradeIndex].code}-${definition.suffix}` === subject.code,
      );
      const teacherIndex = (gradeIndex * 3 + subjectIndex + classIndex) % teacherPlans.length;
      const teacher = teacherPlans[teacherIndex];
      const teacherId = profileByUserId.get(teacher.userId.toString());
      if (!teacherId) throw new Error(`Teacher profile was not found for ${teacher.username}.`);

      const result = await assignments.updateOne(
        {
          schoolId,
          classId: schoolClass._id,
          subjectId: subject._id,
          academicYearId: academicYear._id,
        },
        {
          $setOnInsert: {
            schoolId,
            classId: schoolClass._id,
            subjectId: subject._id,
            academicYearId: academicYear._id,
            teacherId,
            isActive: true,
            createdAt: now,
            updatedAt: now,
          },
        },
        { upsert: true },
      );
      if (result.upsertedCount) insertedAllocations += 1;
      else preservedAllocations += 1;
    }
  }

  console.log(JSON.stringify({
    mode,
    database: db.databaseName,
    school: school.name,
    schoolCode: school.code,
    activeAdministrator,
    academicYear: academicYear.name,
    created: {
      academicYear: createAcademicYear,
      sections: activeClasses.length,
      sectionsCreated: newClassCount,
      sectionsRenamed: renamedClassCount,
      sectionsDeactivated: deactivatedClassCount,
      sectionsReactivated: reactivatedClassCount,
      subjects: newSubjectCount,
      teacherAccounts: newAccounts.length,
      teacherProfiles: newProfiles.length,
      teacherAllocations: insertedAllocations,
    },
    previousCurrentAcademicYear: previousCurrentAcademicYear?.name,
    preserved: { teacherAllocations: preservedAllocations },
    oneTimeCredentials: credentials,
  }));
}

seedAcademicSetup()
  .catch((error: unknown) => {
    console.error(
      'Academic setup seed failed:',
      error instanceof Error ? error.message : 'Unknown error',
    );
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
