# CDC Curriculum Platform — Domain Model and Implementation Plan

Status: Architecture baseline; implementation in progress  
Branch: `feat/cdc-master-curriculum`  
Scope: National CDC curriculum management for ECED, Basic Grades 1–5, Basic Grades 6–8, and Secondary Grades 9–10.

## 1. Product boundary

The CDC curriculum master is a national reference-data and curriculum-authoring system. It is not the school's operational class/subject setup.

- CDC records describe national curriculum frameworks, editions, grade/age applicability, programmes, learning areas, subjects, competencies, content hierarchy, learning outcomes, assessment and workload.
- School records describe a school's actual classes, sections, subject offerings, teacher assignments, timetables and local adaptations.
- School curriculum mappings must reference national CDC records without mutating or owning those records.
- Source PDFs and extracted draft data are evidence/input. They are not automatically publishable curriculum records.

## 2. Current repository baseline (audited on 2026-12-29)

### Existing CDC infrastructure

- Module: `backend/src/cdc-curriculum/`
- Current collection registry: 14 collections in `cdc-record.schema.ts`.
- All collections currently use one shared Mongoose schema with `strict: false`.
- Existing API: authenticated GET endpoints for overview, catalogue, tree and collection records.
- Existing UI:
  - `CdcMasterPage.tsx`: read-only inventory/catalogue browser.
  - `CurriculumBrowserPage.tsx`: read-only class/subject/unit/lesson/topic browser.
- Existing importer: `backend/src/database/seeds/cdc-master.seed.ts`; dry-run/apply, source and reference checks, upsert-only writes.
- Existing audit: `backend/src/database/seeds/cdc-master.audit.ts`.
- Existing school operational models include `SchoolClass`, `Subject`, `AcademicPeriod` and `Timetable`. These are not replacements for national CDC curriculum entities.

### Confirmed gaps

1. One permissive schema is used for semantically different collections.
2. The CDC controller has no create/update/archive/review/approval endpoints.
3. The CDC master page is explicitly read-only.
4. The curriculum browser assumes Grades 4–10 and a fixed unit → lesson → topic hierarchy.
5. ECED developmental domains and the integrated Grades 1–3 curriculum cannot be faithfully represented by that fixed browser.
6. The importer collection contract is not fully aligned with the collection registry: it omits `cdc_sources`, while the module exposes it. The importer currently handles source rows separately, so this needs a deliberate single contract rather than accidental duplication.
7. Source evidence, review history, assessment frameworks and competencies need first-class modelling or a clearly defined typed representation.
8. Existing draft datasets must not be forced into a new schema by weakening validation.

## 3. Core modelling principles

### 3.1 Versioned, source-grounded records

Every publishable curriculum entity must identify:
- stable natural code;
- curriculum version;
- applicable education level, grade/age stage and programme where relevant;
- Nepali and English display labels where available;
- source document and page/section evidence;
- verification and publication state;
- ordering and parent relationship where hierarchical;
- created/updated timestamps and actor/audit metadata for managed changes.

Curriculum version is immutable after publication. Corrections should create a new revision or a traceable amendment, not silently rewrite historical records.

### 3.2 Flexible hierarchy, typed semantics

Use `cdc_content_nodes` for ordered hierarchical curriculum content, but validate `nodeType` against a centrally managed registry and enforce allowed parent/child relationships.

Do not require every path to be subject → unit → lesson → topic.

Suggested node types (final enum must be derived from the reviewed source corpus):
- ECED: developmental domain, skill area, skill, indicator, learning experience, routine/activity.
- Integrated Grades 1–3: learning area, theme, sub-theme, content strand, learning experience.
- Grades 4–10: subject area, unit, lesson, topic, practical/project work.
- Cross-cutting: competency group, assessment activity, teaching-learning activity, local-context content.

A node may link to one or more curriculum-subject/learning-area mappings. Parent-child links must remain within the same compatible curriculum version and applicable scope.

### 3.3 Separate outcomes and competencies

Competencies describe broad expected capabilities. Learning outcomes describe observable learning expectations and may link to a competency, content node, subject/learning area and grade.

Do not store competencies as ordinary content nodes merely to reuse a tree.

### 3.4 National and school data separation

