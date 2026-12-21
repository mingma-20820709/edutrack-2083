import mongoose, { Types } from 'mongoose';

type AuditIssue = { area: string; message: string };

function requiredObjectId(name: string): Types.ObjectId {
  const value = process.env.E2E_SCHOOL_ID?.trim();
  if (!value || !Types.ObjectId.isValid(value)) {
    throw new Error(`E2E_SCHOOL_ID must be a valid school ObjectId (missing/invalid: ${name}).`);
  }
  return new Types.ObjectId(value);
}

function id(value: unknown): string {
  return value ? String(value) : '';
}

async function runSchoolIntegrationAudit() {
  const schoolId = requiredObjectId('school');
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) throw new Error('MONGODB_URI must point to the dedicated school-data test database.');

  await mongoose.connect(mongoUri);
  try {
    const db = mongoose.connection.db;
    if (!db) throw new Error('MongoDB connection is unavailable.');
    const databaseName = mongoose.connection.name;
    const expectedDatabase = process.env.E2E_DB_NAME?.trim();
    if (!expectedDatabase || databaseName !== expectedDatabase) {
      throw new Error('Refusing to audit: set E2E_DB_NAME to the exact dedicated test database name.');
    }
    if (!/(test|e2e|staging)/i.test(databaseName)) {
      throw new Error('Refusing to audit a database whose name does not identify it as test/e2e/staging.');
    }

    const collection = (name: string) => db.collection<Record<string, any>>(name);
    const issues: AuditIssue[] = [];
    const counts: Record<string, number> = {};
    const check = (condition: unknown, area: string, message: string) => {
      if (!condition) issues.push({ area, message });
    };

    const school = await collection('schools').findOne({ _id: schoolId, isActive: true });
    check(Boolean(school), 'school', 'Active school record was not found.');
    if (!school) throw new Error('The requested active school does not exist in the test database.');

    const currentYears = await collection('academic_years')
      .find({ schoolId, isCurrent: true }).toArray();
    check(currentYears.length === 1, 'academic year', `Expected exactly one current academic year; found ${currentYears.length}.`);
    const year = currentYears[0];
    if (!year) throw new Error('Cannot continue without exactly one current academic year.');
    counts.academicYears = currentYears.length;

    const [classes, students, enrollments, teachers, subjects, assignments, periods, timetables, houses, events, parentLinks] =
      await Promise.all([
        collection('schoolclasses').find({ schoolId, academicYear: year.name, isActive: true }).toArray(),
        collection('students').find({ schoolId, status: 'active' }).toArray(),
        collection('enrollments').find({ schoolId, academicYearId: year._id, status: 'active' }).toArray(),
        collection('teachers').find({ schoolId, isActive: true }).toArray(),
        collection('subjects').find({ schoolId, isActive: true }).toArray(),
        collection('teacherassignments').find({ schoolId, academicYearId: year._id, isActive: true }).toArray(),
        collection('academic_periods').find({ academicYearId: year._id, sessionType: 'regular', isActive: true }).toArray(),
        collection('timetables').find({ schoolId, academicYearId: year._id, sessionType: 'regular', status: 'published' }).toArray(),
        collection('houses').find({ schoolId, isActive: true }).toArray(),
        collection('quiz_events').find({ schoolId, academicYearId: year._id }).toArray(),
        collection('parent_student_links').find({ schoolId, isActive: true }).toArray(),
      ]);

    counts.classes = classes.length;
    counts.activeStudents = students.length;
    counts.activeEnrollments = enrollments.length;
    counts.activeTeacherProfiles = teachers.length;
    counts.activeSubjects = subjects.length;
    counts.activeTeacherAssignments = assignments.length;
    counts.regularPeriods = periods.length;
    counts.publishedRegularTimetables = timetables.length;
    counts.activeHouses = houses.length;
    counts.competitionEvents = events.length;
    counts.activeParentStudentLinks = parentLinks.length;

    check(classes.length > 0, 'classes', 'No active class sections found for the current academic year.');
    check(students.length > 0, 'students', 'No active students found for this school.');
    check(enrollments.length > 0, 'enrollments', 'No active student enrollments found for the current academic year.');
    check(teachers.length > 0, 'teachers', 'No active teacher profiles found.');
    check(subjects.length > 0, 'subjects', 'No active subjects found.');
    check(assignments.length > 0, 'teacher assignments', 'No active teacher-subject-class assignments found for the current year.');
    check(periods.length > 0, 'periods', 'No active regular-session periods found.');
    check(timetables.length > 0, 'timetable', 'No published regular-session timetables found.');
    check(houses.length > 0, 'houses', 'No active houses found.');
    check(events.length > 0, 'competition events', 'No quiz competition events found for the current year.');

    const classById = new Map(classes.map((row) => [id(row._id), row]));
    const studentById = new Map(students.map((row) => [id(row._id), row]));
    const teacherById = new Map(teachers.map((row) => [id(row._id), row]));
    const subjectById = new Map(subjects.map((row) => [id(row._id), row]));
    const periodById = new Map(periods.map((row) => [id(row._id), row]));
    const assignmentKeys = new Set(assignments.map((row) =>
      [id(row.teacherId), id(row.classId), id(row.subjectId), id(row.academicYearId)].join(':'),
    ));

    const teacherUserIds = teachers.map((row) => row.userId).filter(Boolean);
    const classTeacherUserIds = classes.map((row) => row.classTeacherId).filter(Boolean);
    const parentUserIds = parentLinks.map((row) => row.parentUserId).filter(Boolean);
    const parentStudentIds = parentLinks.map((row) => row.studentId).filter(Boolean);
    const teacherAccounts = teacherUserIds.length
      ? await collection('users').find({
          _id: { $in: teacherUserIds },
          schoolId,
          role: 'teacher',
          isActive: true,
        }).project({ _id: 1 }).toArray()
      : [];
    const validTeacherAccounts = new Set(teacherAccounts.map((row) => id(row._id)));
    check(validTeacherAccounts.size === teachers.length, 'teacher accounts', 'One or more active teacher profiles do not have an active teacher login.');

    const classTeacherAccounts = classTeacherUserIds.length
      ? await collection('users').find({ _id: { $in: classTeacherUserIds }, schoolId, role: 'teacher', isActive: true }).project({ _id: 1 }).toArray()
      : [];
    const validClassTeacherIds = new Set(classTeacherAccounts.map((row) => id(row._id)));
    for (const classRow of classes) {
      if (classRow.classTeacherId) {
        check(validClassTeacherIds.has(id(classRow.classTeacherId)), 'class teachers', 'A class section references a missing, inactive or non-teacher class teacher account.');
      }
    }

    const parentAccounts = parentUserIds.length
      ? await collection('users').find({ _id: { $in: parentUserIds }, schoolId, role: 'parent', isActive: true }).project({ _id: 1 }).toArray()
      : [];
    const validParentIds = new Set(parentAccounts.map((row) => id(row._id)));
    for (const link of parentLinks) {
      check(validParentIds.has(id(link.parentUserId)), 'parent links', 'A parent-student link references a missing, inactive or non-parent account.');
      check(studentById.has(id(link.studentId)), 'parent links', 'A parent-student link references a missing or inactive student.');
    }
    check(parentLinks.length === 0 || parentStudentIds.length === parentLinks.length, 'parent links', 'One or more active parent-student links are incomplete.');

    const timetableSlotKeys = new Set<string>();
    let timetableEntries = 0;
    for (const timetable of timetables) {
      const classId = id(timetable.classId);
      check(classById.has(classId), 'timetable', 'A published timetable references a class outside the current school year.');
      for (const entry of timetable.entries ?? []) {
        timetableEntries += 1;
        const teacherId = id(entry.teacherId);
        const subjectId = id(entry.subjectId);
        const periodId = id(entry.periodId);
        const slotKey = [classId, id(entry.dayOfWeek), periodId].join(':');
        check(!timetableSlotKeys.has(slotKey), 'timetable', 'A class has duplicate entries for the same day and period.');
        timetableSlotKeys.add(slotKey);
        check(teacherById.has(teacherId), 'timetable', 'A timetable entry references an inactive or missing teacher.');
        check(subjectById.has(subjectId), 'timetable', 'A timetable entry references an inactive or missing subject.');
        check(periodById.has(periodId), 'timetable', 'A timetable entry references a missing regular-session period.');
        check(assignmentKeys.has([teacherId, classId, subjectId, id(year._id)].join(':')), 'teacher assignments', 'A timetable teacher/subject/class slot has no matching active teacher assignment.');
      }
    }
    counts.timetableEntries = timetableEntries;
    check(timetableEntries > 0, 'timetable', 'Published timetables contain no lesson entries.');

    const enrollmentStudentIds = new Set<string>();
    for (const enrollment of enrollments) {
      const studentId = id(enrollment.studentId);
      check(studentById.has(studentId), 'enrollments', 'An active enrollment references a missing or inactive student.');
      check(classById.has(id(enrollment.classId)), 'enrollments', 'An active enrollment references a class outside the current school year.');
      check(!enrollmentStudentIds.has(studentId), 'enrollments', 'A student has duplicate active enrollments in the current year.');
      enrollmentStudentIds.add(studentId);
    }

    const houseById = new Map(houses.map((row) => [id(row._id), row]));
    const houseMemberCounts = new Map<string, number>();
    for (const student of students) {
      if (!student.houseId) continue;
      const houseId = id(student.houseId);
      check(houseById.has(houseId), 'houses', 'A student references a missing or inactive house.');
      houseMemberCounts.set(houseId, (houseMemberCounts.get(houseId) ?? 0) + 1);
    }
    for (const house of houses) {
      const houseId = id(house._id);
      const members = houseMemberCounts.get(houseId) ?? 0;
      check(members <= (house.maxMembers ?? Number.MAX_SAFE_INTEGER), 'houses', 'A house exceeds its configured member capacity.');
      for (const leaderId of [house.captainId, house.viceCaptainId].filter(Boolean)) {
        const leader = studentById.get(id(leaderId));
        check(Boolean(leader) && id(leader?.houseId) === houseId, 'house leadership', 'A house captain or vice-captain is not an active member of that house.');
      }
      check(!house.captainId || id(house.captainId) !== id(house.viceCaptainId), 'house leadership', 'The same student is assigned as captain and vice-captain.');
    }

    const eventParticipantCount = events.reduce((sum, event) => sum + (event.participants?.length ?? 0), 0);
    const selectedEventParticipants = events.reduce((sum, event) =>
      sum + (event.participants ?? []).filter((participant: Record<string, any>) => participant.status === 'selected').length, 0);
    counts.eventParticipants = eventParticipantCount;
    counts.selectedEventParticipants = selectedEventParticipants;
    for (const event of events) {
      const slot = event.timetableSlot;
      if (slot) {
        check(id(slot.academicYearId) === id(year._id), 'competition timetable link', 'A period-based competition references a different academic year.');
        check(classById.has(id(slot.classId)), 'competition timetable link', 'A period-based competition references a class outside the current year.');
        check(subjectById.has(id(slot.subjectId)), 'competition timetable link', 'A period-based competition references a missing subject.');
        check(periodById.has(id(slot.periodId)), 'competition timetable link', 'A period-based competition references a missing period.');
      }
      const organizerIds = [...(event.organizerIds ?? []), ...(event.createdBy ? [event.createdBy] : [])];
      if (organizerIds.length) {
        const organizerAccounts = await collection('users').find({
          _id: { $in: organizerIds }, schoolId, isActive: true,
          role: { $in: ['admin', 'quiz_coordinator', 'quiz_organizer', 'exam_coordinator', 'eca_coordinator'] },
        }).project({ _id: 1 }).toArray();
        const validOrganizerIds = new Set(organizerAccounts.map((row) => id(row._id)));
        for (const organizerId of organizerIds) {
          check(validOrganizerIds.has(id(organizerId)), 'competition organizers', 'A competition creator/organizer is not an active authorized school account.');
        }
      }
      for (const participant of event.participants ?? []) {
        if (participant.status !== 'selected') continue;
        if (participant.studentId) {
          check(studentById.has(id(participant.studentId)), 'competition roster', 'A selected competition participant is not an active school student.');
        }
        if (participant.houseId) {
          check(houseById.has(id(participant.houseId)), 'competition roster', 'A selected competition participant references a missing house.');
        }
      }
    }

    const report = {
      database: databaseName,
      school: { id: id(school._id), code: school.code, name: school.name },
      academicYear: year.name,
      counts,
      issueCount: issues.length,
      issues,
    };
    process.stdout.write(`\\nSCHOOL INTEGRATION AUDIT\\n${JSON.stringify(report, null, 2)}\\n`);
    if (issues.length) {
      throw new Error(`School integration audit failed with ${issues.length} issue(s).`);
    }
    process.stdout.write('School integration audit passed.\\n');
  } finally {
    await mongoose.disconnect();
  }
}

runSchoolIntegrationAudit().catch((error: unknown) => {
  process.stderr.write(`School integration audit failed: ${error instanceof Error ? error.message : String(error)}\\n`);
  process.exitCode = 1;
});
