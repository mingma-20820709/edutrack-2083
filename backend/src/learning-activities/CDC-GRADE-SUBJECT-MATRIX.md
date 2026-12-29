# CDC Grade-by-Grade Subject Coverage Matrix (Working Register)

Status date: 2026-12-29  
Branch: `feat/period-wise-gk-growth-quizzes`

This matrix distinguishes (A) subject areas already represented in EduTrack seed code from (B) a complete official CDC subject inventory. A represented subject is not automatically a complete grade curriculum. Do not seed a grade as complete from this matrix.

## Grade-level matrix

| Grade | Subject areas represented in existing seed/code | Official grade-specific subject inventory | Unit/lesson/topic hierarchy | Decision |
|---|---|---|---|---|
| ECED | None extracted into normalized curriculum hierarchy | Pending extraction from revised ECED curriculum 2077/revised 2082 | Not extracted | Hold |
| 1 | English, Nepali, Mathematics learning-outcome records from Student Assessment Guide 2076 | Not fully reconciled with revised Basic Level Curriculum 2076/revised 2082 | Not extracted | Partial outcome tranche only |
| 2 | English, Nepali, Mathematics learning-outcome records from Student Assessment Guide 2076 | Not fully reconciled with revised Basic Level Curriculum 2076/revised 2082 | Not extracted | Partial outcome tranche only |
| 3 | English, Nepali, Mathematics learning-outcome records from Student Assessment Guide 2076 | Not fully reconciled with revised Basic Level Curriculum 2076/revised 2082 | Not extracted | Partial outcome tranche only |
| 4 | Nepali, English, Mathematics, Science and Technology, Social Studies and Human Value Education, Health/Physical Education/Creative Arts, Local/Mother Tongue subject identity; Grade 4 Nepali teacher-guide outcomes | Subject identities partially captured from 2083 assessment guide; must reconcile with Basic Education Curriculum 2078 and new 2082 subject-specific publications | No complete normalized Grade 4 hierarchy | Partial |
| 5 | Nepali, English, Mathematics, Science and Technology, Social Studies and Human Value Education, Health/Physical Education/Creative Arts, Local/Mother Tongue subject identity | Subject identities partially captured from 2083 assessment guide; must reconcile with Basic Education Curriculum 2078 and new 2082 subject-specific publications | No complete normalized Grade 5 hierarchy | Partial |
| 6 | General Grades 4–8 activity examples are not a full curriculum subject inventory | Pending extraction from Basic Education Curriculum 2079 and subject-specific revisions | Not extracted | Hold |
| 7 | General Grades 4–8 activity examples are not a full curriculum subject inventory | Pending extraction from Basic Education Curriculum 2079 and subject-specific revisions | Not extracted | Hold |
| 8 | General Grades 4–8 activity examples are not a full curriculum subject inventory | Pending extraction from Basic Education Curriculum 2079 and subject-specific revisions | Not extracted | Hold |
| 9 | Selected Plant Science technical/vocational practical activities; Grade 10 legacy dataset is not evidence for Grade 9 | Pending full general compulsory + optional + technical/vocational inventory from applicable Secondary Curriculum and separate subject documents | No complete Grade 9 general hierarchy | Partial specialised records |
| 10 | Nepali, English, Mathematics, Science & Technology, Social Studies, Computer Science, Optional Mathematics, HPE in existing legacy/normalized seed | Eight-code Grade 10 seed inventory exists, but exact compulsory/optional status and all applicable 2081/2082 subject updates must be reconciled against current CDC documents | 101 units, 165 lesson records, 537 curated topic mappings; topic wording not fully verified verbatim | Partial curated hierarchy |

## Existing seed subject-code details

### Grades 1–3 outcome records

The 1,269 Student Assessment Guide outcome records are distributed as:

| Grade | English | Nepali | Mathematics | Total |
|---|---:|---:|---:|---:|
| 1 | 257 | 142 | 20 | 419 |
| 2 | 255 | 126 | 28 | 409 |
| 3 | 210 | 198 | 33 | 441 |
| **Total** | **722** | **466** | **81** | **1,269** |

These are first-pass outcome records. The counts describe the source-code dataset and are not a claim that only these three subjects exist in the official curriculum. In particular, the integrated subject/learning area (often referred to as Hamro Serophero in this curriculum context) has not been verified as a complete outcome tranche from the current source set.

### Grades 4–5 subject identities

The current seed has 14 grade-filterable subject identity rows: six per grade from the Student Assessment Guide 2083 plus one English row per grade from the Basic Level Curriculum 2078. The six per-grade identities are Nepali, Mathematics, Science and Technology, Social Studies and Human Value Education, Health/Physical Education/Creative Arts, and Mother Tongue/Local Subject. English is the seventh subject identity.

These 14 rows do not include units, lessons or topics. The combined Grades 4–5 English course's 5 credit hours and 160 annual working hours are source-published combined-course values, not independently allocated hours for each grade.

### Grade 10 current seed inventory

| Subject code | Subject | Seed units | Seed lessons | Curated topics |
|---|---|---:|---:|---:|
| NEP | Nepali | 17 | 17 | 68 |
| ENG | English | 18 | 18 | 54 |
| MATH | Mathematics | 15 | 15 | 49 |
| SCI | Science and Technology | 19 | 19 | 57 |
| SOC | Social Studies | 10 | 74 | 222 |
| COMP | Computer Science | 5 | 5 | 32 |
| OMATH | Optional Mathematics | 8 | 8 | 28 |
| HPE | Health and Physical Education | 9 | 9 | 27 |
| **Total** | **8 subjects** | **101** | **165** | **537** |

The Grade 10 seed's unit/lesson/topic labels include curated mappings and source verification notes. They must be reconciled against exact subject curriculum editions and not assumed to be complete official headings. The Grade 9 and Grade 10 subject inventories must be maintained separately even when a CDC document publishes a combined Grades 9–10 course.

## Subject-inventory extraction checklist

For each grade and each candidate subject, add a row to the detailed register with:

- CDC source title and source code.
- Exact Nepali subject title and English title (if supplied).
- Grade applicability (single grade or combined grade band).
- Status: compulsory, optional, local/mother tongue, technical/vocational, alternative stream, or not yet classified.
- Subject code printed in the CDC source, separate from EduTrack internal code.
- Credit hours, annual working hours, theoretical/practical hours only when the source explicitly specifies them.
- Curriculum edition, publication/revision year and operational status (final, test copy, draft, superseded).
- PDF URL, physical PDF page, printed page and section.
- Extraction status and editorial review status.

## Rules for next extraction pass

1. Extract the official subject inventory before transcribing units and topics.
2. Do not treat the assessment guide's subject list as a substitute for the curriculum's subject list.
3. Keep combined-grade courses distinct from grade-specific learning outcomes.
4. Keep local/mother-tongue offerings configurable; do not make one local language a universal national subject.
5. Record optional and technical/vocational alternatives without mixing them into compulsory subject totals.
6. Do not create a row from a search-result snippet alone; use it only as a source lead until the actual document is inspected.
7. Never mark a grade complete until the subject inventory and hierarchy are source-verified and exceptions are documented.
