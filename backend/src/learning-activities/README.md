# CDC Practical, Project, Case-Based and Research Activity Master

## Purpose

This module stores nationally shared, source-traceable CDC learning activities and assessment references. It is separate from school-owned assignments, student submissions and marks.

The CDC master collections are intentionally exempt from the school tenant plugin. School activity assignments and student evidence belong in a later school-scoped implementation and must never be written into the global CDC collections.

## Collections

- `cdc_curriculum_sources`: official CDC documents and official publication listings, with verification status.
- `cdc_learning_activities`: grade/subject-mapped practical, project, case, field, survey, research and other learning activities.
- `cdc_assessment_schemes`: subject/stream-specific internal and external mark structures.
- `cdc_assessment_rubrics`: criteria, descriptors, raw marks and conversion rules.

Every activity, scheme and rubric carries a source code, curriculum version and page/section location. `authority` distinguishes a curriculum-suggested activity from a guidance example; it must not be interpreted as a mandatory national requirement.

## Seed

From `backend/`:

```bash
npm run seed:learning-activities -- --dry-run
npm run seed:learning-activities -- --apply
```

The seed is idempotent and insert-only: existing records are preserved. Review the dry-run output before applying. It does not delete or modify school records.

## Read API

All routes are under the global `/api` prefix:

- `GET /api/learning-activities/sources`
- `GET /api/learning-activities?grade=9&subjectCode=TVET-PLANT-SCIENCE&activityType=practical`
- `GET /api/learning-activities/assessment-schemes?grade=9&subjectCode=TVET-PLANT-SCIENCE`
- `GET /api/learning-activities/rubrics?grade=4&activityType=practical`

## First verified seed batch

This first import contains:
- Official source registry entries spanning ECED through Grade 12.
- 33 activity records extracted from the CDC Grade 4-8 internal assessment standard and the CDC Grade 9-12 Computer Engineering and Plant Science curricula.
- 3 subject/stream-specific assessment schemes.
- 2 Grade 4-5 Science practical/project rubric templates.

Important scope limits:
- Grade 4-8 Science activity procedure examples are recorded as `guidance_example`, not prescribed textbook tasks.
- The Grade 4-5 Science rubric is not applied to Grades 6-8.
- The 50/50 assessment scheme for Grades 9-12 is limited to the named technical/vocational Computer Engineering and Plant Science curricula. It is not a universal Grade 9-12 rule.
- ECED, Grades 1-3, the Grade 4-8 facilitation manual, general Grade 6-10 subjects, general Grades 11-12 subjects and optional subjects are registered as official sources where available, but their activity details are not seeded until the complete source text and applicable pages are verified.
- The Grade 4-8 facilitation manual's official CDC listing was verified, but its attachment was not retrievable from the CDC page during this pass. No activity has been attributed to that manual.

Do not describe this initial batch as a complete ECED-12 activity catalogue. It establishes the data model, API, source registry and safe first import. The remaining grade/subject records require source-by-source extraction and review.

## Assessment integrity

- Do not infer or copy marks from one subject into another.
- Keep curriculum versions and source locations on every official scheme.
- Preserve historical schemes once assessments have been recorded against them.
- Use official source-specific rubrics when available. School-created rubrics must be stored separately from CDC official rubrics.
- Group projects must support group evidence and individual student evidence/assessment independently.
