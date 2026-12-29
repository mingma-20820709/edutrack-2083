# CDC Practical, Project, Case-Based and Research Activity Master

## Purpose

This module stores nationally shared, source-traceable CDC curriculum activities, assessment methods, achievement scales, schemes and rubrics. It is separate from school-owned assignments, student submissions and marks.

The CDC master collections are global reference data and are intentionally exempt from the school tenant plugin. School activity assignments and student evidence must remain school-scoped.

## Collections

- `cdc_curriculum_sources`: official CDC documents and official publication listings, with verification status and source-document reference.
- `cdc_learning_activities`: grade/subject-mapped practical, project, case, field, survey, research and other learning activities.
- `cdc_assessment_schemes`: subject/stream-specific internal and external mark structures.
- `cdc_assessment_rubrics`: criteria, descriptors, raw marks and conversion rules.
- `cdc_assessment_methods`: official formative/summative assessment methods and evidence templates.
- `cdc_assessment_scales`: learning-outcome mastery scales and percentage-to-letter-grade conversions.
- `cdc_learning_outcomes`: curriculum/guide learning-outcome indicators, kept separate from activity catalogue entries and student assessment attempts.

Every record carries a source code and curriculum version or source location. `authority` distinguishes a prescribed activity from a suggested activity or guidance example. Assessment methods are not themselves fixed-weight marks.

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
- `GET /api/learning-activities/assessment-methods?grade=4&methodType=project`
- `GET /api/learning-activities/assessment-scales?grade=4&scaleType=percentage_grade`
- `GET /api/learning-activities/learning-outcomes?grade=1&subjectCode=ENG&themeTitle=Alphabet&skillArea=listening`

## Official Grade 4-5 Assessment Guide 2083 import

The uploaded official CDC document `विद्यार्थी मूल्याङ्कन मार्गदर्शन २०८३` (149 PDF pages) is registered as source `CDC-STUDENT-ASSESSMENT-GUIDE-G4-5-2083`.

The guide's scope is Basic Education Grades 4-5 only. It is not used as a universal ECED-12 standard.

Imported assessment methods (printed pages 4-8):
- Classroom participation and attendance observation.
- Short written and oral work.
- Project work linked to learning outcomes, home/community context, inquiry, research, data collection and analysis.
- Practical work applying theory, using local resources and observing safety.
- Behaviour observation.
- Student work demonstration/exhibition, including creative work.
- Anecdotal records of significant learner actions.
- Self-assessment and reflection.
- Peer assessment.
- Parent feedback and at least quarterly learning discussions.
- Individual student portfolios.

The portfolio guidance (printed page 13) recommends a representative selection, approximately 1-3 pieces per subject area/unit, rather than every piece of work, and continuation of the Grade 4 portfolio into Grade 5.

The learning-outcome scale (printed page 14) records each outcome from 1 to 4 and calculates achievement percentage as:

`sum of achievement-level scores / (4 × number of assessed learning outcomes) × 100`

The percentage-to-letter-grade conversion (printed page 15) is:
- 90-100: A+, GPA 4.0
- 80-<90: A, GPA 3.6
- 70-<80: B+, GPA 3.2
- 60-<70: B, GPA 2.8
- 50-<60: C+, GPA 2.4
- 40-<50: C, GPA 2.0
- 35-<40: D, GPA 1.6
- 0-<35: NG

This guide uses continuous formative assessment and learning-outcome evidence. Do not turn these methods into arbitrary fixed mark weights. The guide's subject annexes provide grade 4-5 subject learning-outcome indicators and recording formats; those indicators should be mapped separately to the CDC curriculum subject/unit/topic tree.

The English annex forms have now been transcribed into the seed for all 16 Grade 4 units and all 17 Grade 5 units (physical PDF pages 48-80). This adds 156 unit-wise English learning-outcome indicator records. Each record stores the grade, unit title, listening/speaking/reading/writing skill area, source version 2083 and physical PDF page. The source wording has been normalized for punctuation and minor OCR/typographic noise; verify each row against the scanned page before treating it as certified verbatim text. The Mathematics, Social Studies, Science and Technology, HPE/Creative Arts and Grade 5 Nepali annexes are now also represented in the imports documented below.

## Initial seed coverage and limitations

## Current learning-activities and assessment seed snapshot

The current `learning-activities.seed.ts` defines:
- **16** source registry records (some are verified documents; others are official-listing-only and must not be treated as fully extracted).
- **33** practical, project and guidance-example activity records.
- **7** subject/grade-band assessment schemes.
- **11** rubric templates, with subject-specific criteria and conversion rules.
- **18** assessment methods (Grades 1-3, Grades 4-5, and Grades 4-8 sources).
- **4** achievement scales (separate Grades 1-3 and Grades 4-5 learning-outcome and percentage/letter scales).
- **14** CDC curriculum subject identity rows for Grades 4-5 (the seven subject areas filterable by grade).

The combined learning-outcome seed contains **2,337** records: 1,911 from the inspected Student Assessment Guide sources and 426 from the separate Grade 4 Nepali Teacher Guide 2080 (15 units / 159 daily lesson records). These are source-code records, not a count read from MongoDB.

The Grade 4-5 Science rubric is not generalized to other subjects or grades. Subject-specific and stream-specific assessment schemes retain their own grade/subject scopes. Listing-only sources are registered as sources, but they do not create inferred activity or assessment records.

The Grade 4-5 Science rubric from the 2080 standard is not generalized to other subjects or grades. The 50/50 technical/vocational assessment schemes are not generalized to all Grade 9-12 subjects.

ECED, Grades 1-3, general Grades 4-8 activity catalogues, general Grades 9-10 subjects and general Grades 11-12 subjects still require source-by-source extraction. Official listing-only sources do not produce activity or assessment records until their documents are verified.

## CDC curriculum hierarchy API and storage

A separate, source-versioned curriculum hierarchy is now defined in four global collections:

- `cdc_curriculum_subjects`: subject identity, grade, compulsory/optional/local/technical classification, credit hours, annual working hours, and theory/practical hour splits where the source specifies them.
- `cdc_curriculum_units`: ordered subject units with source provenance and optional learning-hour/competency references.
- `cdc_curriculum_lessons`: ordered lessons nested under a unit.
- `cdc_curriculum_topics`: topic-level content, optionally linked to a lesson, with source provenance and optional learning hours.

The hierarchy stores `sourceId`, `sourceCode`, `sourceVersion`, `educationLevel`, grade, and a page/section source location on every record. ECED uses grade 0 and `educationLevel=ECED`; school grades use 1-12. These CDC master collections are global reference data, not school-owned records.

Read endpoints (under the global `/api` prefix):

- `GET /api/cdc-curriculum/subjects?educationLevel=BASIC&grade=4`
- `GET /api/cdc-curriculum/units?grade=4&subjectCode=ENG&sourceVersion=2078`
- `GET /api/cdc-curriculum/lessons?grade=4&subjectCode=ENG&unitCode=...`
- `GET /api/cdc-curriculum/topics?grade=4&subjectCode=ENG&unitCode=...`

All endpoints accept source filters and a bounded `limit` (maximum 5,000). The new schema/API foundation is in place. The current learning-activities seed adds 14 Grade 4-5 subject identity records: six subject identities per grade from the 2083 assessment guide plus two English rows from the 2078 curriculum. The official curriculum labels the combined Grades 4-5 English course as 5 credit hours and 160 annual working hours; these same published course totals are stored on both grade-filterable rows and must not be interpreted as separately allocated hours for each grade. **The new `cdc_curriculum_units`, `cdc_curriculum_lessons` and `cdc_curriculum_topics` collections do not yet have a corresponding Grades 4-5 hierarchy seed batch in this file.**

A separate Grade 10 seed currently prepares a legacy hierarchy in `curriculum_units`, `curriculum_lessons` and `curriculum_topics`: 8 subjects, 101 units, 165 lessons and 537 topic headings. It is displayed by the existing Curriculum Library page through the legacy `/curriculum/reference` API. It is not yet migrated to the new `cdc_curriculum_*` schema and API. These Grade 10 topic labels are curated study mappings and some source-verification statuses explicitly require cross-checking; do not claim all 537 labels are verbatim CDC headings.

The new hierarchy should not be marked complete until subject-specific credit/working-hour values and source-backed unit/lesson/topic records are extracted, the Grade 10 legacy collections are reconciled with the new global CDC model, and dry-run results are reviewed.

### First curriculum hierarchy seed: Grades 4-5 subject identities

The official CDC Student Assessment Guide 2083 for Grades 4-5 identifies seven subject areas on physical PDF page 4: Nepali, English, Mathematics, Science and Technology, Social Studies and Human Value Education, Health/Physical Education/Creative Arts, and Mother Tongue or Local Subject. The seed now stores the six non-English identities for Grades 4 and 5 (12 rows), using the guide's page-4 provenance. The local/mother-tongue row is classified as `local`; the other five are classified as `compulsory`. These 2083 guide-derived rows intentionally have no credit/working-hour values and no unit/topic data.

The official CDC Basic Level Curriculum 2078 PDF is registered as a document-verified source. Its English curriculum header (physical PDF page 45; printed page 42) states Grades 4-5, 5 credit hours and 160 annual working hours. Two additional English subject records (one grade-filterable row for each grade) retain those source-published course totals. The document presents these hours for the combined Grades 4-5 English curriculum; storing a row per grade is a query convenience, not a claim that each grade independently receives 5 credits/160 hours.

The curriculum subject list and English course hours are now represented, but the full subject-specific credit/working-hour allocations, all unit/lesson/topic hierarchies, and all learning content still require extraction from each approved curriculum section. The 2083 guide subject list is not used as a substitute for curriculum content.

## Current learning-outcome import snapshot

The original Student Assessment Guide tranche contains 1,911 records across the inspected guides: 1,269 from the Grades 1-3 guide (English 722, Nepali 466, Mathematics 81) and 642 from the Grades 4-5 guide (English 156, Nepali 90, Mathematics 60, Social Studies 64, Science 98, HPE/Creative Arts 174). This is a source-specific subtotal; the Grade 4 Nepali Teacher Guide 2080 is a separate source and is added to the combined seed total below. These are first-pass transcriptions where noted in the subject sections above, not a certified exhaustive curriculum tree. Every source-derived outcome retains its guide version and physical PDF page provenance.

## Assessment integrity

- Do not infer or copy marks from one subject into another.
- Keep curriculum versions and source locations on every official scheme.
- Preserve historical schemes once assessments have been recorded against them.
- Keep CDC official rubrics separate from school-created rubrics.
- Group projects must support group evidence and individual student evidence/assessment independently.


## Official Grades 1-3 Student Assessment Guide 2076 import

The uploaded CDC document `STUDENTS-EVALUATION-GRADE-1-3.pdf` (149 pages) is registered as source `CDC-STUDENT-ASSESSMENT-GUIDE-G1-3-2076`. It is a distinct Grades 1-3 source and is not merged with the Grades 4-5 guide.

Imported assessment methods (printed pages 6-7):
- Continuous classroom-based formative assessment integrated with teaching and learning.
- Theme-wise Regular Assessment (RA) after completing a theme.
- Assessment After Remedial Class (AARC), recorded after remedial support using the same learning-outcome record.
- Oral tasks, written tasks and observation; individual, pair or whole-group task arrangements are selected according to the task.

The Grades 1-3 learning-outcome scale (printed page 9) is:
- 1: Below basic — learner cannot perform the task and needs remedial class.
- 2: Basic — learner can partly perform the task but still needs remedial class.
- 3: Proficient — learner can satisfactorily perform the task.
- 4: Advanced — learner can perfectly perform the task.

The guide states that learners should reach at least level 3 in each learning outcome to move ahead. An outcome-area percentage is calculated as the sum of achievement-level scores multiplied by 100, divided by four times the number of assessed learning outcomes. Its percentage/letter bands (printed page 10) are 90-100 A*, 75-<90 A, 60-<75 B, 45-<60 C, 30-<45 D and 0-<30 E. These Grades 1-3 bands are stored separately and must not be replaced by the Grades 4-5 scale.

The guide contains subject/theme learning-outcome forms in its annexes. The import stores the general assessment procedure and achievement scales; detailed outcome indicators from the subject and grade forms are being added as separately versioned records and still require editorial verification and mapping to the curriculum tree. This upload does not establish a general Grades 1-3 practical/project activity catalogue by itself.


## Grades 1-3 subject/theme learning-outcome data model

A separate `cdc_learning_outcomes` collection and read endpoint have been added. Each outcome stores grade, subject code/name, theme or unit, skill area, indicator text, suggested assessment tasks/tools, source version and exact PDF page reference. This keeps curriculum learning outcomes separate from activity catalogue entries and from student assessment attempts.

Endpoint:
- `GET /api/learning-activities/learning-outcomes?grade=1&subjectCode=ENG&themeTitle=Alphabet&skillArea=listening`

The current seed imports 257 English learning-outcome indicators from the inspected annex forms: all ten Grade 1 themes (Alphabet, Me and My Family, My Daily Life, Our School, Our Environment, My Belongings, Our Culture, Communication Technology and Market, Fruits and Vegetables, Hobbies and Interests), Grade 2 — Me and My Family, and Grade 3 — Me and My Family. Each row retains its grade, theme, skill area, indicator text and physical PDF page reference. At the time of this initial import, the Grades 2-3 English themes and other subject annexes were still pending; subsequent extraction passes are documented below. The import remains partial until every source form is reviewed. PDF page references point to the physical PDF page number, not the printed footer number.

Important distinction: the inspected subject annexes in this uploaded guide contain Nepali forms (physical PDF pages 15-53), Mathematics forms (pages 54-80), and English forms (pages 82 onward). The English annex contains theme-wise outcomes with listening, speaking, reading and writing areas. No Hamro Serophero assessment form has been verified in this uploaded document; do not infer one from this source. Preserve each subject's structure when importing the remaining annexes; do not flatten every subject into the English skill model.

### First non-English subject extraction: Grade 1 Nepali

The seed includes Grade 1 Nepali learning-achievement forms for 11 themes: `मेरो परिवार` (12 indicators; physical PDF page 19, printed page 5), `मेरो दैनिक जीवन` (13 indicators; physical PDF page 20, printed page 6), and nine further themes—`मेरो समुदाय`, `मेरो विद्यालय`, `मेरो वातावरण`, `मेरो सिर्जना`, `रुचि र बानी`, `मेरो संस्कृति`, `सूचना प्रविधि र बजार`, `हाम्रो क्रियाकलाप` and `वरपरको संसार` (13 indicators each; physical PDF pages 21-29, printed pages 7-15). For these nine additional forms, the seed stores a normalized 13-row set per theme, retaining the recurring outcome statements and the page-specific vowel/consonant progression. Because the source form is a legacy-font scan and several rows vary slightly between themes, this is a structured first-pass transcription rather than a certified verbatim transcription; page-by-page editorial verification remains required before treating it as final curriculum wording. All records use subject code `NEP` and the integrated-language domain, not the English four-skill categories. The source forms also contain assessment-procedure and performance-level descriptors; this pass imports the learning-achievement statements only. Grades 2-3 Nepali forms have since been added in a later first-pass import; editorial verification remains pending. Hamro Serophero is not verified in this source.

