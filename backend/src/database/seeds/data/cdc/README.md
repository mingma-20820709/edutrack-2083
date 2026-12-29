# CDC master curriculum data

This directory contains versioned, source-attributed CDC master data. It is intentionally separate from school-owned operational collections such as `subjects`, `schoolclasses`, `academic_books`, and `topics`.

## Scope

The active implementation priority is ECED through Grade 10: ECED, Grades 1–8 (basic education), and Grades 9–10 (secondary education). Coverage includes applicable general and approved alternative/programme curricula listed by CDC, including technical/vocational, local curriculum, mother-tongue, Sanskrit and traditional education pathways. Each curriculum edition is stored independently. Grade 11–12 source records and already-imported datasets are retained for provenance and compatibility, but new Grade 11–12 extraction is out of the current implementation scope until ECED–10 coverage is substantially complete.

## ECED–Grade 10 implementation queue

The active delivery scope is ECED through Grade 10. The queue is ordered by education level, not by whichever PDF is easiest to find:

1. **ECED:** inspect the 2077 curriculum and the CDC-listed 2082 revision first. The CDC library catalogue identifies the original 2077 publication as a 35-page Nepali document; the 2082 revision is a separate publication lead and must not be assumed identical to the original.
2. **Grades 1–3:** inspect the integrated curriculum 2076 and the separately published 2082 revision. The full 259-page revised 2082 PDF is now source-verified and registered as `CDC-BASIC-CURRICULUM-G1-3-2076-REVISED-2082`; its complete grade-wise subject content, workload and assessment still require structured extraction. The CDC library catalogue identifies the 2076 integrated curriculum as a 152-page Nepali document. Preserve its integrated/theme-based structure rather than forcing a conventional subject/chapter hierarchy.
3. **Grades 4–5:** inspect the compulsory Basic Education Curriculum 2078. The CDC library catalogue lists two distinct records: an 183-page Basic Education Curriculum 2078 (`r=9936`) and a 273-page compulsory-subject curriculum, First Edition 2079 (`r=10491`), approved by a Government decision dated 2078/07/11. They must not be treated as equivalent or assumed to supersede one another until both are inspected. CDC separately lists the compulsory curriculum publication on 5 Bhadra 2082. Subject-specific specification grids and the 2083 assessment guidance are supplementary sources, not replacements for the curriculum.
4. **Grades 6–8:** inspect the 2077 basic curriculum (425 pages) as the earlier baseline, then inspect the separately listed 2079 compulsory-subject curriculum published by CDC on 23 Ashoj 2082 and any 2082 subject-specific revisions. Do not assume the 2077 and 2079 documents are interchangeable or that a later publication automatically supersedes every subject.
5. **Grades 9–10:** complete the general compulsory and optional curriculum coverage, then the CDC-listed technical/vocational, mother-tongue and other approved pathways. Existing Grade 9–10 datasets are partial subject/programme slices, not complete grade coverage.

For every level, import only after inspecting the complete applicable official document. Record approval/effective status, edition, language, subject or integrated theme structure, workload, learning outcomes, content sequence and assessment separately. A catalogue entry, publication-page title, teacher guide or specification grid alone is not proof that the full curriculum content has been imported. Grade 11–12 extraction is paused while this queue is active.

### ECED 2077 original dataset

The first structured ECED import is `eced-2077-original.dataset.json` (dataset code `CDC-ECED-2077-ORIGINAL`). It includes the six foundational and five subject-skill learning areas, six curriculum competencies, area-level outcome summaries, workload distinctions, implementation, continuous assessment and the illustrative daily schedule. It preserves the official collective workload allocations: 384 hours for all foundational skill areas and 192 hours for all subject-skill areas (576 prescribed learning hours total). The curriculum separately specifies 192 operating days × 4.5 hours = 864 centre hours, inclusive of play, rest and snack; up to 256 additional annual hours may be used for local content/activities. No per-area hour allocations are invented. The dataset's outcome summaries are intentionally marked as area-level summaries; exhaustive detailed outcome bullet extraction and the 2082 revised edition remain separate work.

### First verified Grades 1–3 source (original 2076 edition)

