# Curriculum and Assessment Architecture Audit

Branch audited: `feat/period-wise-gk-growth-quizzes`
Audit basis: source files on the branch head at the time of this review. This is a code-level audit, not a claim that database production contents were inspected.

## Executive decision

Do not bulk-import curriculum records yet. First finish the curriculum domain model and management workflow, then migrate/validate existing records against it, and only then import the remaining CDC source material.

Do not delete either `quizzes` or `quiz_events`. They currently represent different aggregates:
- `quizzes`: a programme/assessment instance (collection `quizzes`), with timetable slot, programme type, participation mode, purpose, status, selection assessment and question configuration.
- `quiz_events`: the competition/event aggregate (collection `quiz_events`), with scope, participants, selection settings, competition path and embedded legacy round data.
- `quiz_rounds`: normalized round mechanics linked to a `Quiz` programme instance; it also retains legacy event/order references for migration.
The deprecated `events/schemas/event.schema.ts` re-exports the QuizEvent schema. This compatibility layer is not a second collection. Consolidation must be based on service/controller and persisted-reference migration, not collection-name similarity.

## Current implementation verified

### Curriculum
- Normalized collections exist for subjects, units, lessons and topics in `cdc-curriculum.schema.ts`.
- The normalized read API exposes GET endpoints for those four collections. There are no create/update/delete endpoints in `CdcCurriculumController`.
- Normalized rows include source identity/version, education level, grade, source location and verification status.
- `LearningOutcome` is a separate collection. It requires grade >= 1 and has one required `indicator` string per record. It does not provide a normalized outcome entity with multiple child indicators, and cannot directly model ECED grade 0.
- `LearningActivity`, assessment schemes, rubrics, methods and scales already exist in the learning-activities module. Preserve and extend these rather than creating duplicate assessment systems.
- `CurriculumBrowserPage` loads normalized curriculum only for grade 10; other selected grades use the legacy `/curriculum/reference` endpoint. It is a read-only browser, not a curriculum administration UI.
- Curriculum source registry is currently declared in the learning-activities schema. Keep one canonical source registry; avoid introducing a duplicate source collection.

### Quiz / competition
- `quizzes`, `quiz_events` and `quiz_rounds` have distinct current roles (see executive decision).
- Quiz programme schema already includes programme type, participation mode, timetable slot and event linkage.
- Quiz event schema already includes competition path values `direct_final` and `with_selection`, scope, participation mode, timetable slot, selection quiz settings and embedded legacy rounds.
- QuizRound has round-level pass, negative-marking, rotation, audience fallback, question and reserve-question configuration. These settings should remain round-level, consistent with the requested UI separation.
- Quiz creation UI already reads a teacher's timetable and copies the chosen class, section, subject, day, period and duration into the quiz. The current implementation is teacher-role-specific and needs a broader, explicit period-wise configuration flow for authorized organizers.
- The quiz module currently registers QuizEvent, Quiz and QuizRound models. The compatibility re-export under events should be retained until all old imports are proven migrated.

### App integration
- Curriculum, learning activities, quiz, GK, events and academic management modules are registered in the root app module.
- Existing route/page inventory includes curriculum browser, academic question bank, GK bank, quiz workspace, round library, participants, selection management, live quiz and results. The presence of pages does not by itself establish that every requested workflow is complete.

## Gaps to close before bulk seeding