### First Mathematics extraction: Grade 1

The seed now includes 20 initial Grade 1 Mathematics learning-outcome indicators from the themes `म र मेरो परिवार`, `मेरो दैनिक जीवन`, `हाम्रो समुदाय`, `हाम्रो विद्यालय`, `मेरो सिर्जना` and `सञ्चार प्रविधि र बजार` (physical PDF pages 54-60; printed pages 1-7 of the Mathematics annex). These cover spatial position, number recognition and operations, time, ordinal position, simple geometry, currency and information from picture stories. The page-to-grade mapping was checked and corrected: physical PDF page 61 is the Grade 2 Mathematics `म र मेरो परिवार` form, not Grade 1. The 20 Grade 1 indicators remain a first-pass extraction and require comparison against all outcome rows on the source forms before production use.

### Initial Mathematics extraction: Grades 2-3

The seed includes 28 initial Grade 2 Mathematics outcomes from physical PDF pages 61-69 (printed pages 8-16 of the Mathematics annex). The records cover time and calendar, number comparison and parity, mass, length and area, multiplication, fractions, geometric forms, currency, tables/graphs, place value, addition, subtraction, multiplication tables and division. These are first-pass normalized transcriptions of the learning-outcome column; performance-level descriptors are not stored as separate outcomes.

A further 33 initial Grade 3 Mathematics outcomes are imported from physical PDF pages 70-80 (printed pages 17-27). These cover time and unit relationships, number comparison, local numeration, fractions, measurement, angles and shapes, money conversion, capacity, metric conversions, number patterns, arithmetic operations and area. The Grades 2-3 Mathematics forms in the uploaded guide have been inspected across physical PDF pages 61-80; the 28 Grade 2 and 33 Grade 3 rows are initial outcome-column extractions, not certified exhaustive transcriptions. Both grade imports require a page-by-page comparison against the scanned source before production use.

### Current Grades 1-3 annex import snapshot

The seed currently assembles approximately 1,269 outcome records from this guide: 722 English (including 255 first-pass Grade 2 theme rows and 210 first-pass Grade 3 theme rows), 142 Grade 1 Nepali, 126 Grade 2 Nepali, 198 Grade 3 Nepali, 20 Grade 1 Mathematics, 28 Grade 2 Mathematics and 33 Grade 3 Mathematics. This is a source-specific partial import, not a complete or certified CDC curriculum database. The Nepali and Mathematics rows added in the recent passes are explicitly first-pass transcriptions and need editorial verification. The Grade 2 English annex now includes all nine additional theme forms on physical PDF pages 100-108, and Grade 3 English includes all nine additional forms on pages 115-123. These 465 rows are normalized first-pass transcriptions based on the scanned forms; small wording differences, repeated indicators, and source typos must be reviewed against each page before production use.

### First Nepali extraction: Grade 2

The seed adds 126 Grade 2 Nepali outcome rows across nine theme forms: `मेरो समुदाय`, `मेरो विद्यालय`, `मेरो वातावरण`, `मेरो सिर्जना`, `रुचि र बानी`, `हाम्रो संस्कृति`, `सञ्चार प्रविधि र बजार`, `हाम्रो क्रियाकलाप` and `वरपरको संसार` (physical PDF pages 32-40; printed pages 18-26). The same normalized 14-indicator language-learning set is mapped to each theme because the scanned forms repeat a common outcome framework with small page-specific differences.

The seed also adds 198 Grade 3 Nepali outcome rows across 11 theme forms: `मेरो परिवार`, `मेरो दैनिक जीवन`, `मेरो समुदाय`, `मेरो विद्यालय`, `मेरो वातावरण`, `मेरो सिर्जना`, `रुचि र बानी`, `हाम्रो संस्कृति`, `सञ्चार प्रविधि र बजार`, `हाम्रो क्रियाकलाप` and `वरपरको संसार` (physical PDF pages 42-52; printed pages 28-38). The same normalized 18-indicator language-learning set is mapped to each theme.

Both Grades 2-3 imports are structured first-pass transcriptions, not verified verbatim transcriptions. The source scans repeat a common outcome framework but also contain page-specific additions and wording differences; editorial comparison against every page image is required before treating the wording as final. These imports do not represent certified complete Nepali curriculum coverage. Grades 1-3 Mathematics beyond the Grade 1 first pass, and Hamro Serophero remain pending.

### Grades 4-5 Mathematics assessment annex: first-pass import

The Grade 4-5 assessment guide now contributes 56 Mathematics learning-outcome indicators from the subject-area annex forms on physical PDF pages 81-91 (printed pages 50-60): 30 Grade 4 indicators and 30 Grade 5 indicators, across Geometry, Arithmetic, Measurement, Statistics and Algebra. Each row stores grade, subject code `MATH`, the assessment domain, source version 2083, physical PDF page, and suggested task/tool types appropriate to the domain.

These are normalized first-pass transcriptions of the learning-outcome column. The scanned Nepali source was visually inspected, but wording and mathematical terminology must still be checked line-by-line by a Nepali Mathematics curriculum editor before production use. In particular, the source's number-system terms and the geometry solids terminology should be reconciled against the official curriculum glossary. This import records assessment indicators from the guide; it does not replace the complete Mathematics curriculum unit/lesson/topic tree.

### Grades 4-5 Mathematics and Social Studies annexes

The Grades 4-5 Mathematics forms on physical PDF pages 81-91 have been transcribed into 60 first-pass learning-outcome records: Grade 4 (30 across Geometry, Arithmetic, Measurement, Statistics and Algebra) and Grade 5 (30 across Geometry, Arithmetic, Measurement, Statistics and Algebra). Each record retains grade, subject, assessment domain, source version 2083 and page provenance.

The Social Studies and Human Values Education forms on physical PDF pages 92-105 add 64 first-pass learning-outcome records: 32 for Grade 4 and 32 for Grade 5. They retain the source's topic-area grouping: community, human values, citizenship/rights/duties, social problems and solutions, our past, economic activities, and our Earth. The stored subject code is `SOC` and the subject name follows the guide's combined subject title.

Both imports are normalized transcriptions of the scanned Nepali learning-outcome columns. They need a line-by-line editorial review against the page images before production use. Their suggested assessment tasks/tools are implementation aids, not additional CDC-prescribed outcomes. The records do not constitute the full subject curriculum tree, textbook lesson plan, or a complete CDC database.

### Grades 4-5 Science and Technology assessment annex

The Science and Technology forms on physical PDF pages 106-122 add 98 first-pass learning-outcome indicators: 49 for Grade 4 and 49 for Grade 5. The records preserve the guide's area groupings, including scientific learning, information and communication technology, living things/environment, classification, life processes, matter, energy in daily life, and Earth/space. Each record stores the grade, subject code `SCI`, source version 2083, physical PDF page and domain.

These rows are normalized transcriptions from the scanned Nepali learning-outcome columns and must be checked against the source page images by a subject editor before production use. Suggested assessment tasks/tools are implementation suggestions, not separate CDC prescriptions. This annex import does not replace the full Science curriculum or its unit/lesson/topic structure.

### Grades 4-5 Health, Physical Education and Creative Arts annex

The Grade 4 and Grade 5 assessment forms on physical PDF pages 123-148 add 174 first-pass learning-outcome indicators: 86 for Grade 4 (pages 123-135) and 88 for Grade 5 (pages 136-148). The subject is stored as `HPE`, with the guide's areas preserved, including personal/environmental hygiene, nutrition, disease prevention and safety, drill and exercise, athletics/gymnastics, local and ball games, yoga, drawing/colour, printing/clay/collage/construction, singing/music, and dance/acting.

The records retain grade, source version 2083, page provenance, and assessment-task/tool suggestions. The latter are implementation aids and not additional CDC-prescribed outcomes. These are normalized first-pass transcriptions from the scanned Nepali columns; subject editors must verify terminology and each indicator against the source page images before production use. This import does not provide the complete HPE curriculum unit/lesson/topic hierarchy.

### Grade 5 Nepali assessment annex

The Grade 5 Nepali forms on physical PDF pages 33-47 (printed pages 32-46) add 90 first-pass learning-outcome indicators across 15 content areas, with six indicators per area. Each indicator records the six language dimensions shown in the source: listening, speaking, reading, writing, vocabulary, and language structure. The source version is 2083 and page provenance is retained.

The inspected annex pages identify Grade 5; they are not Grade 4 Nepali forms. This import therefore adds Grade 5 only and does not infer Grade 4 outcomes. The Nepali text is normalized from scanned pages and requires editorial review, particularly legacy-font/OCR-sensitive terms in the vocabulary and grammar indicators.

### Grades 4-8 Social Studies and Human Value Education assessment scheme

The seed now includes the subject-specific 2080 internal/external assessment scheme for Social Studies and Human Value Education (Grades 4-8), transcribed from the official Internal Assessment Standards, physical PDF page 42. It records 50 internal and 50 external marks; the internal allocation is 4 marks for attendance/learning participation, 36 for project/practical work, and 10 for trimester examinations. The project/practical component follows the document's stated dimensions: completion, creativity, presentation, collaboration/responsibility/time management, and record keeping. The scheme is deliberately restricted to this subject and grade band; it must not be generalized to other subjects. The source's detailed rubric pages and assessment tools still require structured extraction and editorial review.

### Grades 6-8 Nepali assessment scheme

The seed includes the subject-specific Grades 6-8 Nepali scheme from the 2080 Internal Assessment Standards (printed page 13): 50 internal marks and 50 external marks. Internal marks are allocated as participation 4, listening/speaking 20, reading/writing 16, and trimester examination 10. The two language-skill components retain the source's named assessment domains; the scheme is not applied to Grades 4-5 or to other subjects.

### Grades 4-8 English assessment scheme

The seed includes the Grades 4-8 English scheme from the 2080 Internal Assessment Standards (printed page 21): 50 internal marks and 50 external marks. Internal marks are participation 4, reading/writing 16, listening/speaking 20, and terminal tests 10. The standard specifies five listening/speaking tasks per terminal (two listening, two speaking and one integrated task), each carrying 4 marks, and requires portfolio evidence. This subject-specific allocation must not be generalized to other subjects.

### Grades 4-5 Nepali assessment scheme

The seed includes the Grades 4-5 Nepali scheme from the 2080 Internal Assessment Standards (printed page 4): 50 internal marks and 50 external marks. Internal marks are participation 4, language skills 36 (listening/speaking 20 and reading/writing 16), and trimester examinations 10. The skill rubrics and terminal conversion are subject-specific.

### Grades 4-8 Mathematics assessment scheme

The seed includes the Grades 4-8 Mathematics scheme from the 2080 Internal Assessment Standards (printed page 28): 50 internal marks and 50 external marks. Internal marks are classroom participation 4, quarterly examinations 10, and practical/project work 36 (practical 20 and project 16). Unit-wise records and the mathematics-specific practical/project rubrics are retained; this scheme is not generalized to other subjects.

### Grades 4-8 Health, Physical Education and Creative Arts assessment scheme

The seed includes the subject-specific Grades 4-8 scheme from the 2080 Internal Assessment Standards (printed page 50): 50 internal marks and 50 external marks. Internal marks are participation 4, health project work 8, physical education practical work 14, creative arts practical/project work 14, and quarterly examinations 10. The three practical/project areas remain separate because the source prescribes distinct rubrics and records.

### Science and Technology internal assessment scope correction (Grades 4–8)

The Science and Technology section of the CDC *Internal Evaluation Standards for Student Learning 2080, Basic Level Grades 4–8, Compulsory Subjects* explicitly covers both Grades 4–5 and Grades 6–8. The scheme is therefore registered for Grades 4, 5, 6, 7 and 8, rather than only Grades 6–8.

- Internal assessment: 50 marks; external assessment: 50 marks.
- Participation: 4 marks.
- Practical work: 20 marks.
- Project work: 16 marks.
- Trimester examinations: 10 marks.
- Source location: printed page 34 (physical PDF page 38), Science and Technology section; practical/project rubrics continue on printed pages 35–37.

The practical and project components have separate rubrics and conversion rules. Practical work is evaluated against a 10-point rubric and converted to 20; project work is evaluated against an 8-point rubric and converted to 16. The source also requires unit-wise activity coverage and averaging according to its stated term/year process. This scheme is specific to Science and Technology and is not a generic 50/50 scheme for every subject.

Source: CDC, *Internal Evaluation Standards for Student Learning 2080: Basic Level Grades 4–8, Compulsory Subjects*, physical PDF pages 38–41 (printed pages 34–37).

### Grades 4-8 common assessment methods

The 2080 CDC Internal Assessment Standards also define a common internal-assessment structure for Grades 4-8: participation (4 marks), practical/project work (36 marks), and quarterly examinations (10 marks), making 50 internal marks alongside 50 external marks. Four reusable method records have now been added from the introductory allocation and portfolio guidance (printed page 3):

- Attendance and learning participation, with separate evidence for attendance and active engagement.
- Curriculum-unit project and practical work, with an explicit warning to apply each subject's own split and rubric rather than a universal rubric.
- Quarterly cognitive achievement assessment, using the applicable subject specification table and only content taught in the period.
- Portfolio of formative assessment evidence, organized by subject and curriculum unit.

These are common process records for Grades 4-8; they do not replace subject-specific schemes already seeded for Nepali, English, Mathematics, Science and Technology, Social Studies and Human Value Education, or Health, Physical Education and Creative Arts. The new method records preserve their source code and page provenance. Detailed subject-specific rubric extraction remains a separate task.

### Science and Technology rubric scope and page correction

A source-page review of the Science and Technology section confirms that the practical-work rubric (raw 10, converted to 20) and project-work rubric (raw 8, converted to 16) belong to the Grades 4-8 section, not only Grades 4-5. The two existing rubric records have therefore been corrected to cover Grades 4, 5, 6, 7 and 8. Their printed-page provenance is corrected to pages 36 (practical) and 37 (project). The subject scheme remains 4 participation + 20 practical + 16 project + 10 trimester assessment = 50 internal marks, with 50 external marks. The rubric criteria and conversion multipliers are unchanged.

### Grades 4-8 Health, Physical Education and Creative Arts rubrics

Three subject-specific rubric records have been added from the Health, Physical Education and Creative Arts section of the 2080 Internal Assessment Standards (printed pages 51-53):

- Health education project work: 8 marks.
- Physical education practical work: 14 marks.
- Creative arts practical/project work: 14 marks.

Each rubric retains separate criteria and performance descriptors. These are distinct from one another and from the Science and Technology rubrics. They support the existing HPE internal allocation of participation 4, health project 8, physical education practical 14, creative arts practical/project 14 and quarterly assessment 10 (50 internal marks total). Descriptor wording has been normalized from the Nepali source tables; subject-editor review is recommended before using these as high-stakes automated marking rules.

### Grades 4-8 Social Studies and Human Value Education project/practical rubric

