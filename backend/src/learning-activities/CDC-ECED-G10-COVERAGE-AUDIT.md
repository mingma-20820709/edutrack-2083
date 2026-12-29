# CDC Curriculum Coverage Audit: ECED–Grade 10

Audit date: 2026-12-29  
Branch: `feat/period-wise-gk-growth-quizzes`

## Decision

**Do not run a full ECED–Grade 10 curriculum import yet.** The repository contains useful partial source-derived records and a normalized hierarchy foundation, but it does not contain complete, source-verified curriculum trees for every grade and subject from ECED through Grade 10.

This is a code/seed inventory. It is not a report of live MongoDB contents.

## Official CDC source grouping

The CDC library catalogue organizes the curriculum into these source groups:

1. Early Childhood Development and Education (ECED)
2. Basic Level Curriculum, Grades 1–3
3. Basic Level Curriculum, Grades 4–5
4. Basic Level Curriculum, Grades 6–8
5. Secondary Level Curriculum, Grades 9–10

The grade bands are source-document groupings; they do not mean every subject or grade has already been extracted into EduTrack.

## Current repository coverage

| Grade / level | Evidence currently recorded in the repository | Coverage decision |
|---|---|---|
| ECED | Source registry entry for ECED curriculum 2077 revised 2082; source status is `official_listing_only`; no complete subject/learning-area hierarchy or extracted outcome set documented. | Not extracted; pending document retrieval and full review |
| Grade 1 | Part of the Grades 1–3 Student Assessment Guide 2076 import. Outcomes include English, Nepali and Mathematics first-pass transcriptions. | Partial outcomes; no complete normalized subject→unit→lesson→topic tree |
| Grade 2 | Part of the same guide. English, Nepali and Mathematics first-pass transcriptions are recorded. | Partial outcomes; no complete normalized hierarchy |
| Grade 3 | Part of the same guide. English, Nepali and Mathematics first-pass transcriptions are recorded. | Partial outcomes; no complete normalized hierarchy |
| Grade 4 | 2083 Student Assessment Guide annex outcomes across English, Nepali, Mathematics, Social Studies, Science and Technology, and HPE/Creative Arts; separate Grade 4 Nepali Teacher Guide 2080 with 15 units, 159 daily lesson rows across Grades 4? No: these 159 daily rows are Grade 4 only, and 426 normalized English outcome translations. Grade 4–5 subject identity rows exist. | Substantial partial outcomes; Grade 4 Nepali guide first-pass complete by unit, but not full subject hierarchy |
| Grade 5 | 2083 Student Assessment Guide annex outcomes across the same represented subject areas; Grade 4–5 subject identity rows exist. | Partial outcomes; no complete normalized hierarchy |
| Grade 6 | Grade 6–8 curriculum source listing and some assessment/activity source coverage for the band; no complete Grade 6 subject/unit/lesson/topic extraction recorded. | Not extracted as a complete grade |
| Grade 7 | Same Grade 6–8 band-level source registration; no complete Grade 7 hierarchy recorded. | Not extracted as a complete grade |
| Grade 8 | Same Grade 6–8 band-level source registration; some Grades 4–8 internal-assessment material exists, but no complete Grade 8 hierarchy recorded. | Not extracted as a complete grade |
| Grade 9 | Grades 9–10 curriculum source listing; selected Grade 9 technical/vocational activity and assessment records exist, but not a complete general Grade 9 subject hierarchy. | Partial specialised records only |
| Grade 10 | Separate seed prepares 8 subjects, 101 units, 165 lesson rows and 537 curated topic mappings. The seed writes the normalized `cdc_curriculum_*` collections and legacy browser collections. Topic labels are explicitly curated mappings, not certified verbatim CDC headings; some source verification remains pending. | Partial curated hierarchy; not certified complete CDC extraction |

## Existing source-seed counts

These counts describe source-code records, not live database counts:

- 2,337 learning-outcome records:
  - 1,269 from the Grades 1–3 Student Assessment Guide 2076.
  - 642 from the Grades 4–5 Student Assessment Guide 2083.
  - 426 from the Grade 4 Nepali Teacher Guide 2080.
- Grade 4 Nepali Teacher Guide: 15/15 units first-pass audited, 159 daily lesson rows and 426 normalized English outcome translations. The English translations are not certified verbatim and the original Nepali outcome text is not yet stored in a dedicated field.
- 14 Grade 4–5 subject identity rows; these are not the full unit/lesson/topic hierarchy.
- Grade 10 curated hierarchy: 8 subjects, 101 units, 165 lessons, 537 topic mappings.
- The broader learning-activity seed also contains 16 source registry rows, 33 activity records, 7 assessment schemes, 11 rubric templates, 18 assessment methods and 4 assessment scales. These are not proof of full grade-by-grade curriculum coverage.

## Source verification rules

- `document_verified` means the source document itself was inspected; it does not automatically certify every extracted row.
- `official_listing_only` means an official CDC listing was found but the full document content has not been verified for extraction.
- First-pass normalized transcription or translation must not be labelled verbatim/officially verified.
- Preserve original Nepali wording, English translation, page-level provenance and editorial review status separately.
- Distinguish a curriculum unit/topic from an assessment-guide learning indicator, teacher-guide suggested activity, and question-bank mapping.

## Required work before full seeding

1. Retrieve and register the authoritative, applicable edition for every CDC grade-band document. Confirm which revised 2082 curricula apply from academic session 2084 and which earlier editions remain applicable before that transition.
2. Build a grade-by-grade subject matrix, including compulsory, optional, local/mother-tongue and technical/vocational alternatives. Do not infer subjects for every grade from another grade's list.
3. Extract subject → unit → lesson → topic records with exact Nepali titles, English translations where needed, and physical PDF page plus printed page/section.
4. Extract competencies and learning outcomes separately, then map each outcome to its actual subject/unit/lesson/topic.
5. Add explicit editorial states at source, section and record level: retrieved, extracted, translated, reviewed, and verified.
6. Reconcile Grade 10 curated mappings against the exact applicable CDC textbooks/curricula; do not overwrite reviewed data silently.
7. Add validators for expected source coverage, per-grade subject coverage, uniqueness, parent-child integrity, missing source locations and translation-review status.
8. Run dry-runs and inspect collection-by-collection insert/update counts before any database apply.

## Seed gate

A full ECED–Grade 10 import is approved only when every grade/level has a reviewed subject inventory and every included subject has source-backed hierarchy records with documented exceptions. Partial, listing-only and curated records may be imported as explicitly partial reference data if the user separately approves that scope, but they must never be represented as complete CDC curriculum coverage.
