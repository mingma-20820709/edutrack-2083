# Quiz round library ownership and question lifecycle

## Shared round templates

Records in `quiz_round_templates` are platform-managed global templates. They describe reusable round mechanics, instructions, default rules and supported question types. Schools may select a template and create a school-owned round configuration from it, then customize the copy. A school must never edit the global template itself.

## Public question examples

Records in `quiz_round_question_examples` are public reference examples only. They are not approved assessment questions, are not selectable as live quiz questions, and must not be exposed as a school's question bank. Their purpose is to demonstrate bilingual question wording and show how question types map to round formats.

The seed marks these records with:
- `scope: public_reference`
- `status: reference_only`
- `publicationStatus: reference_only`
- `isSelectable: false`
- `requiresSchoolCopy: true`

## Actual school questions

Actual questions belong in `quiz_questions`, which requires a `schoolId` and `createdBy`. A teacher or authorized quiz staff member must deliberately import/copy an example into their own school's question bank. The resulting question is a new school-owned record and must follow the school's approval workflow (`draft`, `pending`, `approved`, or `rejected`) and visibility rules (`private`, `school_wide`, or `event_specific`). Editing a school copy must never change the public example.

## Publishing a school question publicly

A school question must not become public merely because it exists or is approved for use within that school. Public publication requires a separate explicit sharing/consent workflow and review. Until that workflow exists, do not publish school questions to the shared example collection.

## Seed command

Run from `backend`:

```powershell
npm run seed:quiz-round-library -- --dry-run
npm run seed:quiz-round-library -- --apply
```

The seed is additive and keyed by stable codes. It does not create school-owned questions or modify existing question-bank records. For the known seeded codes, it refreshes only library-scope metadata so older runs that marked examples as globally approved are corrected to reference-only.