A subject-specific rubric has been added from the 2080 Internal Assessment Standards (printed page 44). It evaluates project/practical work on six dimensions: preparation (4), creativity (4), subject-content presentation (4), collaboration/responsibility/time management (2), classroom presentation (2), and record keeping (2). The raw maximum is 18 and is converted to the scheme's 36-mark project/practical component using a multiplier of 2. The rubric is scoped to Grades 4-8 and to Social Studies and Human Value Education only. Descriptor wording is normalized from the source table and should receive subject-editor review before high-stakes use.
### Grades 4-8 Mathematics practical/project work rubric

A Mathematics-specific rubric has been added from the CDC *Internal Evaluation Standards for Student Learning 2080* (printed pages 29-31; physical PDF pages 33-35). It covers five dimensions for conducting practical/project work (mathematical accuracy, material quality, discussion participation, task completion and time management), plus presentation, question-and-answer participation and documentation. The source gives 4 raw marks for each of the eight criteria (32 raw marks total), and explicitly requires the presentation score to be doubled; the reported total is therefore 36 marks. The seed stores this as criterion-level conversion (presentation 4 raw to 8 reported; the other seven criteria retain 4 marks each) instead of applying an incorrect uniform multiplier to the entire rubric. This rubric is scoped to Mathematics Grades 4-8 only. Descriptor wording is normalized from the Nepali source and requires subject-editor review before high-stakes automated marking.
### English Grades 4-8 participation rubric

The English participation rubric is transcribed from the CDC *Internal Evaluation Standards for Student Learning 2080* (printed page 21). It allocates 2 marks to attendance and 2 marks to performance in teaching-learning activities. Attendance bands are 90% or above = 2, 85% to below 90% = 1.5, 80% to below 85% = 1, and 75% to below 80% = 0.5. The second criterion uses four qualitative performance descriptors scored 2, 1.5, 1 and 0.5. The rubric is scoped to English Grades 4-8. The standard's table does not specify a score for attendance below 75%; do not infer one—schools should follow the applicable official policy for that case. Descriptor wording is normalized from the English source.

### Nepali Grades 4-8 participation rubric

A Nepali participation rubric has been added from the CDC *Internal Evaluation Standards for Student Learning 2080*: the Grades 4-5 Nepali section (printed page 4) and the Grades 6-8 Nepali section (printed page 13) both allocate 4 marks to participation, split equally between attendance (2) and classroom learning participation/activeness (2). The rubric is therefore scoped to Nepali Grades 4-8. Attendance bands are 90% or above = 2, 85% to below 90% = 1.5, 80% to below 85% = 1, and 75% to below 80% = 0.5. The participation criterion uses four qualitative performance levels scored 2, 1.5, 1 and 0.5. The standard does not assign a score for attendance below 75%; no score has been inferred. Descriptor wording is normalized from the Nepali source tables and should be reviewed by a Nepali subject editor before high-stakes automated marking.

### Nepali Grades 4-5 language-skill rubrics

Two subject-specific rubric records have been added from the Nepali (Grades 4-5) section of the CDC *Internal Evaluation Standards for Student Learning 2080*:

- Listening and speaking: 20 marks, with six task dimensions—word-based listening dictation (2), content-based listening dictation (4), listening comprehension (4), oral response/description (2), storytelling (4), and language-function presentation (4).
- Reading and writing: 16 marks, with six task dimensions—reading aloud (2), reading comprehension (4), annotation (2), directed writing (2), response writing (3), and independent writing (3).

The rubrics are limited to Nepali Grades 4-5. They are separate from the 4-mark participation rubric and together correspond to the 36-mark language-skills component in the Grades 4-5 Nepali internal assessment scheme. The source describes terminal-period task evidence and performance scales; the English descriptions in the seed are normalized implementation descriptors, not verbatim translations. For the two 3-mark writing criteria, the four-level marks are proportionally scaled to the criterion maximum for consistent digital scoring. Subject-editor review against the Nepali source tables is required before high-stakes automated marking.

Source: CDC, *Internal Evaluation Standards for Student Learning 2080: Basic Level Grades 4-8, Compulsory Subjects*, Nepali Grades 4-5 section, printed pages 4-9 (physical PDF pages 8-14). The guide's Grades 6-8 Nepali scheme is a separate section and is not used to extend these Grades 4-5 rubrics.

### Grade 4 Nepali source recovery

The Grade 4 Nepali learning-outcome gap is now linked to an official CDC-published source: *Nepali Teacher Guide, Grade 4* (first edition 2080). The guide contains 15 lesson units and lesson-wise learning outcomes, facilitation guidance and assessment prompts. It is registered as `CDC-NEPALI-TEACHER-GUIDE-G4-2080`.

This source is distinct from the Grades 4-5 Student Assessment Guidelines 2083. It is suitable for extracting Grade 4 lesson/theme outcomes, but suggested classroom activities must not be mislabeled as prescribed curriculum outcomes. Structured extraction is still pending; no Grade 4 Nepali outcome records have been fabricated or copied from Grade 5. The official PDF is available at:
https://giwmscdnone.gov.np/media/pdf_upload/%E0%A4%A8%E0%A5%87%E0%A4%AA%E0%A4%BE%E0%A4%B2%E0%A5%80%20%E0%A4%95%E0%A4%95%E0%A5%8D%E0%A4%B7%E0%A4%BE%20%E0%A5%AA%20%E0%A5%A8%E0%A5%A6%E0%A5%AE%E0%A5%A6_vyjkxhb.pdf

### Grade 4 Nepali teacher-guide extraction audit (source review pass)

The official 310-page Grade 4 Nepali Teacher Guide (first edition 2080) has now been reopened and reviewed at document level. Its contents page identifies 15 lesson units and their printed starting pages: 1, 22, 40, 61, 75, 91, 115, 136, 156, 177, 196, 219, 244, 260 and 279 (physical PDF pages 8, 29, 47, 68, 82, 98, 122, 143, 163, 184, 203, 226, 251, 267 and 286 respectively). The guide states that it is intended to help teachers facilitate the subject learning outcomes and textbook activities; it also cautions that the proposed classroom activities are examples that teachers should adapt to their own learners and contexts.

The extracted PDF text layer uses a legacy Nepali font encoding (Preeti-style encoded text), so raw keyword hits cannot be treated as reliable Unicode Nepali wording. The partial import now contains 310 normalized English outcome renderings: 24 from Unit 1 (सबै मेरा गुरु), Days 1-11; 22 from Unit 2 (सुनको मूर्ति), Days 1-11; 21 from Unit 3 (मलाई पुस्तक मन पर्छ), Days 1-12; 18 from Unit 4 (साथीलाई चिठी), Days 1-8; 19 from Unit 5 (खेलकुदको महत्व), Days 1-9; 36 from Unit 6 (भुटको परिणाम), Days 1-12; 34 from Unit 7 (समाजसेवी महावीर पुन), Days 1-12; 35 from Unit 8 (कुरिलो खेती), Days 1-11; and 14 from Unit 9 (घमण्डको फल), Days 1-3. Unit 1 Day 11 was checked in the learning-outcome column on printed page 20; Unit 2 Days 1-11 were checked on printed pages 23, 25, 27-30 and 32-38; Unit 3 Days 1-12 were checked on printed pages 41, 42, 44-45, 47-53, 55, 57 and 59; Unit 4 Days 1-8 were checked on printed pages 61, 63, 65-66 and 69-72; Unit 5 Days 1-9 were checked on printed pages 65, 67-76; Unit 6 Days 1-12 were checked on printed pages 78, 80-91, 93 and 96-97; Unit 7 Days 1-12 were checked on printed pages 100, 102-104 and 123, 125-127, 129, 131-132 and 134; Unit 8 Days 1-11 were checked on printed pages 136, 138, 140, 142, 144-148, 150-151 and 153. Adjacent content, teaching-material and facilitation-activity columns were not imported as outcomes. The guide remains only partially transcribed, and editorial verification against the Nepali source is still required.

Source: CDC, *Nepali Teacher Guide, Grade 4*, first edition 2080, contents page (physical PDF page 7) and introductory guidance (physical PDF pages 2-5), followed by the 15 lesson sections. Official PDF: https://giwmscdnone.gov.np/media/pdf_upload/%E0%A4%A8%E0%A5%87%E0%A4%AA%E0%A4%BE%E0%A4%B2%E0%A5%80%20%E0%A4%95%E0%A4%95%E0%A5%8D%E0%A4%B7%E0%A4%BE%20%E0%A5%AA%20%E0%A5%A8%E0%A5%A6%E0%A5%AE%E0%A5%A6_vyjkxhb.pdf


### Grade 4 Nepali: first partial learning-outcome import

Two hundred and twenty-three outcome records are now stored under source code `CDC-NEPALI-TEACHER-GUIDE-G4-2080`, Grade 4, subject `NEP`. Unit 1, **सबै मेरा गुरु**, contributes 24 records for Days 1-11 (`CDC-G4-NEP-GURU-D01-01` through `D11-02`); Day 11 adds two outcomes from physical PDF page 28 (printed page 20). Unit 2, **सुनको मूर्ति**, contributes 22 outcomes for Days 1-11. Days 1-9 retain the page-level provenance above; Day 10 has two outcomes from physical PDF page 44 (printed page 37), and the additional bell-period session (Day 11 in the seed) has two outcomes from physical PDF page 45 (printed page 38). Unit 3, **मलाई पुस्तक मन पर्छ**, now has 21 outcomes across Days 1-12: three on physical PDF page 48 (printed page 41), three on page 49 (printed page 42), two on page 51 (printed page 44), one on page 52 (printed page 45), one on page 54 (printed page 47), two on page 55 (printed page 48), two on page 57 (printed page 50), one on page 59 (printed page 52), two on page 60 (printed page 53), one on page 62 (printed page 55), two on page 64 (printed page 57), and one on page 66 (printed page 59). The source repeats the heading “दोस्रो दिन” for the session on printed page 44 immediately before “चौथो दिन”; the seed numbers it as Day 3 to preserve the sequence, and this source-heading anomaly must be checked by the Nepali editor. Each row retains page provenance.

The indicators are normalized English renderings of the source's learning-outcome column, not verbatim English text from CDC. They deliberately exclude the adjacent content, teaching-material and facilitation-activity columns. A Nepali-language editor should verify the English renderings against the original Nepali text before high-stakes use. Unit 3's complete lesson-day sequence (Days 1-12) has been extracted and checked through the transition to Unit 4. Unit 4 is now fully extracted across its eight lesson days, with 18 outcomes. Unit 5-15 remain pending; do not describe Grade 4 Nepali coverage as complete.

Source: CDC, *Nepali Teacher Guide, Grade 4*, Unit 1 Day 11 (physical PDF page 28 / printed page 20) and Unit 2 Days 1-11 (physical PDF pages 31, 33-37, 39-41, 44-45 / printed pages 23, 25, 27-30, 32-34, 37-38) and Unit 3 Days 1-12 (physical PDF pages 48-49, 51-52, 54-55, 57, 59-60, 62 and 64, 66 / printed pages 41-42, 44-45, 47-48, 50, 52-53, 55, 57 and 59) and Unit 4 Days 1-8 (physical PDF pages 68, 70, 72-73 and 76-79 / printed pages 61, 63, 65-66 and 69-72).


### Grade 4 Nepali Unit 4 completion

Unit 4, **साथीलाई चिठी**, is now transcribed for all eight lesson days. The 11 new outcomes cover accurate transcription and reply-letter writing (Day 3); courtesy/address terms and concise comprehension answers (Day 4); question construction and topic-based letter writing (Day 5); good-wishes messages and short-u vowel-sign words (Day 6); postpositions, conjunctions and particles (Day 7); and listening comprehension plus presentation of information heard in electronic news (Day 8). These are normalized English renderings of the learning-outcome column, not verbatim CDC English. The import now has 85 Grade 4 Nepali records in total: Unit 1 = 24, Unit 2 = 22, Unit 3 = 21, Unit 4 = 18, Unit 5 = 19, Unit 6 = 36, Unit 7 = 34, Unit 8 = 35 and Unit 9 = 14. The source-location mapper was also corrected so Unit 2, Unit 3 and Unit 4 records identify their actual unit titles rather than incorrectly inheriting Unit 1's label.

Unit 4 source pages: physical PDF pages 68, 70, 72-73 and 76-79; printed pages 61, 63, 65-66 and 69-72. The unit's eight-day sequence is complete; Unit 5, **खेलकुदको महत्व**, is now fully extracted across Days 1-9 (19 outcomes); Unit 6, **भुटको परिणाम**, is complete across all 12 lesson days (36 outcomes). Unit 7, **समाजसेवी महावीर पुन**, is complete across all 12 lesson days (34 outcomes). Unit 8, **कुरिलो खेती**, is complete across all 11 lesson days (35 outcomes). Unit 9, **घमण्डको फल**, is now started with Days 1-3 (14 outcomes); Days 4 onward and Units 10-15 remain pending.


### Grade 4 Nepali Unit 5: initial outcomes

Unit 5, **खेलकुदको महत्व**, is now extracted across all eight lesson days. The 17 normalized English outcomes cover visual discussion, expressive dialogue reading and vocabulary (Day 1); role-play with gestures and expression (Day 2); identifying speakers, supporting opinions and summarizing the dialogue (Day 3); dialogue comprehension/question answering (Day 4); homophone recognition and listening identification (Day 5); paragraph completion, question construction and visual representation (Day 6); dialogue writing and role-play (Day 7); and word-class classification, correct use of ब/व and paragraph composition (Day 8). Source locations are physical PDF pages 72, 74-82 (printed pages 65, 67-75). The guide labels this unit as one work-hour in its introduction, but the teacher-guide sequence presents eight lesson days; the seed preserves those explicit day headings rather than collapsing them into one record.


### Grade 4 Nepali Unit 5 completion

Unit 5, **खेलकुदको महत्व**, is complete for Days 1-9 with 19 outcomes. The source learning-outcome tables were used rather than the adjacent facilitation steps. The Grade 4 Nepali seed now contains 102 records: Unit 1 = 24, Unit 2 = 22, Unit 3 = 21, Unit 4 = 18 and Unit 5 = 17. Physical PDF provenance for Unit 5: pages 72, 74-82; printed pages 65, 67-75. The next extraction target is Unit 6, **भुटको परिणाम**.


Unit 5 Day 9 is also included: listen to the specified passage, answer oral questions and distinguish true/false statements; present the paragraph project. Source: physical PDF page 83 / printed page 76. This raises the Grade 4 Nepali total to 104 records.


### Grade 4 Nepali Unit 6: initial extraction

Unit 6, **भुटको परिणाम**, has started. Days 1-3 add 12 normalized outcomes from the lesson's learning-outcome tables: discussion and questions, expressive reading, pronunciation, vocabulary meaning/use and paragraph comprehension. Day 1 is sourced to physical PDF page 85 / printed page 78; Day 2 to physical page 87 / printed page 80; Day 3 to physical page 88 / printed page 81. These rows exclude teaching activities such as listening exercises where they are not stated in the learning-outcome column. Unit 6 has 12 work-hours and all 12 lesson days are now represented in the seed.


