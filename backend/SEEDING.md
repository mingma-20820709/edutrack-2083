# EduTrack database seeding guide

## Before running any seed

1. Run commands from the `backend` directory.
2. Confirm that `.env` points to the intended MongoDB database. All real-school seeds refuse to run unless the URI selects `edutrack-db`; they also verify the connected database name.
3. Set `SEED_DEFAULT_PASSWORD` to a private password of at least 12 characters. Do not commit `.env` or share this value.
4. Use dry-run first. Dry-run connects to MongoDB and reads records, but does not write them.

The default real-school layout is 13 grades, two named sections per grade, and 20 synthetic sample students per section: 26 sections and 520 students.

## Recommended real-school order (PowerShell)

Set the target school ID to the active school's MongoDB ObjectId:

```powershell
$schoolId = "YOUR_SCHOOL_OBJECT_ID"
```

### 1. Administrator

```powershell
npm.cmd run seed:admin
npm.cmd run seed:admin:apply
```

The first command is dry-run. The apply command creates the configured admin only when no matching active admin already exists. Existing admin passwords are not reset.

### 2. Academic year, named sections, subjects, and base teachers

```powershell
npm.cmd run seed:academic-setup -- --dry-run $schoolId
npm.cmd run seed:academic-setup -- --apply $schoolId
```

This step reuses existing A/B class IDs when renaming them, deactivates surplus sections without deleting class records, and refuses to retire any section still referenced by students or enrollments.

### 3. Timetable and subject-teacher allocations

```powershell
npm.cmd run seed:weekday-timetable -- --dry-run $schoolId
npm.cmd run seed:weekday-timetable -- --apply $schoolId
```

The regular timetable uses Monday through Friday. It requires 12 lower-grade class teachers and 17 upper-grade subject teachers for the 26-section layout. Optional Mathematics is scheduled for Classes 4–10.

### 4. Synthetic Nepali students and parent accounts

```powershell
npm.cmd run seed:nepali-students -- --dry-run $schoolId
npm.cmd run seed:nepali-students -- --apply $schoolId
```

This creates 20 students in each of the 26 named sections, for 520 students total, plus one student login and two parent logins per student. The script checks account and admission-number collisions before writing.

### 5. Synthetic attendance

```powershell
npm.cmd run seed:attendance-year -- --dry-run $schoolId
npm.cmd run seed:attendance-year -- --apply $schoolId
```

Attendance is generated only within the configured academic-year dates and only on the same Monday–Friday working days as the timetable. Re-runs add missing student entries without replacing existing entries.

### 6. Bilingual Class 4 question banks

```powershell
npm.cmd run seed:subject-questions -- --dry-run $schoolId
npm.cmd run seed:subject-questions -- --apply $schoolId
```

The question seed provides 100 bilingual Class 4 questions across Mathematics, Nepali, English, Science and Environment, and Social Studies. It populates both `quiz_questions` and curriculum `questions`, creating missing subject topics in `topics`. Active teacher allocations are required for both Class 4 sections.

## Demo roster is separate

`seed:demo-roster` is not part of the real-school sequence. It creates fictional academic years, classes, students and disabled parent accounts. It refuses to run when the target school already has any real academic-year records.

```powershell
npm.cmd run seed:demo-roster -- $schoolId
npm.cmd run seed:demo-roster:apply -- $schoolId
```

Use this only with an isolated demo school. Do not run it against the live school's real academic calendar.

## Safety notes

- No seed deletes a database or drops a collection.
- Dry-run output includes the target database name where applicable.
- Apply commands write to MongoDB. Review each dry-run before proceeding.
- Teacher, student, and parent sample accounts use `SEED_DEFAULT_PASSWORD`; accounts marked for password change must change it on first login.
- The demo roster's parent accounts are intentionally inactive.