Keep national collections under `cdc_*`. School-owned adaptations and mappings should use school-scoped collections or explicit mapping entities with tenant ownership. Never add schoolId to national master records as a shortcut for tenant-specific changes.

## 4. Target domain entities

| Entity | Purpose | Initial collection decision |
|---|---|---|
| Curriculum framework | Governing framework and policy basis | Keep `cdc_curriculum_frameworks` |
| Curriculum version | Edition, revision, effective period, approval and lifecycle | Keep `cdc_curriculum_versions` |
| Education level | ECED, Basic, Secondary and other nationally defined levels | Keep `cdc_education_levels` |
| Grade / age stage | Grade number or non-grade ECED age stage | Keep `cdc_grades`, permit explicit stage kind |
| Programme | General, technical/vocational and other programmes | Keep `cdc_programmes` |
| Learning area / subject | Canonical learning area or subject | Keep `cdc_subjects` with explicit entity kind |
| Curriculum offering | Version + grade/stage + programme + learning area/subject | Keep `cdc_curriculum_subjects`, clarify semantics |
| Content node | Flexible typed hierarchy | Keep `cdc_content_nodes`, add strict validation |
| Competency | Broad curriculum competency | Add `cdc_competencies` |
| Learning outcome | Observable outcome / indicator | Keep `cdc_learning_outcomes`, add explicit outcome type and links |
| Workload rule | Overall time allocation rule | Keep `cdc_workload_rules` |
| Subject workload | Time allocation by curriculum offering | Keep `cdc_subject_workloads` |
| Assessment framework | Assessment model, criteria, instruments and weighting | Add `cdc_assessment_frameworks` and typed child records only where needed |
| Textbook | Canonical textbook identity | Keep `cdc_textbooks` |
| Textbook edition | Edition, language, publisher, year, file | Keep `cdc_textbook_editions` |
| Source | PDF/document identity and bibliographic metadata | Keep `cdc_sources` |
| Source evidence | Page/section/quoted excerpt and extraction locator | Add `cdc_source_evidence` |
| Review history | Review decision, actor, reason and before/after reference | Add `cdc_review_history` |

Do not create all proposed collections blindly. Competencies, assessments, evidence and history need typed schemas and APIs, and should be introduced with migration and importer support.

## 5. Education-level structure profiles

### ECED
- Programme is age/stage based, not Grade 1.
- Support developmental/foundational skill domains and subject-skill areas.
- Support integrated learning experiences and routines.
- Support indicators/outcomes and observation-based assessment.
- Preserve daily/annual workload and local-content allowances as source statements; flag inconsistencies for review.

### Basic Grades 1–3
- Support integrated learning areas and thematic structures.
- Do not force a one-to-one subject → unit → lesson hierarchy.
- Allow themes/sub-themes, learning experiences, integrated outcomes and cross-learning-area links.
- Preserve the assessment and remedial-learning model as its own versioned framework.

### Basic Grades 4–5
- Support compulsory subjects and subject-specific content areas, units, lessons, topics, projects and assessment.
- Preserve subject workload and curriculum-specific outcomes.

### Basic Grades 6–8 and Secondary Grades 9–10
- Support compulsory and optional subjects, general and technical/vocational programmes, subject-specific units/topics, practical/project requirements, assessment and workload.
- Grade 9–10 must not be assumed to have one universal subject list; programme and optional-subject applicability are explicit.

## 6. Management workflows and UI

### Navigation
- Academic Management → CDC Curriculum
  - Overview
  - Frameworks & versions
  - Education levels & stages
  - Programmes
  - Learning areas & subjects
  - Curriculum structure
  - Competencies & outcomes
  - Workload
  - Assessment
  - Textbooks & sources
  - Review & approval
  - Import / publish

### Key screens
1. Overview: coverage by level, grade/stage, version, verification status and source.
2. Version workspace: create draft, configure applicability, compare versions, publish/supersede.
3. Structure editor: profile-aware tree; create/edit/reorder/move nodes with parent-child validation.
4. Competency/outcome editor: bilingual fields, node/subject links, grade applicability, evidence.
5. Workload and assessment editors: structured values with official/calculated distinctions.
6. Source library: document metadata, uploaded PDF, page evidence, extraction status.
7. Review queue: approve, request correction, reject, preserve reviewer/reason history.
8. Import workspace: upload dataset, map schema version, validate, preview changes, dry-run, publish.