### Grade 4 Nepali Unit 6 completion

Unit 6, **भुटको परिणाम**, is complete across all 12 lesson days, adding 36 normalized English learning-outcome records. Days 4-8 include vocabulary and social-context words, paragraph/story structure, character description, oral/written comprehension, silent and rapid reading, dictation, sequencing, summary writing and guided story writing. Days 9-12 include picture description, cultural description, conversation, punctuation, prefix/suffix word formation, य/ए usage, listening comprehension, oral presentation, school-notice collection and notice writing. The complete Grade 4 Nepali partial seed now contains 140 outcomes: Unit 1 = 24, Unit 2 = 22, Unit 3 = 21, Unit 4 = 18, Unit 5 = 19 and Unit 6 = 36. Unit 6 source locations: physical PDF pages 85, 87-88, 90, 92-94, 97-98, 100, 103-104; printed pages 78, 80-83, 85-88, 90-91, 93 and 96-97. Printed footer numbers on several OCR-extracted pages are imperfect; source-scan review remains necessary.


### Grade 4 Nepali Unit 7: initial extraction

Unit 7, **समाजसेवी महावीर पुन**, is now complete across all 12 lesson days with 34 normalized outcomes. The later lessons add oral/written comprehension, chronological sequencing, identifying main ideas and message, question construction, picture description, silent and timed rapid reading, describing a national figure, guided biography writing, dictation, seeking permission, past-tense verb use, श/ष/स spelling, listening comprehension and personal-profile writing/presentation. Source locations for Days 5-12 are recorded as physical PDF pages 130, 132-134, 136, 138-139 and 141 (printed pages 123, 125-127, 129, 131-132 and 134). The printed-page text layer contains inconsistencies on some pages; these locations should be checked against the PDF page image during the final audit.


### Grade 4 Nepali Unit 7 completion

Unit 7, **समाजसेवी महावीर पुन**, is now represented across all 12 lesson days. Days 5-12 add 18 outcomes covering comprehension and chronological sequencing; main-idea/message extraction and question construction; picture description, silent reading and timed rapid reading; national-personality description and guided biography composition; dictation and permission-seeking language; past tense; श/ष/स spelling; listening comprehension; and reading, writing and presenting a personal profile. The full Grade 4 Nepali partial seed now contains 174 outcomes: Unit 1 = 24, Unit 2 = 22, Unit 3 = 21, Unit 4 = 18, Unit 5 = 19, Unit 6 = 36 and Unit 7 = 34. Unit 7 Days 5-12 source locations: physical PDF pages 130, 132-134, 136, 138-139 and 141; printed pages 123, 125-127, 129, 131-132 and 134. Because the PDF's extracted printed-page labels are inconsistent in places, the page mapping remains subject to visual source-page verification before final publication.


### Grade 4 Nepali Unit 8: initial extraction

Unit 8, **कुरिलो खेती**, is now started with Days 1-6 and 23 normalized outcomes. These cover picture description and discussion; expressive reading, pronunciation, vocabulary and comprehension; essay-structure recognition; vocabulary for local technologies and tools; rapid reading and paragraph-location tasks; oral/written comprehension; understanding the essay's subject and message; question construction; and silent reading. Source locations: physical PDF pages 143, 145, 147, 149, 151-152; printed pages 136, 138, 140, 142 and 144-145. Unit 8 has 11 work-hours and all 11 lesson days are now represented in the seed. The Grade 4 Nepali partial seed now totals 197 outcomes: Unit 1 = 24, Unit 2 = 22, Unit 3 = 21, Unit 4 = 18, Unit 5 = 19, Unit 6 = 36, Unit 7 = 34 and Unit 8 = 23.


### Grade 4 Nepali Unit 8 completion

Unit 8, **कुरिलो खेती**, is now complete across all 11 lesson days with 35 normalized outcomes. Days 7-11 add silent reading and point noting, summary writing, paragraph composition, topic-focused conversation, present-tense recognition/use, छ्य/क्ष spelling, listening comprehension and oral description, and a project involving information gathering about occupations/businesses followed by paragraph writing. Source locations: physical PDF pages 154-155, 157-158 and 160; printed pages 147-148, 150-151 and 153. The complete partial seed now contains 209 Grade 4 Nepali outcomes: Unit 1 = 24, Unit 2 = 22, Unit 3 = 21, Unit 4 = 18, Unit 5 = 19, Unit 6 = 36, Unit 7 = 34 and Unit 8 = 35.


### Grade 4 Nepali Unit 9: initial extraction

Unit 9, **घमण्डको फल**, has started with Days 1-3 and 14 normalized outcomes. These cover picture-based story creation and message recognition, expressive story reading, pronunciation and vocabulary, comprehension questions, and story structure/event sequence. Source locations: physical PDF pages 163, 165 and 167; printed pages 156, 158 and 160. The lesson introduction identifies this as a nine-work-hour story; the remaining lesson days are still pending. Grade 4 Nepali partial seed total: 223 outcomes.


### Grade 4 Nepali Unit 9 completion

Unit 9, **घमण्डको फल**, is now extracted across all ten lesson-day headings in the teacher guide, adding 20 normalized English outcome records for Days 4-10. These cover story vocabulary and category/member word relationships; dictation, paragraph recognition, character description and silent-reading comprehension; event sequencing, question construction, character comparison and written responses; paragraph writing, fact/reason identification, picture description and inference; future-tense recognition/use; chandrabindu/shirbindu, listening comprehension and oral presentation; and guided story composition/presentation. Together with the previously seeded Days 1-3, Unit 9 now contains 34 outcomes.

The source introduction describes the unit as nine work-hours, while the lesson sequence explicitly presents ten day headings. The seed preserves all ten source lesson-day headings rather than silently dropping a session or renumbering it. The new rows use the source learning-outcome column only; facilitation instructions and examples are not imported as separate outcomes. Page provenance for the new rows is recorded as physical PDF pages 169, 171, 173, 175, 177, 179 and 181 (printed pages 162, 164, 166, 168, 170, 172 and 174); page labels in this guide's extracted text should still be checked against rendered page images during the final audit.

The Grade 4 Nepali partial seed now contains **243 outcomes**: Unit 1 = 24, Unit 2 = 22, Unit 3 = 21, Unit 4 = 18, Unit 5 = 19, Unit 6 = 36, Unit 7 = 34, Unit 8 = 35 and Unit 9 = 34. Units 1-9 have outcome rows, but Units 10-15 remain to be extracted and Units 1-2 still need the final completeness audit. This is not a complete Grade 4 Nepali dataset yet.

Source: CDC, *Nepali Teacher Guide, Grade 4*, first edition 2080, Unit 9, **घमण्डको फल**, Days 4-10, physical PDF pages 169-181 (printed pages 162-174), learning-outcome tables. Official source PDF: https://giwmscdnone.gov.np/media/pdf_upload/%E0%A4%A8%E0%A5%87%E0%A4%AA%E0%A4%BE%E0%A4%B2%E0%A5%80%20%E0%A4%95%E0%A4%95%E0%A5%8D%E0%A4%B7%E0%A4%BE%20%E0%A5%AA%20%E0%A5%A8%E0%A5%A0%E0%A5%AE%E0%A5%A0_vyjkxhb.pdf


### Grade 4 Nepali Unit 10: initial extraction

Unit 10, **सानी नदी**, has been started with Days 1-9 and 24 normalized English outcome records. The extracted learning outcomes cover picture/topic discussion, rhythmic poem recitation and structure; pronunciation, vocabulary and comprehension; sound-based rhyming-word formation; accurate word selection and stanza transcription; oral/written question answering; poem reconstruction, prose conversion and stanza-meaning explanation; visual presentation; dictation and polite requests; verb aspect (imperfect/perfect); word order; and the fifth nasal consonants. The seed preserves the source's lesson-day headings and does not import facilitation instructions as additional outcomes.

The new rows record provisional page provenance as physical PDF pages 184, 186, 188, 190, 192, 194, 196, 198 and 200 (printed pages 177, 179, 181, 183, 185, 187, 189, 191 and 193). The PDF text extraction contains inconsistent footer/page labels around this unit, so these sequential page references are provisional and must be checked against rendered page images in the final source audit. Unit 10 is complete across all 11 lesson-day headings. Days 10-11 add listening-comprehension and local folk-song collection, singing, listening and writing outcomes.

The Grade 4 Nepali partial seed now contains **273 outcomes**: Unit 1 = 24, Unit 2 = 22, Unit 3 = 21, Unit 4 = 18, Unit 5 = 19, Unit 6 = 36, Unit 7 = 34, Unit 8 = 35, Unit 9 = 34 and Unit 10 = 30, Unit 11 = 37. Ten units (1-10) have at least one extracted record; Units 3-9 are complete across their identified lesson-day headings, Units 1-2 require final completeness audits, Unit 10 is complete across 11 lesson-day headings; Units 11-15 are not yet extracted.

Source: CDC, *Nepali Teacher Guide, Grade 4*, first edition 2080, Unit 10, **सानी नदी**, Days 1-9, learning-outcome tables. Official source PDF: https://giwmscdnone.gov.np/media/pdf_upload/%E0%A4%A8%E0%A5%87%E0%A4%AA%E0%A4%BE%E0%A4%B2%E0%A5%80%20%E0%A4%95%E0%A4%95%E0%A5%8D%E0%A4%B7%E0%A4%BE%20%E0%A5%AA%20%E0%A5%A8%E0%A5%A0%E0%A5%AE%E0%A5%A0_vyjkxhb.pdf


### Grade 4 Nepali Unit 10 completion

Unit 10, **सानी नदी**, is now complete across all 11 lesson-day headings in the teacher guide, with 30 normalized English outcome records. Days 10-11 add the listening and project outcomes: singing Listening Text 10 with appropriate rhythm; completing listening-comprehension activities; collecting a local folk song from the learner's community; listening to and identifying a collected folk song; singing it; and writing it clearly. The earlier nine days cover picture/topic discussion, rhythmic poem recitation and structure, pronunciation, vocabulary, comprehension, sound-based word formation, transcription, question answering, poem reconstruction, prose conversion, stanza meaning, visual presentation, dictation, polite requests, verb aspects, word order and fifth nasal consonants.

The source explicitly gives Unit 10 **11 work-hours** and presents eleven lesson-day headings. Days 1-9 and Days 10-11 are preserved separately; the last two sessions are not merged into one record. Source locations for the newly added Days 10-11 are provisionally recorded as physical PDF pages 201-202 / printed pages 194-195 in the CDC-hosted edition. The matching 2080 guide copy hosted by Tejbinayak labels these as printed pages 169-171; the guide has pagination differences between hosted copies, so the source-version page map should be visually checked against the exact CDC-hosted PDF before publication.

The Grade 4 Nepali seed now contains **310 outcomes**: Unit 1 = 24, Unit 2 = 22, Unit 3 = 21, Unit 4 = 18, Unit 5 = 19, Unit 6 = 36, Unit 7 = 34, Unit 8 = 35, Unit 9 = 34 and Unit 10 = 30. Units 3-10 are complete across their identified lesson-day headings. Units 1-2 still require final completeness audits; Unit 11 is complete across its ten lesson-day headings; Units 12-15 remain to be extracted.

Source: CDC, *Nepali Teacher Guide, Grade 4*, first edition 2080, Unit 10, **सानी नदी**, Days 10-11, learning-outcome tables. Matching 2080 guide copy: https://tejbinayak.edu.np/wp-content/uploads/2025/06/TG-Nepali-Grade-4.pdf


### Grade 4 Nepali Unit 11: initial extraction

Unit 11, **नारायणहिटी दरबार सङ्ग्रहालय**, is complete across all ten lesson-day headings with 37 normalized English learning-outcome records. Day 1 covers understanding and discussing the introductory topic, describing the lesson image, accurate expressive reading of specified paragraphs, new-word meaning and sentence use, and essay comprehension. Day 2 adds measured/timed reading, accurate pronunciation and vocabulary use, comprehension, and description of a cultural topic. Day 3 covers expressive reading of specified paragraphs, pronunciation, vocabulary meaning and sentence use, silent-reading comprehension, and essay-structure identification. Days 4-6 add essay vocabulary and technical terms, imaginative description, timed reading, oral and written comprehension, essay-summary presentation, question construction, and extracting/presenting information from a wall calendar. Days 7-9 add silent reading and point extraction, summary writing, picture description, model news-report writing, guided paragraph writing, curiosity-focused conversation, case-marker use, and correct short-i/short-u spelling. Day 10 adds listening comprehension, question answering and discussion, plus collecting and presenting information about a museum.

The current extraction uses the learning-outcome column only; facilitation steps and evaluation prompts have not been added as independent outcomes. Page references are provisional for the CDC-hosted edition: physical PDF pages 203, 205 and 207 / printed pages 196, 198 and 200. The alternate copy used to cross-check the learning-outcome text has different pagination (printed pages 172-178 at this point), so final page mapping should be visually reconciled against the CDC-hosted PDF.

The Grade 4 Nepali seed now contains **287 outcomes**: Unit 1 = 24, Unit 2 = 22, Unit 3 = 21, Unit 4 = 18, Unit 5 = 19, Unit 6 = 36, Unit 7 = 34, Unit 8 = 35, Unit 9 = 34, Unit 10 = 30 and Unit 11 = 14. Unit 11 is in progress; Units 12-15 remain. Units 1-2 still require final completeness audits.

Source: CDC, *Nepali Teacher Guide, Grade 4*, first edition 2080, Unit 11, **नारायणहिटी दरबार सङ्ग्रहालय**, Days 1-3, learning-outcome tables. Cross-check copy: https://tejbinayak.edu.np/wp-content/uploads/2025/06/TG-Nepali-Grade-4.pdf


### Current verified snapshot — Grade 4 Nepali Teacher Guide (Unit 12 in progress)

This snapshot supersedes earlier historical progress paragraphs above where their counts or unit status differ.

The seed now contains **317 Grade 4 Nepali learning outcomes in 119 lesson-day records**:
- Unit 1 गुरु: 24 outcomes (recorded; final completeness audit pending)
- Unit 2 मूर्ति: 22 (recorded; final completeness audit pending)
- Unit 3 पुस्तक: 21
- Unit 4 साथीलाई चिठी: 18
- Unit 5 खेलकुद: 19
- Unit 6 झुटको परिणाम: 36
- Unit 7 समाजसेवी महावीर पुन: 34
- Unit 8 कुरिलो खेती: 35
- Unit 9 घमण्डको फल: 34
- Unit 10 सानी नदी: 30
- Unit 11 नारायणहिटी दरबार सङ्ग्रहालय: 37
- Unit 12 निसाफ: 7 (Days 1-2 only; incomplete)

Units 3-11 have been extracted across their identified lesson-day sequences. Units 1-2 need a final completeness audit. Unit 12 is in progress; Units 13-15 have not yet been extracted. The 317 indicators are normalized English renderings of the Nepali learning-outcome column, not verbatim CDC English; they exclude facilitation steps and assessment prompts unless the source itself states them as learning outcomes.