The original CDC-published [Basic Level (Grades 1–3) Curriculum, 2076](https://giwmscdnone.gov.np/media/pdf_upload/Basic%20Level%20%28Grade%201-%203%29%20Curriculum_vtgf727.pdf) is registered separately. Preserve its integrated, theme-based, multidisciplinary/interdisciplinary design; do not flatten it into a conventional subject-and-chapter structure. The revised 2082 edition is also now separately registered as `CDC-BASIC-CURRICULUM-G1-3-2076-REVISED-2082`; its full 259-page PDF is hosted on the Government of Nepal CEHRD Learning Portal and identifies CDC as publisher. Its preface states that it updates the 2076 curriculum after five years of implementation and retains the integrated structure, including Our Surroundings, Mathematics, Nepali and English learning areas, with cross-curricular integration of social studies, science/environment, health/physical education and creative arts. Exact grade-wise competencies, subject content, workload, facilitation and assessment still need structured extraction. Do not combine the original and revised editions. A non-applicable-by-default draft file, `grades1-3-revised-2082.dataset.json`, now contains 406 records: the revised curriculum/version and Grades 1–3 structure; four integrated learning areas plus the locally selected mother-tongue/local-subject option; 15 grade-to-learning-area links; the official workload structure; seven grade-band competencies translated into English for review; 17 Grade 1, 19 Grade 2 and 23 Grade 3 Nepali learning outcomes transcribed from the grade-wise outcome table (the Grade 2–3 rows remain needs_review pending Nepali-language proofread); and Nepali theme/section maps for Grades 1–3, each with eleven official themes—म र मेरो परिवार, मेरो दैनिक जीवन, हाम्रो समुदाय, मेरो विद्यालय, हाम्रो वातावरण, मेरो सिर्जना, रुचि र बानी, हाम्रो संस्कृति, सञ्चार प्रविधि र बजार, हाम्रा क्रियाकलाप and हाम्रो वरपरको संसार—and eight content-area sections under each theme. The Grade 1 map is sourced from printed pp. 92–98 (PDF pp. 17–23); the Grade 2 map is sourced from printed pp. 19–24 (PDF pp. 23–28), and the Grade 3 map from printed pp. 25–30 (PDF pp. 29–34). These maps capture official theme and section headings only; individual bullet-level content points are not yet fully transcribed. The curriculum's workload table (printed p. 7; PDF p. 10) specifies Nepali 5 weekly periods/160 annual hours, English 4/128, Mathematics 4/128, Our Surroundings 8/256, and mother tongue/local subject (or both) 5/160: 26 weekly periods and 832 annual hours in total. One credit hour is defined as 32 hours. Workload rows are normalized across Grades 1–3 because the document gives a shared grade-band structure, not separate allocations for each grade. The seven English competency titles are editorial translations marked `needs_review`; the national framework is also marked `needs_review` because only its CDC catalogue record is attached. The Grade 1 Nepali outcomes are sourced from printed p. 99 (PDF p. 16): 16 transcribed rows are verified and one is held at `needs_review` pending wording recheck. Grade 2 and Grade 3 Nepali outcome tables on the same printed page have also been transcribed (19 and 23 rows respectively); all 42 rows remain `needs_review` until a Nepali-language proofread against the source image is complete. Bullet-level content points for Grades 1–3, all English/Mathematics/Our Surroundings outcomes and content maps, local subject specifications, and complete facilitation/assessment extraction remain outstanding. Dataset status remains `draft`; do not apply it to MongoDB.

### First verified ECED source (original 2077 edition)

The original CDC-published ECED curriculum PDF is now registered separately from the 2082 revision: [प्रारम्भिक बालविकास र शिक्षा पाठ्यक्रम, २०७७](https://giwmscdntwo.gov.np/media/pdf_upload/%E0%A4%AA%E0%A5%8D%E0%A4%B0%E0%A4%BE%E0%A4%B0%E0%A4%AE%E0%A5%8D%E0%A4%AD%E0%A4%BF%E0%A4%95%20%E0%A4%AC%E0%A4%BE%E0%A4%B2%E0%A4%B5%E0%A4%BF%E0%A4%95%E0%A4%BE%E0%A4%B8%20%E0%A4%B0%20%E0%A4%B6%E0%A4%BF%E0%A4%95%E0%A5%8D%E0%A4%B7%E0%A4%BE%E0%A4%95%E0%A5%8B%20%E0%A4%AA%E0%A4%BE%E0%A4%A0%E0%A5%8D%E0%A4%AF%E0%A4%95%E0%A5%8D%E0%A4%B0%E0%A4%AE%2C%20%E0%A5%A8%E0%A5%A6%E0%A5%AD%E0%A7%AD_7g5pzro%20%281%29_flnyl7l.pdf). Its contents identify competencies (printed pp. 3–4), learning outcomes, skill-learning areas and annual hours (p. 25), integrated/subject-skill outcome distribution (p. 29), implementation guidance (pp. 29–35), assessment (p. 36), and a daily schedule (p. 37). The original edition allocates 384 hours to foundational skill-learning areas and 192 hours to subject-skill areas (576 prescribed hours), with up to 256 additional hours for local content and activities (832 annual working hours total). The separately registered 2082 revised publication (`CDC-ECED-CURRICULUM-2077-REVISED-2082`) is a distinct edition and is not represented by this original-edition metadata or dataset. Its official publication page is catalog-verified; the revised full PDF has not yet been retrieved and inspected, so no revised dataset can be imported yet.

## Source of truth

Start from the official CDC library catalogue and the CDC's published curriculum listings. Do not infer missing textbook contents from third-party summaries.

- CDC curriculum catalogue: https://lib.moecdc.gov.np/catalog/opac_css/index.php?id_rubrique=177&lvl=cmspage&pageid=6
- CDC curriculum publications: https://moecdc.gov.np/category/course--g-/
- CDC textbook catalogue: https://lib.moecdc.gov.np/catalog/opac_css/index.php?id_rubrique=180&lvl=cmspage&pageid=6
- CDC National Curriculum Framework record: https://lib.moecdc.gov.np/catalog/opac_css/index.php?lvl=notice_display&id=12287

Every imported record must carry `sourceCodes` and a `verificationStatus`. Use `verified` only after checking the exact applicable official curriculum/textbook edition. Topic/subtopic labels created by an editor must be marked `needs_review` or `draft`, not silently represented as official CDC wording.

## Collections

Content nodes may link to a single `curriculumSubjectCode` or to multiple grade-specific curriculum-subject links through `curriculumSubjectCodes` when the source defines a shared grade-band competency. Each array entry is validated against `cdc_curriculum_subjects`; this avoids falsely assigning a shared competency to only one grade.\n\nThe JSON dataset must provide arrays for:

- `cdc_curriculum_frameworks`
- `cdc_curriculum_versions`
- `cdc_education_levels`
- `cdc_grades`
- `cdc_programmes`
- `cdc_subjects`
- `cdc_curriculum_subjects`
- `cdc_workload_rules`
- `cdc_subject_workloads`
- `cdc_textbooks`
- `cdc_textbook_editions`
- `cdc_content_nodes`
- `cdc_learning_outcomes`

Source-document metadata is imported into `cdc_sources`.


## Normalized shared CDC catalogue

The dataset importer keeps the original dataset/version-scoped records as immutable historical snapshots and also upserts reusable catalogue entities into `cdc_catalogue_records`. The normalized catalogue currently covers curriculum frameworks, curriculum versions, education levels, grades, programmes and subjects. Each canonical record is keyed by entity type and stable code; dataset/version provenance and source-attributed title variants are retained in arrays. Re-importing the same dataset is idempotent and does not replace the first canonical title with a later dataset's wording.

The read-only API endpoint `GET /api/cdc-curriculum/catalogue` supports `entityType`, `search`, `page` and `limit`. The dataset record/tree endpoints also filter by `curriculumScope`, `jurisdictionLevel`, `jurisdictionCode`, `curriculumTrack`, `approvalStatus` and `languageCode`, in addition to grade, subject, dataset and content-node filters. The CDC browser exposes scope, track, approval, jurisdiction and language filters alongside grade/subject/search controls, and displays each record's track/scope, jurisdiction/language, curriculum approval state and data-verification state as separate columns. Existing dataset-scoped records and routes remain available. This is an additive normalization layer: it does not migrate, delete or rewrite any existing CDC snapshot or school-owned collection.

## Content-node contract

Use stable codes and a flexible `nodeType` (for example `THEME`, `UNIT`, `CHAPTER`, `LESSON`, `READING`, `SECTION`, `TOPIC`, `SUBTOPIC`, `CONCEPT`, `SKILL`, `ACTIVITY`, `PRACTICAL`, `PROJECT`, `EXERCISE`, `ASSESSMENT`, `LEARNING_OUTCOME`). A node may have a `parentCode` or be a root node. Do not require every subject to use the same levels.

 Curriculum records also carry optional `curriculumScope`, `jurisdictionLevel`, `jurisdictionCode`, `jurisdictionName`, `curriculumTrack`, `approvalStatus`, `isNationallyApplicable`, `languageCode`, `script`, `mediumOfInstruction` and `publicationDate` metadata. Use these to distinguish national CDC curricula from municipality-owned local curricula and to preserve technical/vocational, mother-tongue, Sanskrit, Gurukul, Madarsa, Gonpa, Mundhum, special-education and ECED tracks. Draft/test status must not be promoted to approved or nationally applicable without an official decision/source. Workload records must distinguish credit hours, annual working hours, teaching hours, theory hours, practical hours, project/fieldwork hours, weekly periods and period duration. Keep source-prescribed values distinct from calculated values; never invent a credit allocation when the source does not prescribe one. Workload rules are versioned and may vary by grade, subject and programme.

## Safe import

From `backend/`:

```bash
npm run seed:cdc:master -- --dry-run
npm run seed:cdc:master -- --apply
```

The default dataset is `src/database/seeds/data/cdc/master.dataset.json`. An alternate file can be supplied with `--dataset <path>`.

- Dry-run is non-writing.
- Apply requires a dataset marked `verified` and every imported row marked `verified`.
- Records are upserted by dataset/version/code.
- The importer never deletes, truncates or drops data.
- The importer writes only to `cdc_*` collections and does not alter school-owned records.
- New CDC editions should use a new `datasetVersion`; do not overwrite historical versions.

The checked-in JSON is an empty draft template. It is not a populated CDC seed. Populate it only after extracting and verifying the official source documents. The importer deliberately refuses to apply this template.

## Initial official-source register

See `source-register.json` for the first source inventory. It records the CDC's curriculum group catalogue, textbook catalogue, Grade 1–3 integrated curriculum listing, historical Grade 10 Nepali textbook record, current Grade 10 Nepali, English, Social Studies (2082), Science and Technology (2082), Mathematics (2081), Optional Computer Science (2082), Optional Economics (2082), and Optional Office Operations and Accounting (2082) publication pages, Grade 9 Optional Computer Science English textbook (2081), the Grades 9-10 Health and Physical Education curriculum (2082), Grade 10 Science teacher guide (2081), Grade 10 Science assessment specification grid (2082), Grade 12 textbook catalogue, and the current CDC curriculum-publications index. The newer Grade 10 textbook publication pages (Nepali, English, Social Studies, Science and Technology, Optional Computer Science, Optional Economics and Optional Office Operations and Accounting) and the 2081 Mathematics page are catalog-verified only; their linked files and contents must be inspected before creating verified content datasets. The Grade 9 Optional Computer Science page is likewise registered as a source lead; its complete book must be inspected before content import.

The CDC catalogue separates curriculum by grade bands and programme groups, including general, technical, local curriculum, mother tongue, Sanskrit and traditional education. The publications index also lists Grade 9–10 Optional Mathematics and updated Grade 11–12 compulsory-subject curriculum publications dated 2082. Therefore, older PDFs (including the 2078 secondary curriculum) must be retained as historical editions and must not automatically be treated as the current version.

The source register currently contains 113 official-source records (19 content-verified documents, 93 catalogue-verified leads, and 1 item marked needs_review). A verified source means the document itself was inspected; it does not mean its full curriculum content has been extracted into a dataset. The Grade 10 Science teacher guide (481 pages; CDC E-Library resource 10858) and the 2082 Grade 10 Science specification-grid publication page have been added as separate supplementary sources. Both remain catalog-verified until their complete files are inspected. The register also includes the official Grade 9 Elective Mathematics translated-textbook page (2082), the Grades 9–10 Elective Mathematics specification-grid/sample-paper publication index (2082), and the CDC Library listing for Grade 9 and Grade 10 Yoga Education textbooks (2082). These are discovery leads only; their actual books and grid files must be inspected before content import. The CDC Science 2082 textbook page and catalogue record establish a modified 2082 edition (460 pages), distinct from the 2080 textbook already represented here; its complete contents remain unverified. The CDC site currently reports download/upload service interruption, and the page extraction available for the specification grid exposes the publication title/date but not the attached PDF. Do not create content nodes or assessment-weighting records from this metadata alone.\n\nThe source register is not itself a verified curriculum-content import. It is a discovery and provenance aid. Before importing content, inspect the exact linked document and record its edition, effective date, grade, subject, language and page references. Keep the content records in `needs_review` until the extraction is checked against the source.

## First verified content slices

`grade10-english-2078.dataset.json` is the first versioned curriculum-content slice. It covers only the Grade 10 English subject in the 2078 secondary curriculum edition: the prescribed 5 credit hours / 160 annual working hours all 18 official themes, their language functions, grammar headings, per-theme hour allocations, and 38 learning outcomes across listening, speaking, reading and writing. It contains 100 records across the master collections and is explicitly marked as partial subject coverage, not as the complete Grade 10 or national curriculum.

The theme table is taken from the official CDC Secondary Education Curriculum 2078, printed pages 45–47; the subject workload is specified on printed page 39. The dataset keeps curriculum themes distinct from textbook chapter structures. Do not substitute this 2078 edition for later revisions without checking the applicable CDC publication.

To validate the first verified Grade 10 English slice without writing to MongoDB:

```bash
npm run seed:cdc:master -- --dry-run --strict --dataset src/database/seeds/data/cdc/grade9-english-2078.dataset.json
npm run seed:cdc:master -- --dry-run --strict --dataset src/database/seeds/data/cdc/grade10-english-2078.dataset.json
```

Use `--strict` in automation so any validation error returns a failing process status. Applying a verified dataset is a separate, explicit database operation.

## Grade 10 Science and Technology textbook (2080 BS)

`grade10-science-technology-textbook-2080.dataset.json` records the CDC Grade 10 Science and Technology first-edition textbook (2080 BS / 2023). It contains the official 19 unit headings and the page at which each unit begins, taken from the textbook's contents pages. The book preface states that it is aligned with the Secondary Level Curriculum, Grades 9–10, 2078.

This is a textbook-edition content tree, not a claim that the complete curriculum has been imported. The contents source does not expose the full lesson/topic hierarchy in the extracted contents pages, so no such children, learning outcomes or workload values are fabricated. The textbook edition is kept separate from the curriculum-version record.

Official source: https://moecdc.gov.np/storage/gallery/1692097269.pdf

Strict dry-run:

```bash
npm run seed:cdc:master -- --dry-run --strict --dataset src/database/seeds/data/cdc/grade10-science-technology-textbook-2080.dataset.json
```

## Grade 10 Mathematics textbook (2080 BS)

`grade10-mathematics-textbook-2080.dataset.json` records the CDC Grade 10 Mathematics first-edition textbook (2080 BS / 2023 English translation). It contains the 14 official lesson headings and their page ranges from the textbook contents page. The textbook preface confirms alignment with the Secondary Level Curriculum, Grades 9–10, 2078.

The dataset deliberately stops at the official contents-page hierarchy. It does not infer lesson subtopics or workload allocations. The book edition is stored separately from the curriculum version.

Official source: https://moecdc.gov.np/storage/gallery/1687066510.pdf

Strict dry-run:

```bash
npm run seed:cdc:master -- --dry-run --strict --dataset src/database/seeds/data/cdc/grade10-mathematics-textbook-2080.dataset.json
```



## Grade 10 Health and Physical Education curriculum (2082 BS)

`grade10-health-physical-education-curriculum-2082.dataset.json` is a verified Grade 10 slice of the official CDC Health and Physical Education curriculum, 2082, for Grades 9–10. It records all **9 Grade 10 subject areas**, all **36 detailed-content section headings**, and **61 explicitly listed subtopic nodes** from the Grade 10 column. It also records **45 Grade 10 learning outcomes** (including the complete Grade 10 column across all nine areas) and **9 area-wise project/practical-work records** based on the official Grade 10 project pages. Project descriptions are concise structured summaries of the official instructions, not claims of verbatim transcription. The prescribed workload is **4 credit hours / 128 annual working hours**, split into **64 theory hours and 64 practical hours**. Unit-level theory/practical hour allocations are retained on the subject-area nodes (8/4, 8/4, 6/4, 10/4, 10/4, 10/4, 12/0, 0/14 and 0/26).

The dataset excludes Grade 9-specific outcomes and content. It now includes the curriculum's shared Grade 9–10 learning-facilitation guidance, all 12 listed teaching/learning methods, four structured facilitation principles, and the assessment framework: 50% internal / 50% external, internal components (10/15/25 marks), project/practical rubric (12/3/22/3 marks), and external health/physical education share (80/20). These shared guidance and assessment requirements are explicitly identified as applying across Grades 9–10 rather than misrepresented as Grade 10-only rules. No content from the Grade 9 column is copied into the Grade 10 content tree. The source PDF's cover and internal title identify the curriculum as 2082; a few later footer lines contain a stale 2081 label, which is not used as the edition identifier.

Source: https://giwmscdnone.gov.np/media/pdf_upload/HPE%20grade%209-10-G._af0az3b.pdf (Grade 10 learning outcomes: PDF pages 3–6; detailed-content and theory/practical workload tables: PDF pages 7–13; suggested project/practical work: PDF pages 17–18; learning facilitation: PDF pages 19–20; student assessment: PDF pages 20–21).

## Grade 10 Social Studies curriculum (2082 BS)

`grade10-social-studies-curriculum-2082.dataset.json` is a verified Grade 10 slice of the CDC Social Studies curriculum, 2082, for Grades 9–10. It records the 10 official subject areas, all 32 Grade 10 learning outcomes, the prescribed workload of 4 credit hours / 128 annual working hours, the detailed-content rows 1.1–1.2, 2.1–2.3, 3.1–3.4, 4.1–4.2, 5.1, 6.1–6.3, 7.1, 7.3–7.4, selected history rows, 9.1 and 10.1–10.2 (with source-prescribed activities and assessment methods), and 28 suggested project/practical tasks. It remains a partial detailed-content extraction. Additional verified rows 7.1, 7.3–7.4, historical rows covering the 2007–2017 democratic decade, Panchayat era, multiparty era, democratic republican era and Renaissance, 9.1, and 10.1–10.2 have since been added; intervening history rows and other remaining rows still require extraction.

Official CDC curriculum PDF: https://giwmscdnone.gov.np/media/pdf_upload/social%209-10_oe5hq7v.pdf

The PDF cover contains an earlier 2079 heading in its extracted text, but its internal title page identifies the document as `सामाजिक अध्ययन पाठ्यक्रम, २०८२`; the dataset follows the internal title page and the Grade 10 grade-wise outcomes table (printed pages 2–4). The document states 4 पाठ्यघण्टा and 128 वार्षिक कार्यघण्टा. This 2082 curriculum edition is separate from the older 2080 Social Studies textbook edition.

Strict dry-run:

```bash
npm run seed:cdc:master -- --dry-run --strict --dataset src/database/seeds/data/cdc/grade10-social-studies-curriculum-2082.dataset.json
```


### Detailed Grade 10 Social Studies extraction status

The 2082 curriculum PDF's Grade 10 detailed-content table begins on PDF page 29 (printed page 27). The dataset includes **1.1 सामाजिकीकरण** (8 hours), **1.2 हाम्रो सामाजिक विविधता**, **2.1 दिगो विकास** (10 hours), **2.2 विकासको पूर्वाधार : ऊर्जा**, **2.3 परम्परागत ज्ञान, सिप र प्रविधि**, **3.1 हाम्रा सम्पदा** (16 hours), **3.2 स्वव्यवस्थापन**, **3.3 हाम्रो लोक तथा शास्त्रीय कला**, **3.4 असहाय र अपाङ्गता भएका व्यक्ति**, and **4.1 सामाजिक सुधारका बाधकत्व** (10 hours), **4.2 सामाजिक सुधारमा नागरिक समाजको भूमिका**, and **5.1 शासकीय स्वरूप** (18 hours), and **6.1 विश्वको हावापानी** (18 hours), **6.2 जलवायु परिवर्तन**, and **6.3 नक्साकार्य**. Each row is represented as a content-section node with child topic nodes, suggested learning-activity nodes and assessment-method nodes. The 1.2 row includes the official social-diversity rubric indicators; the 2.1 row preserves the four stated sustainable-development goals. Hour values are stored only where the individual row explicitly prints one. Remaining Grade 10 detailed-content rows are still not imported.

Sources: https://giwmscdnone.gov.np/media/pdf_upload/social%209-10_oe5hq7v.pdf (1.1: PDF page 29 / printed page 27; 1.2: PDF page 30 / printed page 28; 2.1–2.3: PDF page 31 / printed pages 29–30; 3.1–3.4: PDF pages 33–36 / printed pages 31–34; 4.1: PDF page 37 / printed page 35; 4.2 and 5.1: PDF page 38 / printed page 36; 6.1: PDF page 41 / printed page 39; 6.2–6.3: PDF page 42 / printed page 40).


The same 2082 curriculum also contains a separate Grade 10 **suggested project and practical-work** table. Its 28 listed tasks across all 10 subject areas have now been imported as `PROJECT_WORK` nodes, retaining their subject-area parent, original Nepali instructions and printed-page provenance (pages 53–54). The curriculum's common project-work assessment guidance is separately stored with its six criteria: participation, activity, creativity, punctuality, presentation and documentation. These are suggestions in the national curriculum, not compulsory textbook chapters or invented lesson topics.


### Additional Grade 10 Social Studies rows added (27 December 2026)

The dataset now includes 8 further verified detailed-content sections: **7.1 पर्यटन** (18 working hours), **7.3 बिमा**, **7.4 सहकारी**, **प्रजातान्त्रिक व्यवस्थाको एक दशक (२००७–२०१७)**, **5.2 पञ्चायती शासन व्यवस्था (२०१७–२०४६)**, **5.3 बहुदलीय शासन व्यवस्था (२०४६–२०६३)**, **लोकतान्त्रिक गणतन्त्रात्मक शासन व्यवस्था (२०६३ देखि हालसम्म)** and **पुनर्जागरण**, **9.1 संयुक्त राष्ट्रसङ्घ र नेपाल**, **10.1 जनसङ्ख्याको वितरण** (5 working hours), and **10.2 गुणस्तरीय जीवनका लागि पारिवारिक योजना**. Each section has source-page provenance and extracted topic, learning-activity and assessment-method nodes where the official table exposes them. The curriculum's financial-literacy row (Grade 10 outcome 21), some other history rows, and remaining sections are deliberately still outstanding rather than being filled from non-CDC sources.

Official CDC source pages: PDF pages 43, 45–47 and 50–51 (printed pages 41, 43–45 and 48–49): https://giwmscdnone.gov.np/media/pdf_upload/social%209-10_oe5hq7v.pdf

The historical-content tranche also includes the 2007–2017 democratic decade, the democratic republican era from 2063 onward, and the Renaissance, based on PDF pages 46–48 (printed pages 44–46). The source's own subsection numbering is retained in the titles/metadata where applicable; stable EduTrack record codes are descriptive identifiers.


### Grade 10 Social Studies row 7.2 — Financial Education (27 December 2026)

The dataset now includes **7.2 वित्तीय शिक्षा**, extracted from the Grade 10 detailed-content table on printed page 42 (PDF page 44). It preserves the official themes of financial education and its importance, payment methods and precautions, cash and cheques, and electronic payments. Five suggested learning activities cover family financial transactions, identifying the benefits of financial education, demonstrating banking/payment tools, reviewing payment-method safety information, and explaining how to submit complaints about banks and financial institutions. Five assessment-method records preserve the curriculum's sample question prompts. No row-specific working hours are recorded because the source cell is blank.

Official source: https://giwmscdnone.gov.np/media/pdf_upload/social%209-10_oe5hq7v.pdf#page=44


### Grade 10 Social Studies detailed-section coverage audit

The current dataset contains all **27 Grade 10 detailed-content section headings** visible in the 2082 curriculum tables: 1.1–1.2; 2.1–2.3; 3.1–3.4; 4.1–4.2; 5.1; 6.1–6.3; 7.1–7.4; 8.1–8.5; 9.1; and 10.1–10.2. The latest addition, **7.2 वित्तीय शिक्षा**, is based on printed page 42 (PDF page 44). All 32 Grade 10 learning outcomes and the 28 suggested project/practical tasks are also represented. The extracted activities and assessment methods are included where the detailed table exposes them; a final cell-by-cell completeness audit remains appropriate before declaring this one subject dataset fully exhaustive.



## Current verified import inventory

The earlier six-file inventory contained **804 records** before the Optional Computer Science expansion. This is a verified partial inventory, not full national coverage. The HPE Grade 10 dataset contains 196 records: 143 content nodes and 45 learning outcomes, plus eight framework/workload/subject metadata records. Its content nodes include 12 learning-facilitation methods, four facilitation-guidance records, the assessment framework and component/rubric criteria. The 804-record total is a file-level count; the two English grade datasets share a curriculum edition and are not six unique curriculum versions.


## Current verified import inventory (updated 2026-12-28)

The checked-in CDC data directory currently contains **5,262 records across 21 populated dataset files** (18 marked `verified`, three drafts: Grades 1–3 revised-2082, Grade 4–5 Social Studies 2082, and Grade 4–5 compulsory curriculum 2078). The empty `master.dataset.json` template is excluded. One historical Grade 11 Computer Engineering dataset contributes 243 records but is outside the current ECED–Grade 10 extraction priority; the active-scope files therefore contain 5,019 records (3,209 in 17 verified files and 1,810 across the three draft files). The source register contains **113 official source records**: 93 catalogue/publication-verified discovery records, 19 content-verified sources, and one source marked `needs_review`. Catalogue records and publication indexes are discovery evidence, not imported curriculum content. This is a partial tranche, not complete national CDC coverage. The Grade 4–5 compulsory curriculum 2078 dataset is intentionally `draft`: it contains 662 records (7 subject labels, 14 grade-subject links, 2 aggregate workload rules, 14 grade-subject workload rows, 38 competency/content nodes, 11 textbook records [6 Grade 4 records and 5 Grade 5 catalogue/publication leads], and 12 textbook-edition records [6 Grade 4 catalogue-year rows and 6 Grade 5 edition/publication leads], plus 558 grade-wise learning outcomes). The learning-outcome tranche currently covers 558 rows: Nepali (87 total: 20 listening/speaking elaborations verified against the 2078 table, plus 67 reading/writing elaborations marked `needs_review` because the relevant pages carry 2075/2076 footer labels), English (78), Mathematics (59), Social Studies and Human Value Education (64), Health/Physical/Creative Arts (172), and Science and Technology (98 across all eight learning areas; one Grade 5 energy outcome remains `needs_review` because its scanned text is unclear). The Grade 5 textbook catalogue/publication leads are recorded separately from curriculum linkage: the exact Grade 5 editions, relation between the 2023 translated and 2025 Science books, page counts and compatibility with curriculum 2078 still require confirmation. The 67 Nepali reading/writing rows remain held for edition reconciliation; detailed content sequencing, subject-level activities and assessment records remain outstanding; therefore the dataset must remain `draft`.   The CDC catalogue separately lists an 183-page Basic Education Curriculum 2078 (`r=9936`) and a 273-page compulsory-subject curriculum, First Edition 2079 (`r=10491`); they are distinct records and must not be conflated. The full 273-page PDF copy has now been inspected; its cover, publisher, edition and approval details match the official CDC Library catalogue entry (First Edition 2079, approved 2078/07/11). The accessible copy is hosted by a school website, not CDC, so the official catalogue remains the bibliographic authority. The curriculum's Table 4 prescribes Nepali 5/160, English 5/160, Mathematics 5/160, Science and Technology 5/160, Social Studies and Human Value Education 5/160, Health/Physical/Creative Arts 3/96, and Mother Tongue or Local Subject 4/128 credit hours/annual working hours; totals are 32/1,024. The first column is labelled पाठ्यघण्टा, not weekly periods. Six Grade 4–5 stage competencies are also transcribed from printed page 2. The contents list gives subject-section starts at printed pages 13 (Nepali), 45 (English), 61 (Mathematics), 91 (Science and Technology), 155 (Social Studies and Human Value Education) and 209 (Health, Physical and Creative Arts); the section end pages are bounded by the next listed section or the end of the 273-page volume. The subject-specific learning outcomes, detailed content sequence, activities, assessment and Grade 4 vs Grade 5 differences still require extraction. The new Grade 4–5 Social Studies file is intentionally `draft` and cannot be applied by the master seed; its 742 records now cover the grade-wise outcome matrix, workload, selected Grade 4 content/activity sections for areas 1–7 (printed pages 4–17), and Grade 5 content/activity sections for areas 1–7 (printed pages 18–30); 15 shared learner-centred facilitation methods per grade, general formative-assessment evidence/instrument guidance, selected assessment prompts and project/practical tasks; detailed per-section sample assessment prompts, every project/practical rubric and independent page-by-page cross-check remain outstanding. Recent source-register additions distinguish the Grade 4–5 compulsory curriculum publication, the 2083 Grade 4–5 formative-assessment guidance, and the separately listed Grade 6–8 compulsory curriculum 2079 from earlier catalogue editions. The 2083 assessment guidance is now inspected and separately represented in the draft dataset: it directs 100% formative, continuous classroom assessment, defines a four-level achievement scale, portfolio evidence, corrective/remedial feedback and assessment tools. It remains supplementary to the 2082 Grade 4–5 curriculum; the curriculum's 50/50 internal/external framework is preserved as its own edition-specific record. The separate CDC Grade 4–5 Social Studies and Human Value Education specification-grid PDF (`CDC-G4-5-SOCIAL-STUDIES-SPECIFICATION-GRID-2082`) has now been retrieved and inspected. Annex 3(घ) of the 2083 assessment guide is also now structured as two grade registers, 14 area records and 64 learning-achievement rows (32 per grade), with regular and post-support rating fields and an area achievement-percentage formula; all 64 rows have been visually proofread against the official page images and marked verified. The draft dataset records its 50-mark/120-minute pattern, 20-question distribution and 48/34/18 cognitive weighting, plus all 20 Grade 5 sample questions. The unit-wise mark rows appear to sum to 47 despite a declared 50-mark total; this is explicitly flagged for manual confirmation and not silently corrected. The 2079 Grade 6–8 publication is a distinct source lead; its PDF must be retrieved and inspected before curriculum extraction. The CDC publications index also lists separate 2082 Social Studies curriculum publications for Grades 4–5 and Grades 6–8 (dated 6 Shrawan 2083). The full 40-page Grade 4–5 PDF has been resolved and inspected (`https://giwmscdnone.gov.np/media/pdf_upload/social%204-5_p1dnqmg.pdf`); grade-wise learning outcomes, detailed content, suggested facilitation activities, assessment methods and project/practical work are represented in the draft dataset. Detailed per-section assessment prompts/rubrics and final cross-check remain pending; approval/implementation status still requires confirmation. Grade 6–8 is linked to CDC Library resource 11601 (`https://lib.moecdc.gov.np/elibrary/?r=11601`), but its PDF is not yet accessible for full inspection. These subject-specific publications must be reconciled against the broader compulsory-curriculum editions rather than assumed to replace them. Technical/vocational, Sanskrit, local, mother-tongue and traditional-programme entries remain discovery leads until their current editions and complete contents are verified.

| Dataset | Records | Coverage |
|---|---:|---|
| Grade 9 English curriculum 2078 | 100 | Verified Grade 9 English slice |
| Grade 10 English curriculum 2078 | 100 | Verified Grade 10 English slice |
| Grade 10 Science and Technology textbook 2080 | 28 | Official textbook unit headings and edition metadata |
| Grade 10 Mathematics textbook 2080 | 23 | Official textbook lesson headings and edition metadata |
| Grade 4–5 compulsory curriculum 2078 (draft) | 662 | Two grades; seven verified subject labels and 14 verified grade-subject links; 14 verified grade-subject workload rows (32 credit hours / 1,024 annual working hours per grade; source does not call these weekly periods); six verified grade-band competencies; 32 verified subject-level competencies across Nepali (9), English (9), Mathematics (7), and Science and Technology (7), each explicitly linked to both Grade 4 and Grade 5 subject records; six shared stage competencies linked to all 14 subject-grade links; 11 textbook records (6 Grade 4 catalogue records and 5 Grade 5 catalogue/publication leads) plus 12 edition records (6 Grade 4 catalogue-year rows and 6 Grade 5 edition/publication leads); 558 grade-wise learning outcomes: Nepali 87 (20 listening/speaking rows, 67 reading/writing rows needs_review pending edition reconciliation), English 78 (listening, speaking, reading and writing), Mathematics 59 (geometry, arithmetic, measurement, statistics and algebra), Social Studies and Human Value Education 64, Health/Physical/Creative Arts 172, and Science and Technology 98 across all eight learning areas (one Grade 5 energy outcome needs_review). The 67 Nepali rows require footer/edition confirmation; exact Grade 5 textbook alignment and page counts, detailed content, activities and assessment remain outstanding |
| Grade 4–5 Social Studies curriculum 2082 with 2083 guidance, Annex 3(घ) registers and 2082 specification grid (draft) | 742 | Two grades, seven subject areas per grade, 42 grade-wise outcomes, official workload (5 weekly periods / 160 annual hours), detailed Grade 4 and Grade 5 content sections/topics/activities for areas 1–7, 15 Grade 4 and 18 Grade 5 project/practical tasks, and the 50/50 internal/external assessment framework with internal component weights, plus six separate 2083 formative-assessment guidance records per grade; complete Social Studies Annex 3(घ) row extraction (now complete and visually proofread), remaining subject annexes, detailed facilitation/assessment prompt and rubric normalization plus full page-by-page cross-check remain pending |
| Grade 10 Social Studies curriculum 2082 | 357 | Grade 10 areas, outcomes, detailed content, activities and assessment structures |
| Grade 10 Health and Physical Education curriculum 2082 | 196 | Grade 10 areas, outcomes, detailed content, projects, facilitation and assessment |
| Grade 10 Optional Computer Science curriculum (Grades 9–10 source, Grade 10 slice) | 126 | Five areas, 45 detailed content topics/subtopics, practical tasks, project work, learning activities, 31 Grade 10 outcomes, shared facilitation approaches and assessment framework |
| Grade 11 Computer Engineering curriculum 2078 (four disciplinary subjects) | 243 | Programming in Java, Computer Organization and Architecture, Operating System, Web & Mobile Application Development; unit/topic hierarchy, 25 concise learning-outcome summaries, official workload and assessment metadata, and practical/project activity nodes |
| Grade 9 Computer Engineering curriculum 2078 (four disciplinary subjects) | 217 | C Programming, Fundamentals of Computer and Application, Fundamentals of Electro-System, Website Design; unit/topic hierarchy, 28 concise outcome summaries, official workload and assessment metadata, and practical activity nodes |
| Grade 10 Computer Engineering curriculum 2078 (four disciplinary subjects) | 206 | Data Structure and OOP using C++, Computer Hardware/Electronics Repair, Database Management System, Digital Design and Microprocessor; unit/topic hierarchy, 24 concise outcome summaries, official workload and assessment metadata, and practical activity nodes |
| Grade 9 Electrical Engineering curriculum 2078 (four subjects) | 227 | Computer Applications, Engineering Drawing, Basic Electrical Engineering, Basic Electrical Installation and Workshop Technology; unit/topic hierarchy, 28 concise outcome summaries, official workload and assessment metadata, and practical activity nodes |
| Grade 10 Electrical Engineering curriculum 2078 (four subjects) | 221 | Electrical Machine, Basic Electronics, Industrial Installation and Maintenance, Utilization of Electrical Energy; unit/topic hierarchy, 25 concise outcome summaries, official workload and assessment metadata, and practical activity nodes |
| Grade 9 Civil Engineering curriculum 2078 (four subjects) | 321 | Computer and Drawing, Water Supply and Sanitary Engineering, Construction Technology and Workshop Practice, Water Resources Engineering; unit/topic hierarchy, 46 concise outcome summaries, official workload and assessment metadata, and practical activity nodes |
| Grade 10 Civil Engineering curriculum 2078 (four subjects) | 347 | Building Construction and Drawing, Highway Engineering, Engineering Surveying–I, Estimating, Costing and Supervision–I; 35 concise unit-level outcome summaries, official unit/topic hierarchy, 64 theory and 64 practical hours per subject, practical activity allocations and assessment metadata |
| Grade 9 Plant Science curriculum 2078 (four subjects) | 265 | Agriculture Extension and Computer Science, Principle of Agronomy, Basic Horticulture, Plant Protection; 209 content nodes, 39 concise unit-level outcome summaries, official unit-hour allocations and assessment metadata |
| Grade 9 Animal Science curriculum 2078 (four subjects) | 207 | Veterinary Extension and Computer Science, General LPM and Fodder Production, Veterinary Anatomy and Physiology, Animal Health–I; 162 content nodes, 28 concise unit-level outcome summaries, official unit/practical hours and assessment metadata |
| Grade 10 Animal Science curriculum 2078 (four subjects) | 228 | Animal Health–II, Dairy Product Technology, Veterinary Laboratory Technology, Aquaculture and Fisheries; 180 content nodes, 31 concise unit-level outcome summaries, official unit/practical hours and assessment metadata |

The Optional Computer Science dataset is extracted from the official Grades 9–10 curriculum PDF at https://moecdc.gov.np/storage/gallery/1726386456.pdf. It is a **curriculum** edition (2081 source), not the separate Grade 10 Computer Science textbook (First Edition 2082, CDC E-Library resource 11301). The Grade 10 workload is 4 credit hours / 128 annual working hours; internal and external assessment each carry 50%. The Grade 9-specific content and outcomes are not included in this Grade 10 slice.

CI validates the exact Optional Computer Science counts (87 content nodes, 31 learning outcomes, 126 total records) and dry-runs/applies the dataset against an isolated MongoDB instance. The source register records the curriculum PDF separately from the textbook catalogue entry. The Grade 11 Computer Engineering dataset is based on the separate CDC Grade 11–12 Computer Engineering volume (https://moecdc.gov.np/storage/gallery/1674713349.pdf). It includes four Grade 11 disciplinary subjects, each with 4 credit hours / 128 annual working hours and 64 theory + 64 practical hours. Grade 12 subject contents are excluded because the available PDF body ends partway through Visual Programming despite listing later subjects in its table of contents. The Java practical-work table is labelled Grade 10 within the Grade 11 Java section, so those activities are excluded pending clarification. The Grade 11 dataset contains 201 content nodes and 25 concise outcome summaries. The Grade 9 dataset contains 172 content nodes and 28 concise outcome summaries. Each Grade 9 subject is 4 credit hours / 128 annual working hours with 64 theory + 64 practical hours. The Website Design subject heading prints 28 working hours while the course-structure table assigns 128; the dataset follows the grade-level course structure and preserves the discrepancy in its coverage note. The Grade 10 subject sections in the same source PDF are now represented in a separate dataset of 206 records: 165 content nodes and 24 concise outcome summaries across four Grade 10 subjects, each with 4 credit hours / 128 annual working hours and a 64-hour theory/practical split.


The separate Grade 11–12 Animal Science volume is registered as `CDC-ANIMAL-SCIENCE-CURRICULUM-G11-12-2078` (official CDC PDF: https://moecdc.gov.np/storage/gallery/1674712833.pdf). Its contents list and curriculum structure confirm four Grade 11 disciplinary subjects and four Grade 12 disciplinary subjects, with 4 credits / 128 annual hours per disciplinary subject. This source-register verification is not an imported Grade 11 or Grade 12 dataset. Grade-specific content, learning outcomes, unit allocations, practical activities and assessment grids must be extracted and checked before those grades are counted in the import inventory. The common compulsory and academic subjects are intentionally excluded from the Animal Science disciplinary dataset to avoid mixing curriculum editions or duplicating shared subjects.


### Grade 4–5 Social Studies specification grid (2082 BS)

The official CDC Grade 4–5 Social Studies and Human Value Education specification-grid PDF is now resolved and inspected: https://giwmscdnone.gov.np/media/pdf_upload/%E0%A4%B5%E0%A4%BF%E0%A4%B6%E0%A4%BF%E0%A4%B7%E0%A5%8D%E0%A4%9F%E0%A5%80%E0%A4%95%E0%A4%B0%E0%A4%A3%20%E0%A4%A4%E0%A4%BE%E0%A4%B2%E0%A4%BF%E0%A4%95%E0%A4%BE%20%28%E0%A4%95%E0%A4%95%E0%A5%8D%E0%A4%B7%E0%A4%BE%20%E0%A5%AA-%E0%A5%AB%29%20%E0%A4%B8%E0%A4%BE%E0%A4%AE%E0%A4%BE%E0%A4%9C%E0%A4%BF%E0%A4%95%20%E0%A4%85%E0%A4%A7%E0%A5%8D%E0%A4%AF%E0%A4%AF%E0%A4%A8%20%E0%A4%A4%E0%A4%A5%E0%A4%BE%20%E0%A4%AE%E0%A4%BE%E0%A4%A8%E0%A4%B5%20%E0%A4%AE%E0%A5%82%E0%A4%B2%E0%A5%8D%E0%A4%AF%20%E0%A4%B6%E0%A4%BF%E0%A4%95%E0%A5%8D%E0%A4%B7%E0%A4%BE_fkre5qk.pdf. The shared grid specifies **50 marks**, **120 minutes**, a 20-question paper (8 very-short × 1 mark, 9 short × 3 marks, 3 long × 5 marks), and cognitive weighting of **48% knowledge/understanding, 34% application/creative skills, 18% higher competency**. The full Grade 5 sample paper is transcribed as 20 `ASSESSMENT_SAMPLE_QUESTION` nodes under one `ASSESSMENT_SPECIFICATION_GRID` node. The printed unit-wise marks currently sum to 47 (including 5 marks for Economic Activities) while the grid and question-type totals state 50. This discrepancy remains explicit in the dataset as a data-quality note; no balancing value has been invented. The specification grid is supplementary assessment evidence, separate from the 2082 curriculum's 50/50 internal/external assessment model and the 2083 formative-assessment guidance.


### Grade 4–5 Social Studies Annex 3(घ) achievement registers (2083 guidance)

The official 2083 assessment guide's Annex 3(घ), printed pages 91–104 (PDF pages 92–105), is now represented in the Grade 4–5 Social Studies draft dataset. It contains one grade register per grade, seven subject-content-area records per grade and **64 learning-achievement rows** (32 Grade 4 and 32 Grade 5). Each achievement row preserves the content indicator and expected learning achievement. The register also exposes regular-assessment date/rating, additional-support follow-up date/rating and remarks fields. Each area calculates achievement percentage as the sum of achievement ratings divided by (4 × the number of listed achievements), multiplied by 100. All 64 transcribed achievement rows have been visually checked against the official page images and marked `verified`; no grades or scores are pre-populated.


### EduTrack draft project rubrics (not CDC-issued)

For the 33 official Grade 4–5 Social Studies projects (15 Grade 4, 18 Grade 5), the dataset now includes one `ASSESSMENT_PROJECT_RUBRIC` per project and three `ASSESSMENT_RUBRIC_CRITERION` records per rubric (**132 draft records total**). Criteria are adapted to the task type (field inquiry/report, map, poster, exhibition/collage, practical construction/safety drill or presentation). The descriptors use the official 1–4 achievement scale. The 2083 guide's project record template asks for the learning achievement, project title/description, performance level (4 to 1) and teacher suggestion; it does not publish a separate criterion set or criterion weights for each Social Studies project. Accordingly these are explicitly authored as EduTrack draft rubrics, with no invented CDC weighting, and require subject-teacher review before use.


### Outcome-linked formative assessment prompts (EduTrack draft)

The 42 verified Grade 4–5 Social Studies learning outcomes now each have two linked formative prompts: an oral/reflection question and an authentic local-evidence task (**84 `ASSESSMENT_PROMPT` records**). Each record references the exact `learningOutcomeCode`, the relevant grade-level 2083 guidance framework and four-level scale, and includes teacher look-fors plus recording fields for evidence, rating, feedback and follow-up support. The prompt wording is intentionally adaptable to the learner's family, school and community context. These are EduTrack-authored suggestions, not verbatim CDC questions, and remain `draft` pending subject-teacher review.
