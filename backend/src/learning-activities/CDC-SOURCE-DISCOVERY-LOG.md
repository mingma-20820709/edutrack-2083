# CDC Source Discovery Log — ECED to Grade 10

Audit date: 2026-12-29  
Repository branch: `feat/period-wise-gk-growth-quizzes`  
Purpose: record authoritative source discoveries and extraction readiness. This is a source register, not an assertion that the documents have been downloaded or extracted.

## Confirmed official CDC sources and listings

| Scope | Official source / edition | CDC URL | Evidence status | Next action |
|---|---|---|---|---|
| ECED | Curriculum of Early Childhood Development and Education 2077, revised 2082 | https://moecdc.gov.np/content/671/curriculum-of-early-childhood-development-and-education-/ | Official CDC listing confirmed; attachment not yet retrieved/inspected in this pass | Obtain PDF, inspect all sections and record development/learning areas, age bands, outcomes and assessment guidance |
| Grades 1–3 | Basic Level Curriculum 2076, revised 2082 | https://moecdc.gov.np/category/course--g-/?page=3 | Official CDC category listing confirms revised edition; PDF not yet retrieved/inspected | Obtain revised PDF and compare with 2076 guide-derived outcomes; version all changes |
| Grades 1–3 | Basic Level Curriculum, older page record | https://moecdc.gov.np/content/7/basic-level--class-15--course-of/ | Official CDC publication page confirmed; do not assume this is the revised 2082 attachment | Resolve attachment edition and compare against revised listing |
| Grades 4–5 | Basic Education Curriculum 2078, compulsory subjects | https://moecdc.gov.np/storage/gallery/1674024521.pdf | Official PDF previously inspected; curriculum hierarchy extraction still incomplete | Extract all subjects, units, grade-specific competencies, outcomes and sequence |
| Grades 4–5 | Social Studies Curriculum 2082 | https://moecdc.gov.np/category/course--g-/?page=3 | Official CDC listing confirmed; file not retrieved | Obtain the 2082 curriculum and determine supersession/applicability relative to 2078 |
| Grades 6–8 | Basic Education Curriculum 2079, compulsory subjects | https://www.moecdc.gov.np/content/472/basic-teaching-courses--2079--class-6-8--mandatory/ | Official CDC publication page confirmed; document-level extraction not yet complete | Retrieve document, create per-grade subject matrix and extract hierarchy |
| Grades 6–8 | Social Studies Curriculum 2082 | https://moecdc.gov.np/category/course--g-/?page=3 | Official CDC listing confirmed; CDC highlights also label the related 2082 document as a curriculum test copy | Obtain file and confirm whether a final approved edition supersedes the test copy |
| Grades 9–10 | Secondary Education Curriculum 2078, compulsory subjects | https://moecdc.gov.np/category/course--g-/?page=5 | Official CDC listing confirmed; full subject-by-subject extraction incomplete | Retrieve current compulsory curriculum and build grade-specific subject matrix |
| Grades 9–10 | Social Studies Curriculum 2082 | https://moecdc.gov.np/category/course--g-/?page=3 | Official CDC listing confirmed; CDC highlights label the related 2082 document as a curriculum test copy | Obtain file and confirm final approval/effective status before import |
| Grades 9–10 | Health and Physical Education Curriculum 2082 | https://www.moecdc.gov.np/content/488/health-and-physical-education-syllabus--2082-secondary/ | Official CDC publication page confirmed; attachment not retrieved | Obtain PDF; compare with Grade 10 HPE legacy mapping |
| Grades 9–10 | Geography Curriculum 2081 | https://www.moecdc.gov.np/content/489/geography-syllabus--2081-secondary-level--class-9-10-/ | Official CDC publication page confirmed; attachment not retrieved | Determine optional/subject scope and extract separately from Social Studies |
| Grades 9–10 | Secondary Education Curriculum 2078 English | https://moecdc.gov.np/storage/gallery/1672123173.pdf | Official CDC PDF search result inspected; combined Grades 9–10 English, code Eng.002 (Grade 9) and Eng.003 (Grade 10), 5 credit hours, 160 annual working hours | Extract both grade-specific learning outcomes and scope/sequence |
| Grades 6–8 | Basic Education Curriculum 2078 English (Grades 6–8) | https://moecdc.gov.np/storage/gallery/1672124831.pdf | Official CDC PDF search result inspected; English section includes grade-separated outcomes | Extract all grade columns and link to grade 6, 7 and 8 separately |
| Grades 4–5 | Basic Level Curriculum 2078 English (Grades 4–5) | https://moecdc.gov.np/storage/gallery/1674024521.pdf | Official CDC PDF search result inspected; combined English course is 5 credit hours and 160 annual working hours | Extract shared curriculum and grade-specific outcomes without duplicating combined course hours as per-grade allocations |