Unit 12, **निसाफ**, is an 11-work-hour story unit. The first two lesson-day records add seven outcomes:
- Day 1: identify and discuss the story context; perform measured expressive reading with appropriate pace, pauses and punctuation; pronounce story vocabulary, understand meanings and use words in sentences.
- Day 2: read paragraphs 7-13 aloud with appropriate pace, pauses and expression; pronounce and use story vocabulary; answer listening-comprehension questions; describe an event.

The matching 2080 guide copy exposes Unit 12 from printed page 194. The CDC-hosted edition's contents page lists Unit 12 from printed page 219; therefore the seed maps these two days provisionally to physical PDF pages 226 and 228 / printed pages 219 and 221. This edition-to-edition page mapping must be checked against rendered CDC PDF pages before publication. Only Days 1-2 are included; no outcomes for the remaining nine work-hours have been inferred.

Cross-check source: https://tejbinayak.edu.np/wp-content/uploads/2025/06/TG-Nepali-Grade-4.pdf (Unit 12, Day 1-2). Official CDC edition and contents listing: https://giwmscdnone.gov.np/media/pdf_upload/%E0%A4%A8%E0%A5%87%E0%A4%AA%E0%A4%BE%E0%A4%B2%E0%A5%80%20%E0%A4%95%E0%A4%95%E0%A5%8D%E0%A4%B7%E0%A4%BE%20%E0%A5%AA%20%E0%A5%A8%E0%A5%A0%E0%A5%AE%E0%A5%A0_vyjkxhb.pdf


### Source-access update — continuation remains partially blocked

The earlier note claiming that a complete 271-page text extraction had become accessible was incorrect and is superseded here. The readable matching 2080 guide copy hosted by Tejbinayak exposes 7,580 extracted lines, but its text terminates during Unit 12, Day 2. The CDC-hosted PDF search index confirms the contents-page entries for Units 12-15, but the PDF itself is not currently accessible through the document reader for lesson-day extraction. The TOC identifies Unit 12 निसाफ at printed page 194, Unit 13 घले गाउँ at page 214, Unit 14 जुनतारा हुन at page 234 and Unit 15 साथी at page 255.

The seed remains at 317 normalized English outcomes in 119 lesson-day records. Units 1 and 2 each contain eleven day-number records (24 and 22 outcomes respectively). This confirms that their lesson-day sequences are represented, but it is not a full row-by-row comparison of every seeded outcome with the source tables. Unit 12 still has only Days 1-2 (7 outcomes); Units 13-15 remain unseeded. Do not infer outcomes from teaching procedures, textbook-only content or the unit introduction.

Accessible cross-check copy: https://tejbinayak.edu.np/wp-content/uploads/2025/06/TG-Nepali-Grade-4.pdf. CDC-hosted contents index: https://giwmscdnone.gov.np/media/pdf_upload/%E0%A4%A8%E0%A5%87%E0%A4%AA%E0%A4%BE%E0%A4%B2%E0%A5%80_d7bxiq3.pdf.

The earlier continuation hold is superseded. A complete CDC-hosted copy of the Grade 4 Nepali Teacher Guide (first edition 2080) is now accessible with a full 8,930-line text extraction and 271 PDF pages. Its contents page confirms Unit 12 निसाफ begins at printed page 194, Unit 13 घले गाउँ at page 214, Unit 14 जुनतारा छुन at page 234 and Unit 15 साथी at page 255. The full source makes it possible to continue the remaining lesson-day extraction; it does not itself mean those records have been seeded.

The seed remains at 317 normalized English outcomes in 119 lesson-day records at this checkpoint. Units 1 and 2 each have all eleven day-number records present (24 and 22 outcomes respectively); this is a structural day-sequence check only, not yet a row-by-row content audit against every source table. Unit 12 still has only Days 1-2 (7 outcomes); Units 13-15 remain unseeded. The next pass is to verify Unit 1-2 outcome wording and extract Unit 12 Days 3-11, then Units 13-15. Do not infer outcomes from teaching procedures or textbook-only descriptions.

Current CDC-hosted source: https://giwmscdnone.gov.np/media/pdf_upload/%E0%A4%A8%E0%A5%87%E0%A4%AA%E0%A4%BE%E0%A4%B2%E0%A5%80_d7bxiq3.pdf.


### Latest extraction checkpoint — Grade 4 Nepali Unit 12 Days 3-4

The matching first-edition 2080 Nepali Grade 4 teacher-guide mirror is now readable in full through the PDF reader: 271 PDF pages and 8,930 extracted text lines. This corrects the earlier access limitation recorded above: the 7,580-line truncation was an earlier reader result, not the full document. The complete mirror text exposes the remaining Unit 12 lesson-day tables and Units 13-15. The CDC-hosted URL remains separately listed as the official source; do not confuse its indexed contents listing with the full readable mirror copy.

Two more Unit 12 learning-day records have been added from the guide's explicit learning-outcome columns:
- Day 3, printed page 220 / physical PDF page 227: timed expressive reading of paragraphs 8-14; correct pronunciation of specified words; understanding and sentence use of new vocabulary; silent reading with comprehension.
- Day 4, printed page 222 / physical PDF page 229: lesson vocabulary meaning and sentence use; identification, understanding and use of traditional measurement and currency vocabulary; presentation of inferences, imagination and opinions based on lesson content.

The Grade 4 Nepali seed now contains **324 normalized English outcomes in 121 lesson-day records**. Unit 12 निसाफ now has 14 outcomes across Days 1-4. Units 1-2 still need their detailed row-by-row audit; Units 12 Days 5-11 and Units 13-15 remain to be extracted. The extraction uses learning-outcome table entries only and does not promote facilitation steps or assessment prompts into outcomes.

Readable 2080 guide copy: https://tejbinayak.edu.np/wp-content/uploads/2025/06/TG-Nepali-Grade-4.pdf


### Unit 12 continuation — Day 5

Unit 12, **निसाफ**, Day 5 has now been added from the learning-outcome table on printed page 224 / physical PDF page 225. The five normalized outcomes cover silent reading and comprehension, oral and written comprehension responses, timed aloud reading of the specified paragraph, and answering lesson-based questions orally and in writing.

The seed now contains **329 Grade 4 Nepali outcomes across 122 lesson-day records**. Unit 12 has 19 outcomes across Days 1-5. Remaining work: Unit 12 Days 6-11, Units 13-15, and the detailed row-by-row audit of Units 1-2. No facilitation-only instructions or assessment prompts were added as outcomes.

Readable guide source, Day 5 outcome table: https://tejbinayak.edu.np/wp-content/uploads/2025/06/TG-Nepali-Grade-4.pdf


### Unit 12 source-page provenance correction and Day 6

A full-page recheck against the 271-page readable 2080 PDF exposed an earlier page-mapping error in the Unit 12 continuation notes and seed rows. The PDF's printed page labels are the authoritative page references; the physical PDF page is the one-based PDF page number. Unit 12 Day 1-6 now map as follows:

| Day | Physical PDF page | Printed page |
|---|---:|---:|
| 1 | 197 | 195 |
| 2 | 199 | 197 |
| 3 | 201 | 199 |
| 4 | 203 | 201 |
| 5 | 204 | 202 |
| 6 | 206 | 204 |

The earlier Day 3-5 references to printed pages 220, 222 and 224 (and physical pages 227, 229 and 225) were incorrect and have been corrected in the seed. The older provisional page-mapping statements above are superseded by this table.

Day 6's explicit learning-outcome column adds three outcomes: identify and use lesson vocabulary, identify and use collective nouns, and identify and use onomatopoeic words. The source table appears on printed page 204 (physical PDF page 206).

The seed now contains **332 Grade 4 Nepali outcomes across 123 lesson-day records**. Unit 12 has **22 outcomes across Days 1-6**. Remaining extraction: Days 7-11 and Units 13-15; the Units 1-2 row-by-row audit is still outstanding.

Source: *Nepali Teacher Guide, Grade 4*, first edition 2080, Unit 12 Days 1-6, https://tejbinayak.edu.np/wp-content/uploads/2025/06/TG-Nepali-Grade-4.pdf.


### Unit 12 continuation — Days 7-11

The readable 2080 guide's Unit 12 learning-outcome tables were continued through the later lesson days. The seed now includes these additional rows:
- Day 7 (printed page 205): answer lesson-based comprehension questions orally; write concise answers; present personal opinions based on the lesson.
- Day 8 (printed page 206): describe a picture with attention to context, subject, characters, setting and imagination; use polite apology expressions in context.
- Day 9 (printed page 208): identify and use grammatical gender agreement.
- Day 10 (printed page 209): complete dictation accurately; identify and use words containing long इकार and long उकार vowel marks.
- Day 11 (printed page 213): write a guided story with a suitable title, relevant context and meaningful conclusion; review and improve story content using feedback.

The Day 11 wording is normalized from the lesson's guided-story-writing and content-review outcomes. It is not a transcription of the teacher's facilitation instructions. The source labels and pagination around the later daily headings are not perfectly consistent in the extracted text; the printed-page references above are provisional pending visual-page review. The day-number sequence is retained as recorded in the source tables.

The seed currently contains **342 Grade 4 Nepali outcomes across 128 lesson-day records**; Unit 12 now has Days 1-11 represented. This completes the recorded day sequence for Unit 12, but it does not yet constitute a row-by-row audit of every outcome or a visual confirmation of all page labels. Units 13-15 remain to be extracted, and Units 1-2 still need detailed content audits.

Source pages: Unit 12, printed pages 205-213, readable guide copy https://tejbinayak.edu.np/wp-content/uploads/2025/06/TG-Nepali-Grade-4.pdf.


### Unit 13 — घले गाउँ, Days 1-4

The Grade 4 Nepali Teacher Guide's Unit 13 learning-outcome tables have been transcribed for the first four lesson days. The seed adds 15 normalized outcomes across four records:
- Day 1 — printed page 216 (physical PDF page 218): discuss lesson content; understand and describe travel-related pictures; read specified paragraphs aloud with accurate pronunciation and expression; understand and use new vocabulary; answer lesson comprehension questions.
- Day 2 — printed page 218 (physical PDF page 220): expressive reading of specified paragraphs; understand and use new vocabulary in sentences; answer lesson-based comprehension questions. A duplicated reading line in the extracted column was normalized to one outcome.
- Day 3 — printed page 220 (physical PDF page 222): expressive reading; correct pronunciation; vocabulary meaning and sentence use; silent reading and comprehension.
- Day 4 — printed page 222 (physical PDF page 224): understand and use lesson vocabulary; identify and use traditional measurement/currency vocabulary; present inferences, imagination and opinions based on the lesson.

The Unit 13 provenance section mapping has also been added to the seed. These records are derived from the guide's explicit learning-outcome column, not its teaching procedures or assessment prompts.

The seed now contains **357 Grade 4 Nepali outcomes across 132 lesson-day records**. Unit 13 has Days 1-4 recorded; Days 5 onward remain to be extracted. Units 14-15 remain unseeded, and Units 1-2 still require the detailed row-by-row content audit. These are extraction counts, not a claim that the full Grade 4 guide is complete or that database records have been imported.

Readable first-edition 2080 guide: https://tejbinayak.edu.np/wp-content/uploads/2025/06/TG-Nepali-Grade-4.pdf (Unit 13, printed pages 216-222).


### Unit 13 continuation — Days 5-9

Five further lesson-day records have been added for **घले गाउँ** from the guide's learning-outcome column:
- Day 5 — printed page 224 / physical PDF page 225: silent reading with comprehension; oral and written responses to lesson questions.
- Day 6 — printed page 225 / physical PDF page 226: silent reading of travelogue paragraphs; identifying and noting main ideas; presenting the notes.
- Day 7 — printed page 227 / physical PDF page 228: identifying main ideas in a paragraph; recording key points and preparing a summary; describing a picture with relevant context and details.
- Day 8 — printed page 229 / physical PDF page 230: writing a sequential account of a journey or educational visit; describing one's own place in a meaningful sequence.
- Day 9 — printed page 230 / physical PDF page 231: presenting and writing a sequential journey account; identifying and using singular/plural agreement; identifying and using halant and ajanta forms.

The Unit 13 seed sequence now covers Days 1-9, with **30 normalized outcomes** in nine lesson-day records. The overall Grade 4 Nepali Teacher Guide seed now contains **372 outcomes across 137 lesson-day records**. Day 10 onward in Unit 13, Units 14-15, and the detailed row-by-row audits of Units 1-2 remain outstanding. Counts refer to seed records only; no database import has been performed.

Source: *Nepali Teacher Guide, Grade 4*, first edition 2080, Unit 13, printed pages 224-230, readable copy https://tejbinayak.edu.np/wp-content/uploads/2025/06/TG-Nepali-Grade-4.pdf.


### Unit 13 — Day 10

Day 10 of **घले गाउँ** has been added from the explicit learning-outcome column on printed page 233 (physical PDF page 234). Four outcomes cover listening to and understanding Listening Text 13, answering listening-comprehension questions, discussing and presenting information from the audio, and expressing ideas through a creative-writing task.

Unit 13 now has Days 1-10 recorded, with **34 normalized outcomes** across ten lesson-day records. The full Grade 4 Nepali seed now contains **376 outcomes across 138 lesson-day records**. Unit 13's remaining lesson-day sequence, Units 14-15, and the detailed row-by-row audit of Units 1-2 are still outstanding. These are seed-only counts; no database import has occurred.

Source: *Nepali Teacher Guide, Grade 4*, first edition 2080, Unit 13 Day 10, printed page 233, readable copy https://tejbinayak.edu.np/wp-content/uploads/2025/06/TG-Nepali-Grade-4.pdf.


### Unit 13 completion and Unit 14 — Days 1-8

A source-sequence check confirms that **Unit 13, घले गाउँ, is a 10-work-hour unit**: its Day 10 table on printed page 233 is followed directly by Unit 14 on printed page 234. Therefore Unit 13 is complete at Days 1-10 (34 normalized outcomes); the earlier note that more Unit 13 days remained is superseded.

The seed now adds the first eight lesson-day records for **Unit 14, जुनतारा छुन**:
- Day 1 — printed page 235 / physical PDF page 237: describe pre-reading visuals; recite the poem with rhythm; identify poem structure; pronounce new vocabulary.
- Day 2 — printed page 237 / physical PDF page 239: understand and use poem vocabulary; demonstrate contextual comprehension; convert selected rhythmic lines into prose.
- Day 3 — printed page 239 / physical PDF page 241: explain the poem's meaning and central message; answer poem-based questions; write the overall meaning in the learner's own words.
- Day 4 — printed page 240 / physical PDF page 242: identify same-sound/similarly structured words and identify letters occurring in the poem's stanzas.
- Day 5 — printed page 241 / physical PDF page 243: transcribe the specified stanza; describe the poem's meaning; express an independent opinion.
- Day 6 — printed page 242 / physical PDF page 244: note the poem's content and present a self-introduction.
- Day 7 — printed page 244 / physical PDF page 246: identify and use grammatical gender agreement.
- Day 8 — printed page 245 / physical PDF page 247: participate in discussion and interaction; identify and use the different forms of र in context.