### Permissions
- Read access: authorised academic roles according to existing role policy.
- Edit draft: designated academic/curriculum administrators.
- Verify/review: separate reviewer permission where possible.
- Publish/supersede: restricted national/platform curriculum administrator role.
- All write actions must be authenticated, authorised, validated and auditable.

## 7. API shape

Keep the existing read endpoints compatible while introducing versioned management endpoints.

- `GET /cdc-curriculum/overview`
- `GET /cdc-curriculum/catalogue`
- `GET /cdc-curriculum/tree`
- `GET /cdc-curriculum/records/:collection`
- `POST /cdc-curriculum/records/:collection` (draft creation only)
- `PATCH /cdc-curriculum/records/:collection/:id` (draft edits)
- `POST /cdc-curriculum/records/:collection/:id/submit-review`
- `POST /cdc-curriculum/records/:collection/:id/review`
- `POST /cdc-curriculum/versions/:id/publish`
- `POST /cdc-curriculum/versions/:id/supersede`
- `POST /cdc-curriculum/import/validate`
- `POST /cdc-curriculum/import/dry-run`
- `POST /cdc-curriculum/import/publish`

Collection names must be allowlisted. Never accept arbitrary Mongo collection names. Never allow a generic patch to change immutable identity/version fields or bypass review transitions.

## 8. Validation and publication invariants

- Codes are unique within the relevant entity namespace and curriculum version.
- Every source reference resolves to a registered source.
- Every evidence record references a source and a valid page/section locator.
- Every parent reference resolves and obeys the hierarchy profile.
- Grade/stage and programme applicability is explicit and valid.
- Cross-version parent/subject/outcome links are rejected unless an explicit crosswalk is recorded.
- Workload arithmetic is validated but source-stated figures are preserved; calculated values are separately labelled.
- Published versions cannot be edited in place.
- Only verified, complete records can be published; `needs_review` and `draft` records remain staged.
- Import is idempotent and non-destructive; it must never delete or overwrite school-owned data.
- Preview and dry-run must show inserts, updates, conflicts, skipped records and validation errors before publishing.

## 9. Implementation sequence

### Phase A — audit and domain contract
- Inventory current schemas, routes, guards, collections, seed formats and UI routes.
- Resolve existing record shapes and migration risks.
- Agree typed entity contracts and hierarchy profiles.
- Keep all PDF extraction datasets as staging inputs only.

### Phase B — persistence and backend
- Introduce collection-specific schema validators and indexes.
- Add missing competency, evidence, review and assessment entities as justified.
- Add DTO validation, CRUD draft endpoints, review transitions and version lifecycle.
- Add migration/compatibility tests for current dataset shapes.

### Phase C — frontend management
- Replace read-only CDC master inventory with profile-aware management workspace.
- Build forms, hierarchy editor, review queue and version workflow.
- Preserve a read-only public/reference browser for approved curriculum versions.
- Keep school curriculum mappings separate.

### Phase D — importer and controlled seeding
- Version the dataset contract and align collection registry.
- Validate all datasets against the exact schemas.
- Dry-run and preview, review unresolved records, then publish approved versions.
- Verify the database and UI after each curriculum version is seeded.

## 10. Immediate next engineering tasks

1. Add an explicit collection registry and typed collection-specific validation; retain legacy-read compatibility during migration.
2. Fix importer/schema registry drift (`cdc_sources` and future typed entities).
3. Add draft-only write DTOs and endpoints for curriculum versions, subjects/learning areas, content nodes and learning outcomes.
4. Add backend tests for hierarchy profiles: ECED, integrated Grades 1–3 and subject-based Grades 4–10.
5. Build the version and structure management UI against those APIs.
6. Only then migrate/seed the extracted PDF datasets.

## 11. Non-goals for this phase

- Do not seed the complete extracted CDC PDFs.
- Do not apply any dataset to MongoDB.
- Do not merge this branch into `main`.
- Do not mutate school classes, subjects, timetables or student records as part of national curriculum setup.