| Area | Current gap | Required foundation |
|---|---|---|
| Education levels | ECED is represented as grade 0 in normalized curriculum but excluded from LearningOutcome | Explicit level/stage model; ECED-specific grade/stage semantics without fake grade 1 |
| Curriculum hierarchy | Subject → unit → lesson → topic exists; domains, competencies and themes are not first-class normalized entities | Versioned hierarchy with optional/typed parent relationships appropriate to each CDC source |
| Outcomes and indicators | One indicator string per outcome; no distinct indicator collection | Outcome entity plus multiple indicator records, bilingual text, ordering and source provenance |
| Assessment alignment | Rubrics/schemes/methods exist, but no general criterion-to-outcome/indicator mapping layer is verified | Assessment criteria, rubric descriptors and mappings to curriculum outcomes/indicators |
| Provenance | Source and sourceLocation exist, but validation/review lifecycle is incomplete | Source version, exact page/table/section, extraction status, reviewer status, change history |
| Administration | Curriculum API is read-only and browser is grade-10 normalized only | Admin CRUD, hierarchy navigation, validation, draft/publish, archive and import preview |
| Academic question bank | Existing school academic bank and shared bank need clear curriculum references | Map questions to curriculum version, grade, subject, unit, lesson, topic and outcome/indicator where applicable |
| GK | Independent GK and academic-linked GK need distinct ownership and mappings | Platform-owned independent GK; academic-based GK linked to curriculum; clear review and publication workflow |
| Quiz/event model | Legacy embedded event rounds coexist with normalized quiz_rounds | Complete migration audit and compatibility period; no destructive collection deletion yet |
| Timetable quiz | Teacher timetable autofill exists | Organizer-accessible slot selection, editable snapshot, validation and clear period-wise scope |
| Permissions | Different staff workflows exist across modules | Explicit school/platform ownership and role matrix for curriculum, questions, GK and competitions |

## Proposed canonical curriculum model

Use stable internal IDs and source codes; do not make CDC display names the primary relationship key.

1. `CurriculumSource`: authority, document identity, version, effective dates, source URL, verification status.
2. `EducationLevel` / `CurriculumStage`: ECED, Basic (1–5), Basic (6–8), Secondary (9–10); support stage-specific structures.
3. `CurriculumVersion`: source/version and applicability; published/draft/superseded lifecycle.
4. `CurriculumSubject`: grade/stage applicability, compulsory/optional/local classification and bilingual names.
5. `CurriculumDomain`: domains/subject areas, with stage-appropriate parent relationships.
6. `CurriculumCompetency`: stable code, bilingual statement, domain and source provenance.
7. `CurriculumUnit`, `CurriculumLesson`, `CurriculumTopic`, `CurriculumTheme`: optional hierarchy nodes, not forced into a single universal tree where source documents use integrated matrices.
8. `LearningOutcome`: source-verbatim outcome statement, bilingual fields where present, scope links and provenance.
9. `LearningIndicator`: one-to-many indicators under outcomes, ordered and independently sourced.
10. `AssessmentCriterion` / `AssessmentRubric`: criteria and level descriptors linked to outcomes/indicators.
11. `CurriculumMapping`: explicit many-to-many links between source structures (for example ECED theme × domain × competency) without flattening the source matrix into inaccurate parent-child relationships.

Existing four normalized collections and source records should be migrated/extended in place where safe. Avoid duplicating the same concepts in a parallel schema.

## UI architecture required

- Curriculum overview: education level → grade/stage → subject/domain.
- Curriculum workspace: tabs or sections for structure, competencies/domains, themes, outcomes, indicators, assessment alignment and source documents.
- Hierarchy editor: create/edit/reorder/archive nodes with parent-aware selectors and bilingual fields.
- Outcome editor: multiple indicators, links to competency/topic/theme and source page/table.
- Source review: source metadata, extracted records, verification state and side-by-side source reference.
- Import centre: preview, duplicate detection, hierarchy validation, provenance checks, error report and explicit publish action.
- Question authoring: select curriculum scope from the canonical hierarchy, not free-text duplicated unit/lesson/topic strings.
- Keep the read-only curriculum browser as a learner/teacher view, separate from administrative editing.

## Implementation order

1. Finish dependency audit of curriculum models, services, seed scripts, question DTOs and frontend consumers.
2. Add/extend schema and migration compatibility for domains, competencies, themes, outcomes and indicators.
3. Add DTO validation, service methods, CRUD APIs, permission checks and tests.
4. Build curriculum administration workspace and hierarchy editors.
5. Migrate existing curriculum/outcome data with dry-run and integrity checks.
6. Update academic question bank and GK curriculum mapping.
7. Complete import pipeline and only then bulk seed the remaining CDC documents.

## Safety rules for this work

- Do not drop `quizzes`, `quiz_events`, `quiz_rounds` or existing curriculum collections as a shortcut.
- Do not invent missing CDC content. Keep unverified source material visibly marked.
- Preserve verbatim source language and source page/table references; separate normalized interpretation from source text.
- Do not force ECED's integrated theme/domain matrix into a false linear unit → lesson → topic hierarchy.
- Every migration must be idempotent, dry-runnable and covered by tests before production execution.