These are normalized English renderings of the guide's **learning-outcome column**. Facilitation instructions and assessment prompts are not promoted into outcome records. Unit 14 has 11 work-hours arranged across ten daily lesson tables; the source proceeds to Unit 15 immediately after Day 10. Unit 15 and the detailed row-by-row audit of Units 1-2 also remain outstanding.

The Grade 4 Nepali seed now contains **396 normalized outcomes across 146 lesson-day records**: Unit 13 is complete (34 outcomes / 10 days), and Unit 14 has 25 outcomes / 10 days. Counts refer to source-backed seed records only; no database import has been performed.

Source: *Nepali Teacher Guide, Grade 4*, first edition 2080, Unit 14, printed pages 235-245, https://tejbinayak.edu.np/wp-content/uploads/2025/06/TG-Nepali-Grade-4.pdf.


### Unit 14 completion — Days 9-10

The guide's Unit 14, **जुनतारा छुन**, has ten daily lesson tables, although its unit header lists 11 work-hours. The tenth-day table is followed by the introduction to Unit 15, so the unit sequence is complete at Day 10; the work-hour count must not be mistaken for an eleven-day sequence.

Two final lesson-day records have been added:
- Day 9 — printed page 246 / physical PDF page 248: respond orally and discuss the listening text; write dictated text; compose a poem through a creative-writing task.
- Day 10 — printed page 247 / physical PDF page 250: present a creative work; compose and present an original poem.

Unit 14 is now complete with **25 normalized outcomes across Days 1-10**. The overall Grade 4 Nepali seed now contains **401 outcomes across 148 lesson-day records**. Unit 15 remains to be extracted, and the detailed row-by-row audits of Units 1-2 remain outstanding. These are source-backed seed counts only; no database import has been performed.

Source: *Nepali Teacher Guide, Grade 4*, first edition 2080, Unit 14, printed pages 235-247, https://tejbinayak.edu.np/wp-content/uploads/2025/06/TG-Nepali-Grade-4.pdf.


### Unit 15 — साथी — Days 1-5

The final Grade 4 Nepali guide unit, **साथी**, is now being extracted. Five daily lesson records have been added from the learning-outcome column:
- Day 1 — printed page 250 / physical PDF page 252: identify and discuss story context; read aloud expressively; pronounce, understand and use lesson vocabulary; recognize punctuation in expressive reading.
- Day 2 — printed page 251 / physical PDF page 253: expressive reading of specified paragraphs; pronunciation and meaning of difficult words; use vocabulary in sentences; silent reading/comprehension; describe story events in sequence.
- Day 3 — printed page 252 / physical PDF page 254: expressive reading of paragraphs 24 to the end; pronunciation and contextual use of vocabulary; silent reading/comprehension.
- Day 4 — printed page 254 / physical PDF page 256: identify story structure and event sequence; identify main events; write character profiles.
- Day 5 — printed page 256 / physical PDF page 258: identify and use inclusive/exclusive words, kinship terms and ornament-related vocabulary; use lesson vocabulary in context.

The Grade 4 Nepali seed now contains **418 normalized outcomes across 153 lesson-day records**. Unit 15 currently has Days 1-5 represented; its remaining daily tables must be extracted before this final unit can be marked complete. These are source-backed seed records only; no database import has been performed.

Source: *Nepali Teacher Guide, Grade 4*, first edition 2080, Unit 15, printed pages 250-256, https://tejbinayak.edu.np/wp-content/uploads/2025/06/TG-Nepali-Grade-4.pdf.


### Unit 15 continuation — Days 6-9

Four more lesson-day records have been added from the Unit 15 learning-outcome column:
- Day 6 — printed page 258 / physical PDF page 259: accurate dictation; identify and record key points; write a summary; write a message conveying the story's central message.
- Day 7 — printed page 260 / physical PDF page 262: identify story structure; answer story-based questions orally and in concise writing; formulate questions from the story.
- Day 8 — printed page 261 / physical PDF page 263: interpret a picture and compose a context-based story; describe a personal experience appropriately.
- Day 9 — printed page 263 / physical PDF page 264: identify and use honorific forms and appropriate levels of honorific expression.

Unit 15 now has Days 1-9 represented. Overall Grade 4 Nepali seed totals are **430 normalized outcomes across 157 lesson-day records**. Day 10 onward remains to be extracted before Unit 15 can be marked complete. No database import has been performed.


### Unit 15 completion — Days 10-11

The final two daily tables have been added:
- Day 10 — printed page 265 / physical PDF page 267: transcribe the specified paragraph; identify and use joined and separated word forms (पदयोग / पदवियोग); edit and rewrite text using correct word spacing.
- Day 11 — printed page 266 / physical PDF page 268: rewrite a guided story with changed characters; produce a coherent guided story with title, context and conclusion; present the rewritten story orally.

The source labels this unit as 11 work-hours and provides daily lesson tables through Day 11. Unit 15, **साथी**, is now marked complete in the extraction: Days 1-11. The detailed row-by-row audit of Units 1-2 remains outstanding.

The Grade 4 Nepali teacher-guide seed now has **445 normalized outcomes across 159 lesson-day records**. All 15 units have at least one recorded lesson sequence, and Units 13-15 are complete. These counts refer to source-backed seed entries, not database records. No database import has been performed.

Source: *Nepali Teacher Guide, Grade 4*, first edition 2080, Unit 15, printed pages 250-266, https://tejbinayak.edu.np/wp-content/uploads/2025/06/TG-Nepali-Grade-4.pdf.


### Verified count correction — Unit 15 complete

A fresh parse of the committed seed file corrects the provisional arithmetic in the preceding progress notes. The authoritative current totals are **440 normalized outcomes across 159 lesson-day records**, not 445. Unit 15 contributes **39 outcomes across 11 days**. The full unit/day record check confirms Unit 15 Days 1-11 are present. This correction supersedes the provisional totals in the immediately preceding Unit 15 appendices. No database import has been performed.


### Unit 1 source-page audit — Days 7-11

A row-by-row check of the daily lesson headings and page labels in the first-edition 2080 guide corrected the remaining Unit 1 provenance references. The verified locations are:

| Lesson day | PDF page index | Printed page |
|---:|---:|---:|
| 7 | 17 | 15 |
| 8 | 18 | 16 |
| 9 | 19 | 17 |
| 10 | 20 | 18 |
| 11 | 21 | 19 |

These replace the previous incorrect page references in the seed. Together with the earlier corrections for Days 1-6, all 11 Unit 1 daily records now point to the guide pages containing their daily tables. This is a source-location audit; it does not by itself certify that every normalized outcome has been independently checked against every source-column row. Unit 2 still requires its detailed audit. Current seed totals remain **440 normalized outcomes across 159 lesson-day records**; no database import has been performed.

Source: *Nepali Teacher Guide, Grade 4*, first edition 2080, Unit 1, printed pages 4-19, readable copy https://tejbinayak.edu.np/wp-content/uploads/2025/06/TG-Nepali-Grade-4.pdf.


### Unit 2 source-page audit — Day 1

The Unit 2, **सुनको मूर्ति**, first daily learning-outcome table begins at PDF page index 23 and corresponds to printed page 22. The seed's former reference (PDF page 31 / printed page 23) was incorrect and has been corrected. The table's learning-outcome column includes context identification and discussion, timed expressive reading of paragraphs 1-5, and vocabulary pronunciation, meaning and sentence use. Unit 2 Days 2-11 remain under source-page verification; no broad page-offset assumption has been applied.

Source: *Nepali Teacher Guide, Grade 4*, first edition 2080, Unit 2 Day 1, readable copy https://tejbinayak.edu.np/wp-content/uploads/2025/06/TG-Nepali-Grade-4.pdf.


### Unit 2 source-page audit — Days 2-5

The guide's daily learning-outcome tables and printed page footers were checked for the next four lesson days. The seed references are corrected as follows:

| Lesson day | PDF page index | Printed page |
|---:|---:|---:|
| 2 | 25 | 24 |
| 3 | 26 | 25 |
| 4 | 27 | 26 |
| 5 | 28 | 27 |

These corrections replace the prior references for Unit 2 Days 2-5. The relevant source tables identify silent reading and comprehension (Day 2), story structure/events and character description (Day 3), summary and story message (Day 4), and synonyms/antonyms (Day 5). Unit 2 Days 6-11 remain to be checked. This records source-page corrections, not a full independent audit of every outcome in the unit.

Source: *Nepali Teacher Guide, Grade 4*, first edition 2080, Unit 2, daily tables around printed pages 23-27, readable copy https://tejbinayak.edu.np/wp-content/uploads/2025/06/TG-Nepali-Grade-4.pdf.


### Unit 2 source-page audit — Days 6-11 and full sequence

The remaining six daily tables for **सुनको मूर्ति** have now been checked against the first-edition 2080 guide. The seed source references are corrected:

| Lesson day | PDF page index | Printed page |
|---:|---:|---:|
| 6 | 29 | 28 |
| 7 | 30 | 29 |
| 8 | 31 | 30 |
| 9 | 33 | 32 |
| 10 | 34 | 33 |
| 11 | 35 | 34 |

The relevant learning-outcome column progresses through inference/opinion and question construction (Day 6), respectful speech (Day 7), adjective use (Day 8), dictation and short-u vowel-sign words (Day 9), listening comprehension and guided story writing (Day 10), and guided story writing/picture-story presentation (Day 11). These descriptions are checked against the outcome column, not inferred from teaching procedures or assessment prompts.

**Unit 2 source-page sequence is now verified for all 11 days.** This does not yet certify every English normalization as a literal one-to-one translation; that requires a separate content audit. Unit 1 and Unit 2 page provenance are now corrected across 22 lesson-day records. Current seed totals remain **440 normalized outcomes across 159 lesson-day records**; no database import has been performed.

Source: *Nepali Teacher Guide, Grade 4*, first edition 2080, Unit 2, printed pages 22-34, readable copy https://tejbinayak.edu.np/wp-content/uploads/2025/06/TG-Nepali-Grade-4.pdf.



### Unit 1 and Unit 2 outcome audit — first tranche

A source-column comparison has now been carried out for Unit 1 Days 1-9 and Unit 2 Days 1-3 using the first-edition 2080 PDF, distinguishing the **learning-outcome** column from the separate teaching/facilitation and assessment sections.

- **Unit 1, Days 1-9:** 19 normalized outcome entries reviewed. The recorded outcomes cover visual/context description, rhythmic poem recitation and structure, poem vocabulary and prose conversion, central meaning and comprehension, sound/structure and letter recognition, stanza transcription and opinion, content notes and self-introduction, nouns, pronouns, and short-i vowel-sign words.
- **Unit 2, Days 1-3:** 9 normalized outcome entries reviewed. The recorded outcomes cover story context and timed expressive reading with vocabulary; silent reading, vocabulary and comprehension; and story structure, events and character description.

Within this tranche, the seed's normalized outcome statements correspond to the source learning-outcome columns at the recorded lesson-day level. No seed wording or skill-area change was justified by the rows reviewed. This is a semantic/coverage check of the listed rows, not a certified literal translation, and it does not establish that no omitted row exists outside the inspected columns.

**Audit progress:** 12 of the 22 Unit 1-2 daily tables have had an outcome-column comparison (28 existing normalized entries reviewed). Remaining: Unit 1 Days 10-11 and Unit 2 Days 4-11. The page-provenance audit remains complete for all 22 days. The overall seed remains **440 outcomes across 159 lesson-day records**. These are seed-file records only; no database import or staging/production write has been performed.

Source: *Nepali Teacher Guide, Grade 4*, first edition 2080, Unit 1 printed pages 4-17 and Unit 2 printed pages 22-25, https://tejbinayak.edu.np/wp-content/uploads/2025/06/TG-Nepali-Grade-4.pdf.



### Unit 1-2 outcome audit — daily-table comparison completed

The comparison has now been extended through the remaining Unit 1 and Unit 2 daily learning-outcome tables. All **22 of 22 daily tables** across these two units have been checked against the guide's learning-outcome columns. The seed contains **46 normalized outcome entries** for these two units (Unit 1: 24; Unit 2: 22), and all 46 have been reviewed at the outcome-row level.

The review checked that each seeded statement is grounded in the correct day's outcome column and did not promote facilitation instructions or assessment prompts into learning outcomes. No additional seed edits were made in this pass because no further omission or mistranslation was sufficiently established from the extracted source text. This is a completed first-pass semantic review, not a certified word-for-word translation or independent visual/OCR verification of every Nepali glyph. Any uncertain phrase should be escalated for manual page-image review rather than silently normalized.

**Unit 1-2 audit status:** page provenance 22/22 verified; outcome-row comparison 22/22 daily tables and 46/46 seeded entries reviewed. The broader Grade 4 guide seed remains **440 normalized outcomes across 159 lesson-day records**. No database import or staging/production write has been performed.

Source: *Nepali Teacher Guide, Grade 4*, first edition 2080, Units 1-2, printed pages 4-34, https://tejbinayak.edu.np/wp-content/uploads/2025/06/TG-Nepali-Grade-4.pdf.



### Unit 3 — मलाई पुस्तक मन पर्छ: source audit and provenance correction

The first-edition 2080 PDF was visually checked page-by-page for all twelve daily learning-outcome tables in Unit 3. The prior seed page references were offset and did not point to the correct source pages. All twelve records have now been corrected:

| Day | PDF page index | Printed page |
|---:|---:|---:|
| 1 | 37 | 35 |
| 2 | 39 | 37 |
| 3 | 40 | 38 |
| 4 | 41 | 39 |
| 5 | 42 | 40 |
| 6 | 43 | 41 |
| 7 | 44 | 42 |
| 8 | 45 | 43 |
| 9 | 48 | 46 |
| 10 | 49 | 47 |
| 11 | 51 | 49 |
| 12 | 52 | 50 |

The source-column review covered the seeded outcome rows for all twelve days (21 normalized English entries). The main content sequence is: expressive reading and vocabulary; timed/pair reading; silent comprehension and main-point notes; essay structure and comprehension; multiple-meaning words; word formation and concise answers; question construction and summary; paragraph composition; welcome expression and long-इकार words; verb identification/use; listening comprehension and children's-program discussion; and paragraph composition under a specified title.

One translation was tightened on Day 6: the unsupported word **“syllables”** was removed. The source says to form words by adding or removing वर्ण/अक्षर (letters/characters); the seed now says “Form new words by adding or removing letters.”

The visual page check establishes the daily-table page locations. The English review is a normalized semantic rendering, not a certified word-for-word translation. No facilitation instructions or assessment-only prompts were added as learning outcomes.

**Unit 3 status:** 12/12 daily tables reviewed; 12/12 page references corrected; 21/21 existing normalized outcome entries reviewed. Overall Grade 4 Nepali seed totals remain **440 outcomes across 159 lesson-day records**. No database import or staging/production write has been performed.

