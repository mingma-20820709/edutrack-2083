# School-data integration testing

The normal CI suite uses an isolated MongoDB database and generated fixtures. It must never connect to a production school database.

This additional audit checks a dedicated, private test/staging database populated with a copy of the school's academic records. It is read-only: it does not create, update, or delete school records, and its report contains identifiers and aggregate counts only (no student/parent/teacher names, phone numbers, email addresses, or answers).

## 1. Prepare a dedicated database

1. Create a separate MongoDB database whose name contains `test`, `e2e`, or `staging`.
2. Restore a recent school-data snapshot into that database. Prefer a sanitized snapshot and preserve ObjectIds/references between schools, users, students, enrollments, teachers, assignments, subjects, periods, timetables, houses, and quiz events.
3. Do not point this command at production. The audit refuses to run unless `E2E_DB_NAME` exactly matches the connected database name and the name looks like a test/e2e/staging database.
4. Ensure the restored school record and related documents retain the same school ObjectId. Set `E2E_SCHOOL_ID` to that ObjectId.

A local database dump/restore can be used to create the test copy. Keep the dump and environment file private and outside source control.

## 2. Configure the local audit

Create `backend/.env.school-test` (this file must not be committed):

```dotenv
MONGODB_URI=mongodb://127.0.0.1:27017/edutrack_school_e2e
E2E_DB_NAME=edutrack_school_e2e
E2E_SCHOOL_ID=YOUR_SCHOOL_OBJECT_ID
```

From the `backend` directory, run:

```powershell
npm install
npm run audit:school-integration
```

The command checks:

- exactly one current academic year and active class sections;
- active students and current-year enrollments with valid class references;
- active teacher profiles and matching active teacher accounts;
- active subjects, teacher assignments and regular-session periods;
- published timetable entries with valid class, subject, period and teacher references;
- each timetable teacher/class/subject slot has a matching current-year assignment;
- active house membership, configured capacity and captain/vice-captain membership;
- current-year quiz competition events, period links and selected student/house participants.

It exits non-zero and prints a privacy-safe issue list if it finds broken references or missing required school structures.

## 3. Run the full workflow against staging

After the read-only audit passes, use the same dedicated database for a controlled manual/API workflow test with staging accounts:

1. Sign in as a subject teacher and verify only their assigned class/subject/period is available for subject-period quiz creation and participant recommendation.
2. Sign in as a class teacher and verify the teacher can recommend students only from their assigned class section.
3. Sign in as quiz coordinator/organizer and verify event setup, roster approval, group/house assignment and round configuration.
4. Sign in as school administrator and verify school-wide oversight without bypassing tenant boundaries.
5. Sign in as a student and verify only their own permitted quiz participation/results are visible.
6. Sign in as a parent and verify only linked children and records allowed by the parent-student permission flags are visible.
7. Run a complete event: selected participants -> round question set -> host start -> buzzer/pass/steal -> adjudication -> round completion -> qualification/tie-break -> final result -> report/export/certificate.

Use disposable staging accounts and a scheduled test event. Do not run buzzer or scoring actions against a live competition.

## 4. What this audit does not claim

A passing data audit confirms the integrity of the restored school records; it does not by itself prove every HTTP authorization flow or browser interaction. The full role workflow in step 3 must be executed against the staging deployment with its actual authentication configuration. The automated CI e2e suite remains fixture-based until a private staging database and credentials are deliberately configured for a separate protected workflow.