## Additional official catalogue evidence

The CDC library curriculum catalogue lists separate curriculum groups for:

- ECED
- Grades 1–3
- Grades 4–5
- Grades 6–8
- Grades 9–10
- General, audio, Sanskrit, technical subjects, local curriculum, mother tongue and other traditional education streams.

Catalogue: https://lib.moecdc.gov.np/catalog/opac_css/index.php?id_rubrique=177&lvl=cmspage&pageid=6

The CDC general curriculum listing also shows new/revised publications, including the ECED revised 2082 curriculum, Grades 1–3 revised 2082 curriculum and Social Studies 2082 curricula for Grades 4–5, 6–8 and 9–10. The 6–8 and 9–10 Social Studies entries also appear in CDC highlights as curriculum test copies; do not treat those test copies as approved operative curriculum without a final-version check.

## Important edition and scope rules

1. A category/listing page is evidence that CDC lists a publication; it is not evidence that the PDF was downloaded, read or extracted.
2. Search-result PDF snippets can establish only the visible metadata/text. Full page-by-page extraction requires the actual document.
3. Keep curriculum version, publication year, grade applicability and operational status separate.
4. Never silently replace 2078/2079 data with 2082 data. Retain versioned records and explicit effective dates/status.
5. Social Studies 2082 results include documents labelled as curriculum test copies in CDC highlights. Verify final approval before treating them as operative.
6. Geography 2081 and HPE 2082 for Grades 9–10 must be represented as distinct subject curricula if they are adopted; do not automatically merge them into general Social Studies or legacy HPE mappings.
7. ECED is not a conventional Grade 0 subject list. Model its age bands/developmental areas and learning indicators according to the actual ECED document, not school-grade assumptions.
8. Alternative streams (technical/vocational, local, mother tongue, Sanskrit, audio and traditional education) should be represented as scoped alternatives, not falsely treated as universal compulsory subjects.

## Extraction queue — next batches

### Batch A: documents already available in the repository / prior conversation
- Grades 1–3 Student Assessment Guide 2076: verify the existing 1,269 outcomes against all scanned forms and compare with revised curriculum 2082 when retrieved.
- Grades 4–5 Student Assessment Guide 2083: verify the existing 642 outcomes against the guide and map to the curriculum tree.
- Grade 4 Nepali Teacher Guide 2080: preserve the 426 first-pass English translations; add original Nepali text and translation-review status before production use.
- Grades 4–5 Basic Education Curriculum 2078: extract the complete subject curriculum tree.

### Batch B: basic-level gaps
- ECED revised 2082.
- Grades 1–3 revised 2082.
- Grades 6–8 compulsory curriculum 2079.
- Social Studies 2082 across Grades 4–5, 6–8 and 9–10, after status verification.

### Batch C: secondary subject updates
- Grades 9–10 compulsory curriculum 2078.
- Geography 2081.
- Health and Physical Education 2082.
- Optional and technical/vocational curricula, with grade-specific scope.

## Current verified extraction boundary

No new curriculum hierarchy rows have been added by this source-discovery pass. This log records newly confirmed source locations and extraction priorities only. Do not count these publications as extracted or seed-ready until their actual files and relevant pages have been inspected.


## Latest access and edition check (29 December 2026)

- The CDC general syllabus page links to the official Grades 1-3 curriculum page, dated 21 Sawan 2082: https://www.moecdc.gov.np/content/7/basic-level--class-15--course-of/.
- The CDC curriculum category listing identifies the Grades 1-3 Basic Level Curriculum 2076 as revised 2082 and shows a listing date of 8 Sawan 2083. The same listing identifies the revised ECED 2077 curriculum (2082 revision).
- The current CDC syllabus page displays an official notice stating that download and upload operations are blocked. This is consistent with the failed attachment retrieval attempts in this pass. It is an access blocker, not evidence that the documents do not exist.
- Accordingly, ECED revised 2082 and Grades 1-3 revised 2082 remain `official_listing_only`. Do not create outcome rows from the listing title or from search snippets. Resume full-document extraction when the CDC download service is restored or an authenticated/official mirror is available.
- The older Grade 1-3 Student Assessment Guide 2076 outcomes remain versioned as 2076-derived records. They must not be silently relabelled as revised-2082 outcomes.