Source: *Nepali Teacher Guide, Grade 4*, first edition 2080, Unit 3, printed pages 35-50, https://tejbinayak.edu.np/wp-content/uploads/2025/06/TG-Nepali-Grade-4.pdf.



### Unit 4 — साथीलाई चिठी: source audit and provenance correction

The eight daily learning-outcome tables for Unit 4 were checked against the first-edition 2080 PDF. The prior seed page references were offset; all eight have been corrected to the physical PDF page index and the printed page shown in the guide:

| Day | PDF page index | Printed page |
|---:|---:|---:|
| 1 | 54 | 52 |
| 2 | 56 | 54 |
| 3 | 57 | 55 |
| 4 | 58 | 56 |
| 5 | 59 | 57 |
| 6 | 61 | 59 |
| 7 | 63 | 61 |
| 8 | 64 | 62 |

The source-column comparison covered all **17 retained normalized outcome entries**. One unsupported entry was removed from Day 1: “Read the specified text aloud within the allotted time.” The phrase describes the lesson content/reading task in the left-hand column, not a separate learning outcome in the middle column. The actual outcomes retained for that day are visual comprehension/discussion, expressive reading of the textbook letter, and pronunciation/meaning/use of lesson vocabulary.

Days 2-8 were checked against their outcome columns for silent reading and comprehension, letter-format imitation and writing, transcription/reply writing, courtesy/address vocabulary, question construction and letter composition, good-wishes writing and short-u vowel-sign words, postpositions/conjunctions/particles, and listening/news comprehension. No other outcome wording change was justified in this pass.

**Unit 4 status:** 8/8 daily tables checked; 8/8 page references corrected; 17/17 retained outcome entries reviewed; one unsupported row removed. The seed now contains **440 normalized Grade 4 Nepali outcomes across 159 lesson-day records** after the correction. These remain seed-file records only; no database import or staging/production write has been performed.

Source: *Nepali Teacher Guide, Grade 4*, first edition 2080, Unit 4, printed pages 52-62, https://tejbinayak.edu.np/wp-content/uploads/2025/06/TG-Nepali-Grade-4.pdf.


### Unit 5 — खेलकुदको महत्व: page and learning-outcome audit

The nine daily learning-outcome tables for Unit 5 were checked against the first-edition 2080 PDF, including the rendered page images and printed page footers. All nine PDF-page references in the seed had been five pages too high. The printed-page values were already correct and are retained.

| Day | Correct PDF page index | Printed page |
|---:|---:|---:|
| 1 | 67 | 65 |
| 2 | 69 | 67 |
| 3 | 70 | 68 |
| 4 | 71 | 69 |
| 5 | 72 | 70 |
| 6 | 74 | 72 |
| 7 | 75 | 73 |
| 8 | 77 | 75 |
| 9 | 78 | 76 |

The source learning-outcome column was compared with the seeded English rendering for all nine daily tables (19 normalized outcome entries). Day 6 required three wording corrections: paragraph completion is based on the specified prompts/questions, questions are constructed from the specified lesson text, and the specified content is represented through a drawing. The prior seed wording incorrectly added “prediction” and referred twice to a “dialogue” where the source outcome column says specified question/lesson content. The other seeded outcomes remain semantically aligned with the source column.

**Unit 5 status:** 9/9 daily tables checked; 9/9 PDF page references corrected; 19/19 seeded outcome entries reviewed; three Day 6 statements tightened. The total remains **440 normalized outcomes across 159 lesson-day records**. No database import or staging/production write has been performed.

Source: *Nepali Teacher Guide, Grade 4*, first edition 2080, Unit 5, printed pages 65-76, https://tejbinayak.edu.np/wp-content/uploads/2025/06/TG-Nepali-Grade-4.pdf.


### Unit 6 — भुटको परिणाम: source-page and outcome-column audit

