# CDC master curriculum data

This directory contains versioned, source-attributed CDC master data. It is intentionally separate from school-owned operational collections such as `subjects`, `schoolclasses`, `academic_books`, and `topics`.

## Scope

The intended national dataset covers ECED through Grade 12 and the CDC catalogue's curriculum groups: general, technical, local curriculum, mother tongue, Sanskrit and traditional education programmes. Each curriculum edition is stored independently.

## Source of truth

Start from the official CDC library catalogue and the CDC's published curriculum listings. Do not infer missing textbook contents from third-party summaries.

- CDC curriculum catalogue: https://lib.moecdc.gov.np/catalog/opac_css/index.php?id_rubrique=177&lvl=cmspage&pageid=6
- CDC curriculum publications: https://moecdc.gov.np/category/course--g-/
- CDC textbook catalogue: https://lib.moecdc.gov.np/catalog/opac_css/index.php?id_rubrique=180&lvl=cmspage&pageid=6
- CDC National Curriculum Framework record: https://lib.moecdc.gov.np/catalog/opac_css/index.php?lvl=notice_display&id=12287

Every imported record must carry `sourceCodes` and a `verificationStatus`. Use `verified` only after checking the exact applicable official curriculum/textbook edition. Topic/subtopic labels created by an editor must be marked `needs_review` or `draft`, not silently represented as official CDC wording.

## Collections

The JSON dataset must provide arrays for:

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

## Content-node contract

Use stable codes and a flexible `nodeType` (for example `THEME`, `UNIT`, `CHAPTER`, `LESSON`, `READING`, `SECTION`, `TOPIC`, `SUBTOPIC`, `CONCEPT`, `SKILL`, `ACTIVITY`, `PRACTICAL`, `PROJECT`, `EXERCISE`, `ASSESSMENT`, `LEARNING_OUTCOME`). A node may have a `parentCode` or be a root node. Do not require every subject to use the same levels.

Workload records must distinguish credit hours, annual working hours, teaching hours, theory hours, practical hours, project/fieldwork hours, weekly periods and period duration. Keep source-prescribed values distinct from calculated values; never invent a credit allocation when the source does not prescribe one. Workload rules are versioned and may vary by grade, subject and programme.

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

See `source-register.json` for the first source inventory. It records the CDC's curriculum group catalogue, textbook catalogue, Grade 1–3 integrated curriculum listing, Grade 10 Nepali textbook record, Grade 12 textbook catalogue, and the current CDC curriculum-publications index.

The CDC catalogue separates curriculum by grade bands and programme groups, including general, technical, local curriculum, mother tongue, Sanskrit and traditional education. The publications index also lists Grade 9–10 Optional Mathematics and updated Grade 11–12 compulsory-subject curriculum publications dated 2082. Therefore, older PDFs (including the 2078 secondary curriculum) must be retained as historical editions and must not automatically be treated as the current version.

The source register is not itself a verified curriculum-content import. It is a discovery and provenance aid. Before importing content, inspect the exact linked document and record its edition, effective date, grade, subject, language and page references. Keep the content records in `needs_review` until the extraction is checked against the source.