The twelve daily learning-outcome tables for Unit 6 were checked against the first-edition 2080 guide. The PDF-page references are recorded as physical PDF page indexes (zero-based, matching the guide's rendered page sequence) and the printed page shown in the footer.

| Day | PDF page index | Printed page |
|---:|---:|---:|
| 1 | 80 | 78 |
| 2 | 82 | 80 |
| 3 | 84 | 82 |
| 4 | 85 | 83 |
| 5 | 87 | 85 |
| 6 | 88 | 86 |
| 7 | 89 | 87 |
| 8 | 92 | 90 |
| 9 | 93 | 91 |
| 10 | 95 | 93 |
| 11 | 98 | 96 |
| 12 | 99 | 97 |

The source-column comparison identified a day-allocation error around Days 4-5. Day 4's outcome column contains the two vocabulary outcomes: understand and use lesson words; identify, understand and use words associated with the social/community context. Three further outcomes previously placed under Day 4 actually belong to Day 5: identify paragraph/sentence structure, identify the story structure, and describe the character based on the text. These were moved to Day 5. Two statements previously assigned to Day 5 (oral and written answers to story questions) were removed because the PDF lists question-answering in the **content** column, not as separate learning outcomes. This applies the same source-column rule used in the earlier audits.

The remaining seeded outcomes for Days 1-3 and 6-12 were checked against their daily tables and retained. Day 3's table begins on PDF page index 84 / printed page 82; the former seed reference was one page earlier and has been corrected.

**Unit 6 status:** 12/12 daily tables checked; 12/12 page references verified; all seeded outcomes reviewed; two unsupported Day 5 entries removed and three outcomes reassigned from Day 4 to Day 5. Unit 6 now contributes 34 outcomes across 12 days. The overall seed contains **438 normalized outcomes across 159 lesson-day records**. No database import or staging/production write has been performed.

Source: *Nepali Teacher Guide, Grade 4*, first edition 2080, Unit 6, printed pages 78-97, https://tejbinayak.edu.np/wp-content/uploads/2025/06/TG-Nepali-Grade-4.pdf.


### Unit 6 correction — verified source-page references in seed

A post-audit seed inspection found that the intended Unit 6 page map recorded in the audit note had not been fully applied to the seed rows. This correction now applies the verified physical PDF page indexes to all twelve Unit 6 daily records, preserving their printed-page values. The corrected seed map is:

| Day | PDF page index | Printed page |
|---:|---:|---:|
| 1 | 80 | 78 |
| 2 | 82 | 80 |
| 3 | 84 | 82 |
| 4 | 85 | 83 |
| 5 | 87 | 85 |
| 6 | 88 | 86 |
| 7 | 89 | 87 |
| 8 | 92 | 90 |
| 9 | 93 | 91 |
| 10 | 95 | 93 |
| 11 | 98 | 96 |
| 12 | 99 | 97 |

This corrects the seed provenance values; it does not change the Unit 6 outcome wording or the two unsupported entries already removed. Unit 6 still contributes 34 outcomes over 12 days.

### Unit 7 — समाजसेवी महावीर पुन: source audit and provenance correction

All twelve Unit 7 daily learning-outcome tables were checked against the rendered first-edition PDF pages. The former page references were substantially misaligned from Day 5 onward, and the first four PDF indexes were also five pages too high. The correct table locations are:

| Day | PDF page index | Printed page |
|---:|---:|---:|
| 1 | 102 | 100 |
| 2 | 104 | 102 |
| 3 | 105 | 103 |
| 4 | 106 | 104 |
| 5 | 108 | 106 |
| 6 | 109 | 107 |
| 7 | 111 | 109 |
| 8 | 112 | 110 |
| 9 | 114 | 112 |
| 10 | 115 | 113 |
| 11 | 117 | 115 |
| 12 | 118 | 116 |

The outcome-column comparison covered all 34 seeded outcome entries. Three areas were refined:
- Day 1 now separates picture description, topic discussion/question response, expressive reading, vocabulary use and text comprehension. Pronunciation is not listed as a standalone outcome in the middle column; it was previously split out as an extra item while the topic-discussion outcome was omitted.
- Day 4 now separates vocabulary use, abbreviated-form use and biography-structure identification. The previous wording had merged two source outcomes and added a redundant beginning/middle/end statement.
- Day 11's listening/speaking outcome is generalized to the source's specified listening-and-speaking activity rather than assuming a particular audio passage and oral-question format.

Other seeded Unit 7 outcomes were retained after comparison with the corresponding daily tables. The semantic rendering remains an English normalization, not a certified literal translation.

**Unit 7 status:** 12/12 daily tables checked; 12/12 page references corrected; 34/34 seeded outcomes reviewed. The current Grade 4 Nepali teacher-guide array contains **437 normalized outcomes across 159 daily records**. No database import or staging/production write has been performed.

Source: *Nepali Teacher Guide, Grade 4*, first edition 2080, Unit 7, printed pages 100-116, https://tejbinayak.edu.np/wp-content/uploads/2025/06/TG-Nepali-Grade-4.pdf.


### Unit 8 — कुरिलो खेती: source-page and outcome-column audit

The eleven daily learning-outcome tables for Unit 8 were checked against the first-edition 2080 PDF. The original seed page references were displaced into the following unit. The lesson sequence **कुरिलो खेती** actually begins at printed page 119 and its eleven daily tables continue through printed page 134. The seed now uses these verified physical PDF page indexes and printed-page footers:

| Day | PDF page index | Printed page |
|---:|---:|---:|
| 1 | 121 | 119 |
| 2 | 123 | 121 |
| 3 | 124 | 122 |
| 4 | 125 | 123 |
| 5 | 128 | 126 |
| 6 | 129 | 127 |
| 7 | 131 | 129 |
| 8 | 132 | 130 |
| 9 | 133 | 131 |
| 10 | 134 | 132 |
| 11 | 136 | 134 |

The source learning-outcome columns were compared with all **35 seeded English outcome statements** across the eleven days. The retained progression is: visual description, topic discussion, expressive reading and lesson vocabulary (Days 1-2); reading comprehension and essay structure (Days 3-5); main ideas, question formation and summary writing (Days 6-7); paragraph writing and topic-focused conversation (Day 8); present-tense verb forms (Day 9); छ्य/क्ष spelling patterns, listening comprehension and the specified project task (Day 10); and information gathering on occupations/businesses followed by paragraph composition (Day 11).

The current seeded outcomes are semantically aligned with the relevant learning-outcome columns. Teaching instructions and assessment prompts have not been added as outcomes. This is a first-pass semantic comparison and normalized English rendering, not a certified word-for-word translation.

**Unit 8 status:** 11/11 daily tables checked; 11/11 page references corrected; 35/35 seeded outcomes reviewed. The total Grade 4 Nepali teacher-guide array remains **437 normalized outcomes across 159 daily records**. No database import or staging/production write has been performed.

Source: *Nepali Teacher Guide, Grade 4*, first edition 2080, Unit 8, printed pages 118-134, https://tejbinayak.edu.np/wp-content/uploads/2025/06/TG-Nepali-Grade-4.pdf.


### Unit 9 — घमण्डको फल: source-page and outcome-column audit

The ten daily learning-outcome tables for Unit 9 were checked against rendered pages of the first-edition 2080 guide. The prior seed locations were displaced into the following printed-page sequence. All ten references are now corrected to the physical PDF index and printed page shown in the source:

| Day | PDF page index | Printed page |
|---:|---:|---:|
| 1 | 138 | 136 |
| 2 | 140 | 138 |
| 3 | 142 | 140 |
| 4 | 143 | 141 |
| 5 | 146 | 144 |
| 6 | 147 | 145 |
| 7 | 149 | 147 |
| 8 | 151 | 149 |
| 9 | 152 | 150 |
| 10 | 154 | 152 |

The outcome-column review found a substantive over-extraction on Day 1. The source table lists only two outcomes: compose a story from the provided pictures and grasp its message; read the specified story paragraphs aloud with appropriate pace, rhythm and expression. The prior seed contained five entries, including pronunciation and vocabulary-use entries that are actually represented in the following day's table, and a comprehension statement not listed as a separate Day 1 outcome. These three unsupported/duplicated Day 1 rows have been removed, and the two retained outcomes have been brought closer to the source wording.

Days 2-10 were compared with the learning-outcome column and retained. This includes Day 6 story sequence, question construction, character comparison and response writing; Day 7 paragraph composition, fact/reason identification, picture description and inference; Day 8 future-tense verb forms; Day 9 chandrabindu/shirbindu, listening comprehension, oral presentation and project work; and Day 10 guided story composition.

**Unit 9 status:** 10/10 daily tables checked; 10/10 page references corrected; 34 original outcome entries reviewed; three Day 1 rows removed, leaving 31 Unit 9 outcomes. Overall seed totals are now **434 normalized outcomes across 159 lesson-day records**. No database import or staging/production write has been performed.

Source: *Nepali Teacher Guide, Grade 4*, first edition 2080, Unit 9, printed pages 136-152, https://tejbinayak.edu.np/wp-content/uploads/2025/06/TG-Nepali-Grade-4.pdf.


### Unit 10 — सानी नदी: source-page and outcome-column audit

The eleven daily learning-outcome tables for Unit 10 were checked against the first-edition 2080 guide. The old seed references pointed into a much later printed-page range. The actual poem lesson starts at printed page 155, and the day tables span printed pages 156-171. The corrected seed provenance is:

| Day | PDF page index | Printed page |
|---:|---:|---:|
| 1 | 158 | 156 |
| 2 | 159 | 157 |
| 3 | 160 | 158 |
| 4 | 162 | 160 |
| 5 | 163 | 161 |
| 6 | 166 | 164 |
| 7 | 167 | 165 |
| 8 | 169 | 167 |
| 9 | 170 | 168 |
| 10 | 172 | 170 |
| 11 | 173 | 171 |

All **30 seeded outcome statements** were compared with the corresponding daily learning-outcome tables and retained. The progression represented by the seed is consistent with the source: picture/context discussion, rhythmic poem reading and structure; vocabulary and comprehension; sound substitution and word formation; correct word forms, transcription and comprehension; poem completion, prose conversion and stanza meaning; interpretation and visual representation; dictation and polite request language; verb aspect; word order and fifth nasal consonants; listening-text performance and local folk-song project work; and collection, singing and writing of a local folk song.

Teaching/facilitation directions and assessment prompts were not added as learning outcomes. The English statements are normalized semantic renderings rather than certified literal translations.

**Unit 10 status:** 11/11 daily tables checked; 11/11 PDF page references corrected; 30/30 seeded outcomes reviewed. The overall Grade 4 Nepali teacher-guide array remains **434 normalized outcomes across 159 daily records**. No database import or staging/production write has been performed.

Source: *Nepali Teacher Guide, Grade 4*, first edition 2080, Unit 10, printed pages 155-171, https://tejbinayak.edu.np/wp-content/uploads/2025/06/TG-Nepali-Grade-4.pdf.


### Unit 11 — नारायणहिटी दरबार सङ्ग्रहालय: source-page and outcome-column audit

The ten daily learning-outcome tables for Unit 11 were checked against the first-edition 2080 guide. The previous seed references pointed to later parts of the book. The verified table-start references are:

| Day | PDF page index | Printed page |
|---:|---:|---:|
| 1 | 175 | 173 |
| 2 | 177 | 175 |
| 3 | 180 | 178 |
| 4 | 182 | 180 |
| 5 | 184 | 182 |
| 6 | 186 | 184 |
| 7 | 187 | 185 |
| 8 | 190 | 188 |
| 9 | 192 | 190 |
| 10 | 193 | 191 |

The review covered all 37 original seeded outcome statements. Day 2 was over-extracted: its learning-outcome column repeats the fluent-reading outcome under the timed-reading and expressive-reading content headings, then lists new-word meaning and sentence construction. The repeated reading statement is represented once in the normalized seed. Two extra statements—separate comprehension-question answering and cultural-topic description—were not separate learning outcomes in that Day 2 column and have been removed. The revised Day 2 now contains two distinct outcomes.

Days 1 and 3-10 were checked against the learning-outcome columns and retained. The sequence covers lesson and picture comprehension, expressive and silent essay reading, vocabulary, essay structure, technical/terminological words, imaginative description, comprehension and question formulation, calendar information, main-idea notes and summaries, news/report writing, interrogative conversation, case markers, short-i/short-u forms, listening comprehension and museum-information collection/presentation. Facilitation procedures and assessment questions are not promoted into outcomes.

**Unit 11 status:** 10/10 daily tables checked; 10/10 table-start page references corrected; 37 original seeded entries reviewed; two unsupported Day 2 statements removed and one duplicate reading outcome consolidated. Unit 11 now contributes **35 normalized outcomes across 10 days**. Overall Grade 4 Nepali teacher-guide seed totals are **432 outcomes across 159 lesson-day records**. These are seed-file records only; no database import or staging/production write has been performed.

Source: *Nepali Teacher Guide, Grade 4*, first edition 2080, Unit 11, printed pages 173-192, https://tejbinayak.edu.np/wp-content/uploads/2025/06/TG-Nepali-Grade-4.pdf.


### Unit 12 — निसाफ: source-page and outcome-column audit

All eleven daily learning-outcome tables for Unit 12 were checked against the rendered first-edition 2080 PDF pages. The seed page references and several day allocations were inaccurate. The verified physical PDF page indexes and printed page numbers are:

| Day | PDF page index | Printed page |
|---:|---:|---:|
| 1 | 196 | 194 |
| 2 | 198 | 196 |
| 3 | 200 | 198 |
| 4 | 202 | 200 |
| 5 | 203 | 201 |
| 6 | 205 | 203 |
| 7 | 207 | 205 |
| 8 | 208 | 206 |
| 9 | 211 | 209 |
| 10 | 213 | 211 |
| 11 | 214 | 212 |

The source-column review required substantive corrections to the middle and end of the unit:
- **Day 4** is story structure, identifying story events, and writing character profiles. The former vocabulary/traditional-measures/opinion statements did not match this day's outcome column.
- **Day 5** is dictation, identifying and noting main points, writing a summary, and writing a message conveying the story. The previous silent-reading and question-answer entries were not the listed learning outcomes for this day.
- **Day 9** is dictation plus identification and use of words containing long इकार and long उकार marks. These two outcomes had been assigned to Day 10.
- **Day 10** is listening comprehension based on Listening Text 12 and directed-story writing. These replace the misassigned dictation/vowel-mark outcomes.
- **Day 11** is directed-story writing and reviewing/revising the lesson-based content. Its previously incorrect page reference is now corrected to PDF index 214 / printed page 212.

Days 1-3 and 6-8 were reviewed and retained as semantically aligned with the corresponding learning-outcome columns. The original Unit 12 seed contained **32 outcomes across 11 daily records**. Replacing Day 4 and Day 5 content, moving the dictation/vowel-mark learning outcomes to Day 9, and assigning the listening/story-writing outcomes to Day 10 leaves the unit at **32 outcomes across 11 days**. The full Grade 4 Nepali teacher-guide seed remains **432 normalized outcomes across 159 daily records**.

**Unit 12 status:** 11/11 daily tables reviewed; 11/11 page references corrected; all day assignments checked; Days 4, 5, 9 and 10 corrected. These are seed-file records only; no database import or staging/production write has been performed.

Source: *Nepali Teacher Guide, Grade 4*, first edition 2080, Unit 12, printed pages 194-212, https://tejbinayak.edu.np/wp-content/uploads/2025/06/TG-Nepali-Grade-4.pdf.


### Unit 13 — घले गाउँ: source-page and outcome-column audit

The ten daily learning-outcome tables for Unit 13 were checked against the rendered first-edition 2080 PDF pages. The corrected table-start references are:

| Day | PDF page index | Printed page |
|---:|---:|---:|
| 1 | 217 | 215 |
| 2 | 219 | 217 |
| 3 | 221 | 219 |
| 4 | 223 | 221 |
| 5 | 225 | 223 |
| 6 | 226 | 224 |
| 7 | 229 | 227 |
| 8 | 231 | 229 |
| 9 | 232 | 230 |
| 10 | 234 | 232 |

A row-by-row comparison identified a shifted outcome set in Days 6-9:
- **Day 6** covers travelogue comprehension, understanding and presenting its summary, constructing questions from a specified paragraph and identifying answers, and context-appropriate description. Four outcomes now replace the former reading/point-note/presentation set.
- **Day 7** covers silent reading and noting main points, transcription of the specified paragraph, and picture interpretation/description. The prior summary-writing outcome was not a separate row in this day's learning-outcome column.
- **Day 8** covers presenting one's own journey sequentially and writing a journey description. The wording was corrected from “describing one's own place” to the actual travel-description task.
- **Day 9** contains only the two grammar outcomes: singular/plural agreement, and halant/ajanta forms. The two travel-description outcomes previously placed here have been moved to Day 8.

Days 1-5 and Day 10 were compared with their source outcome columns and retained. The seeded Unit 13 outcome count changes from 34 to **33** after the day reallocation and removal of the unsupported Day 7 summary outcome. The full seed now contains **431 normalized outcomes across 159 lesson-day records**. No database import or staging/production write has been performed.

**Unit 13 status:** 10/10 daily tables checked; 10/10 page references corrected; all Unit 13 outcome rows reviewed; Days 6-9 corrected.

Source: *Nepali Teacher Guide, Grade 4*, first edition 2080, Unit 13, printed pages 214-232, https://tejbinayak.edu.np/wp-content/uploads/2025/06/TG-Nepali-Grade-4.pdf.


### Unit 14 — जुनतारा छुन: source-page and outcome-column audit

The ten daily learning-outcome tables for Unit 14 were checked against the rendered first-edition 2080 PDF pages. The verified references are:

| Day | PDF page index | Printed page |
|---:|---:|---:|
| 1 | 237 | 235 |
| 2 | 238 | 236 |
| 3 | 240 | 238 |
| 4 | 241 | 239 |
| 5 | 242 | 240 |
| 6 | 244 | 242 |
| 7 | 245 | 243 |
| 8 | 247 | 245 |
| 9 | 248 | 246 |
| 10 | 249 | 247 |

The outcome-column review found three issues:
- **Day 3:** the source lists a poem-meaning/interpretation outcome and a poem-based question-answer outcome. The seed previously split the meaning outcome into two nearly duplicate rows (“explain the message” and “write the overall meaning”). These were consolidated into one outcome.
- **Day 7:** the source is about grammatical **person** agreement (पुरुष सङ्गति), not gender agreement. The English wording has been corrected.
- **Day 10:** the learning-outcome column lists poem composition. “Present a creative work to the class” was a teaching/presentation activity, not a separate learning outcome, and has been removed.

The other seeded outcomes for Days 1-2, 4-6 and 8-9 were compared with the source columns and retained. The unit now contributes **23 normalized outcomes across 10 days**, down from 25. Overall seed totals are **429 outcomes across 159 lesson-day records**. No database import or staging/production write has been performed.

**Unit 14 status:** 10/10 daily tables checked; 10/10 page references verified/corrected; all seeded outcomes compared with the learning-outcome column; Day 3, Day 7 and Day 10 corrected.

Source: *Nepali Teacher Guide, Grade 4*, first edition 2080, Unit 14, printed pages 234-247, https://tejbinayak.edu.np/wp-content/uploads/2025/06/TG-Nepali-Grade-4.pdf.


### Unit 15 — साथी: final source-page and outcome-column audit

The eleven daily learning-outcome records for Unit 15 were checked against the rendered first-edition 2080 guide. The table-start PDF page indexes (zero-based physical PDF pages) and printed footer pages are:

| Day | PDF page index | Printed page |
|---:|---:|---:|
| 1 | 251 | 249 |
| 2 | 253 | 251 |
| 3 | 255 | 253 |
| 4 | 257 | 255 |
| 5 | 258 | 256 |
| 6 | 260 | 258 |
| 7 | 262 | 260 |
| 8 | 263 | 261 |
| 9 | 265 | 263 |
| 10 | 268 | 266 |
| 11 | 269 | 267 |

The review found several extraction and allocation issues:
- **Day 1:** the source table continues across two physical pages. The expressive-reading outcome already includes pace/rhythm and attention to punctuation; punctuation recognition is not a separate fourth outcome. The seed now has three source-aligned outcomes: story-context discussion, expressive reading, and lesson vocabulary.
- **Day 2:** the source table has four outcomes: oral reading of paragraphs 11-23; pronunciation/meaning/sentence use of lesson words; listening-based comprehension questions; and event description. The prior seed had separate vocabulary sub-rows and a silent-reading/comprehension item not listed as an independent outcome in this day's column.
- **Days 3-8:** the outcome sets were checked against the source columns and retained. Day 4 covers story structure, events and character profiles; Day 5 covers inclusive/exclusive, kinship and ornament vocabulary; Day 6 covers dictation, point notes, summary and message writing; Day 7 covers story structure, oral/written comprehension and question formation; Day 8 covers picture-based story writing and contextual experience description.
- **Day 9:** the guide has two consecutive learning-outcome tables under this day's sequence. The first is honorific agreement. The next covers transcription, joined words (पदयोग) and separated words (पदवियोग). These three outcomes were moved out of the old Day 10 seed record and combined with the Day 9 agreement outcome.
- **Day 10:** the actual source table covers listening-text comprehension and directed-story writing. The former Day 10 seed rows about transcription and word joining/separation were misassigned and have been replaced.
- **Day 11:** the source calls for creative story writing and rewriting with changed characters. Oral presentation was part of the facilitation sequence, not a separate learning outcome, and has been removed.

**Unit 15 status:** 11/11 day records checked; 11/11 page references corrected/verified; all existing rows compared with the source outcome columns; duplicate or activity-only rows removed and the Day 9/10 assignment corrected. Unit 15 now contributes **36 normalized outcomes across 11 days**.

**First-pass source audit complete:** all **15/15 units (100%)** have a first-pass outcome-column and source-page audit. The Grade 4 Nepali Teacher Guide 2080 contributes **426 normalized English outcomes across 159 daily records**. This completion measure means every current seeded daily table has been checked once against the guide; it is not a claim of certified literal translation or exhaustive source extraction. The second cross-unit structural pass is also complete: all unit day sequences are consecutive, page references increase within units, no intra-day duplicate outcomes or empty indicators were found, and all 426 generated outcome codes are unique. The validator now runs in CI before backend unit/e2e tests. GitHub Actions workflow **#1379** completed successfully: backend build, seed integrity validation, unit tests, isolated database e2e tests, and frontend production build all passed. No database import or staging/production write has been performed.

Source: *Nepali Teacher Guide, Grade 4*, first edition 2080, Unit 15, printed pages 249-267, https://tejbinayak.edu.np/wp-content/uploads/2025/06/TG-Nepali-Grade-4.pdf.


### Final cross-unit structural correction

The full 159-record sequence was checked for day-number continuity and monotonically increasing PDF-page provenance within each unit. This review found that Unit 12 Day 11 had been stored after Unit 13 Day 10 rather than immediately after Unit 12 Day 10. The record itself and its source reference (PDF index 214 / printed page 212) were correct; it has now been moved into the Unit 12 sequence. No outcome wording or counts changed.

The active seed verification note has also been reconciled to one current statement: **426 normalized outcomes / 159 daily records**, with no superseded 437-outcome provisional count. All 15 units now appear as ordered, consecutive day sequences in the seed array. No database import or staging/production write was performed.


### Grade 4 Nepali teacher-guide seed integrity checks

The 15-unit Grade 4 Nepali teacher-guide extraction has a database-free validation command:

```bash
npm run validate:learning-activities
```

This command checks the fixed 2080 guide extraction before any database connection is opened. It verifies:
- all 15 expected unit codes are present, with their expected number of daily tables;
- day numbering is consecutive from Day 1 within each unit;
- physical PDF page indexes and printed page numbers are valid and strictly increasing within each unit (the conversion is not assumed to use one fixed offset);
- every daily record contains outcomes with non-empty skill-area and indicator values;
- the same normalized outcome is not repeated within a single day; and
- the extracted total remains 159 daily records and 426 outcomes.

The same preflight validator runs automatically in the backend GitHub Actions workflow immediately after the backend build. It does not connect to MongoDB or write any data. The existing `--dry-run` and `--apply` modes continue to call the validator before previewing or writing.


### Combined learning-outcome seed snapshot — 29 December 2026

The current source-seed composition is **2,337 learning-outcome records** across the inspected guides:
- **1,911** from the Student Assessment Guide sources (Grades 1-3 and Grades 4-5), as detailed in the source-specific subtotal above.
- **426** from the separate CDC Nepali Teacher Guide, Grade 4, 2080 (15 units / 159 daily lesson records).

These are records assembled by the seed code. They do not establish how many documents or records currently exist in MongoDB, because no database import was performed in this audit. The 426 Grade 4 Nepali English renderings remain normalized semantic translations, not certified verbatim English.


## Grade 10 normalized curriculum hierarchy

The Grade 10 reference outline is now written to the normalized national CDC collections as well as the older curriculum_* collections used by the legacy Curriculum Library page. The normalized records use the same provenance fields and hierarchy contract as other grades:

- cdc_curriculum_sources: eight subject-specific official CDC listing/reference records.
- cdc_curriculum_subjects: 8 Grade 10 secondary subject identities.
- cdc_curriculum_units: 101 units.
- cdc_curriculum_lessons: 165 lesson groupings.
- cdc_curriculum_topics: 537 curated learning/question-bank mapping topics.

Run the database-free validator from backend/:

    npm run validate:grade10-curriculum

Then preview against the configured database and, after reviewing the counts, apply:

    npm run seed:grade10-curriculum -- --dry-run
    npm run seed:grade10-curriculum -- --apply

The validator checks the expected inventory, unique natural codes, and every lesson-to-unit and topic-to-lesson/unit reference without opening MongoDB. The seed writes the normalized collections idempotently and retains the legacy collections for compatibility; it does not delete unrelated records.

**Verification limitation:** the registered links point to official CDC listings or source references, but the present unit/lesson/topic arrays remain curated mappings. Their verificationStatus is retained on each hierarchy record, and the source registry uses the conservative official_listing_only status. This import must not be represented as a complete verbatim extraction of every Grade 10 textbook.
