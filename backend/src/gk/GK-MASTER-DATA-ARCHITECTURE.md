# EduTrack Independent GK — Master Data Architecture

## Purpose

The Independent GK module is a platform-administered global knowledge system. It stores canonical entities once, connects them through sourced relationships, records verifiable facts, and provides those facts to a controlled question-generation pipeline.

The school dashboard consumes only published and verified global records. Platform Admin owns global entity creation, source registration, verification and publication.

## Existing collections retained

- `gk_categories`: global taxonomy roots and descendants.
- `gk_knowledge_records`: atomic factual records, typed attributes, source references and validity dates.
- `gk_questions`: question bank and review lifecycle.
- `gk_question_reports`: school-submitted correction reports.

The legacy question-topic migration and canonical `topicId` remain in place.

## New foundation collections

### `gk_entities`

Canonical identity registry for continents, countries, administrative areas, cities, languages, currencies, organizations, geographic features, people, historical events, celestial objects, sports entities and other reusable entities.

Identity is protected by unique `entityCode` and a unique `entityType + knowledgeScope + slug` index. Newly created entities are always unverified and pending publication.

### `gk_sources`

Reusable source register with publisher, source type, URL, publication/access dates, reliability level and a precise locator such as page, table or section.

### `gk_entity_relationships`

Connects canonical entities using typed relationships such as `PART_OF`, `LOCATED_IN`, `BORDERS`, `FLOWS_THROUGH`, `HAS_CAPITAL`, `MEMBER_OF`, `SPOKEN_IN` and `USES_CURRENCY`. Relationships have optional validity dates and source references.

## Comparative GK engine

- `gk_comparison_definitions`: reusable comparison rules such as largest-by-area, longest-by-length, highest-by-elevation and most-populated.
- `gk_comparison_snapshots`: source-backed ranking snapshots scoped to the world, a continent, a country, an administrative area, the solar system or the universe.
- Comparisons define compatible entity types, metric, sort direction, minimum candidate count, unit requirements and measurement-context requirements.
- Snapshots retain ranked entities, original and normalized measurements, source references and a reference date. Historical snapshots are not silently overwritten.

## Question generation foundations

- `gk_question_templates`: reusable bilingual question patterns linked to entity types, answer predicates, comparison definitions, question formats and distractor strategies.
- `gk_question_generation_jobs`: auditable requests with scope, taxonomy filters, comparison codes, requested count, difficulty distribution, result question IDs and warnings.
- Generated questions continue to be stored in the existing `gk_questions` collection and require independent review before publication.
- Comparison generation currently supports single-answer MCQ templates with `ENTITY_NAME` answers. The English pattern must contain `{rank}` or `{value}`; supported substitutions are `{rank}`, `{metric}`, `{scope}`, `{entityType}`, `{value}` and `{unit}`.
- Each generated option is grounded in a canonical entity from the same comparison snapshot. Tied rank/value rows are excluded as answer targets so a single-answer MCQ cannot have multiple correct entities; they may still be used as distractors. Deterministic generation keys prevent duplicate questions for the same snapshot/template/category/entity combination. The job retains all ranked knowledge-record IDs as provenance; questions are created as `pending + needs_review` and are never auto-published.
- Generation revalidates snapshot publication, entity lifecycle/publication, source traceability, fact verification, metric compatibility and fact validity at the snapshot reference date. Requests are capped to the number of usable ranked entities; at least four are required for four-option MCQs.

## Geographic feature profiles

- `gk_geographic_profiles` stores typed profiles for rivers, lakes, mountains, deserts, islands, oceans, seas, waterfalls, glaciers, national parks, temples and heritage sites.
- Profiles link canonical feature entities to one or more countries and administrative areas, with country/area consistency checks.
- Measurements are typed by metric, value, unit, optional normalized value/unit, context and measured date. Duplicate metrics within one profile are rejected; normalized values must include their units.
- Optional named coordinate points, river flow direction, source and receiving water bodies, elevation reference and establishment/dissolution dates support geographic and historical questions.
- Platform Admin creates and reviews profiles with source references. Publication revalidates all linked entities, country/area profiles and sources; school readers only receive verified and published profiles.
- APIs: `GET/POST /api/gk/geographic-profiles` and `PATCH /api/gk/geographic-profiles/:id/review`.

## Community profiles

- `gk_community_profiles` links a canonical community entity to countries, administrative areas and associated language entities.
- Classification claims are recorded with the issuing classification system, the exact reported label, optional geographic scope, validity dates and their own source references. A label from one census or legal framework is not treated as a universal or exclusive identity.
- Population claims require an integer count, reference date, explicit population basis/methodology, geographic scope and source references. Figures with different census definitions or geographic scopes must not be compared as if they were equivalent.
- No hierarchy, ranking or inferred classification of communities is stored. Caste/social-group labels, when needed for factual GK, must be represented as source-attributed claims with the exact source system and scope, not as universal classifications.
- Profiles and all referenced entities/sources are revalidated before publication. Schools receive only verified and published profiles.
- APIs: `GET/POST /api/gk/community-profiles` and `PATCH /api/gk/community-profiles/:id/review`.

## Country and organization data

- `gk_administrative_area_profiles` stores the hierarchy of provinces, states, regions, districts, municipalities, rural municipalities, metropolitan areas and wards, with country, parent-area, administrative-center and official-code references. Parent profiles must belong to the same country and be published before a child profile can be approved.
- `gk_country_profiles` stores stable country identifiers and operational metadata: ISO 3166 alpha-2/alpha-3/numeric codes, calling codes, internet domains, time zones, driving side, week start, date/postal formats and emergency numbers.
- `gk_country_language_relations` records language recognition (official, national, working, recognized, minority or sign language), national/provincial/regional/local scope, optional administrative-area reference and historical validity dates.
- `gk_country_currency_relations` records official, legal-tender, accounting, parallel and former currency use with validity dates; former-currency records require a cessation date.
- `gk_organization_memberships` records country membership in organizations, including associate membership, observer, suspended and withdrawn states with validity dates.
- Language, currency and membership history is represented as separate records, not overwritten fields on the country. All four collections retain source IDs and a pending/unverified review lifecycle.

Platform Admin creates and reviews these records. School readers receive only verified and published records. Review revalidates the referenced country/language/currency/organization entities and requires active traceable sources.

## Knowledge record extensions

Existing knowledge records now support:

- `subjectEntityId`, `predicate` and `objectEntityId` for structured claims.
- `geographicScope` references for continent, country, administrative area and specific location.
- `measurement` values are validated for a metric, finite numeric value and unit; normalized values must include a normalized unit.
- `measurement` with metric, original value/unit, optional normalized value/unit, method, context and reference date.

The original typed attributes and embedded sources remain supported for backward compatibility. Entity references must resolve to active canonical entities. Measurements require a metric, finite value and unit; normalized values must include their normalized unit.

## GK Notes integration contract

GK Notes belongs to this same knowledge system; it is not a separate, duplicated facts database. A note is an educational explanation or curated learning page that can link to:

- One or more taxonomy nodes (`gk_categories`) for scope, category, subcategory and topic placement.
- Canonical entities (`gk_entities`) such as countries, rivers, mountains, communities and organizations.
- Verified factual records (`gk_knowledge_records`) and registered sources (`gk_sources`).
- Specialized profiles such as geographic, community, country and administrative-area profiles.
- Published comparison snapshots and the GK questions generated from the same evidence.

Notes may contain authored explanations, summaries, diagrams and learning guidance, but factual claims should reference canonical records and sources rather than create competing copies of those facts. Where a note must preserve a historical explanation, it should retain the relevant validity/reference date and source links.

The note-to-knowledge relationship should be many-to-many: one note may explain several records/entities, and one canonical fact/entity may appear in several notes. Notes should expose backlinks to related GK records, profiles, comparisons and questions. When a linked fact is corrected, archived, or loses publication approval, the affected notes and generated questions must be discoverable for review; they must not silently remain presented as verified current information.

Access follows the underlying content lifecycle: Platform Admin controls canonical global GK facts and publication; schools consume published content; school users may contribute feedback or correction reports but cannot edit canonical facts. Note authoring and note publication permissions must be defined separately from canonical fact verification.

Implementation status: this branch currently contains the independent GK data foundation and question-generation pipeline; a dedicated GK Notes collection/workspace and its backlinks are not yet implemented. They should be added against these existing references rather than introducing duplicate entity, source, or fact collections.

## GK Notes implementation

The `gk_notes` collection stores authored learning notes without duplicating canonical factual records. A note has bilingual title/summary fields, ordered content sections, a single GK knowledge scope, editorial lifecycle and many-to-many references to taxonomy categories, canonical entities, knowledge records, registered sources, geographic profiles, community profiles, comparison snapshots and GK questions.

- Platform Admin creates notes as `draft + needs_review`; creation never publishes or verifies a note.
- Category and knowledge-record links must match the note's `NEPAL`, `WORLD` or `IQ` scope. All linked references must exist.
- Publication rechecks linked entities, facts, sources, profiles, comparison snapshots and questions against their current approved/published state. If a linked item is no longer eligible, publication is blocked.
- School readers, students and parents can list only `published + verified` notes. Platform Admin can inspect all editorial states.
- Notes can be filtered by scope, taxonomy category, entity, knowledge record, source, geographic profile, community profile, comparison snapshot and question. These filters provide backlink lookup paths from every canonical GK data area.
- APIs: `GET /api/gk/notes`, `POST /api/gk/notes`, `PATCH /api/gk/notes/:id` and `PATCH /api/gk/notes/:id/review`.

The first admin and school-facing notes workspace is now connected to these APIs. Draft editing increments `contentVersion` and resets verification/publication so changed content must be reviewed again. A Platform Admin dependency-audit endpoint, `POST /api/gk/notes/audit-dependencies`, rechecks all published notes against their currently linked records. Notes with missing, wrong-scope or no-longer-publishable dependencies are returned to `draft + needs_review`, their reviewer metadata is cleared, and the reason is recorded in `reviewWarnings`. The audit is repeatable and safe to run more than once. The controller also runs this audit after successful canonical mutation/review routes that can affect note links (knowledge-record edits/reviews, entity and relationship reviews, geographic/community profile reviews, comparison-snapshot reviews, and question edits/reviews/deletions). The follow-up audit is best-effort: if it fails, the canonical mutation remains successful, the failure is logged, and Platform Admin can rerun the manual audit. This currently revalidates direct note dependencies; cascading invalidation of comparison snapshots/questions when their underlying source facts or relationships change, and immutable revision-history storage, remain future work.

## Publication rules

- Create/import never accepts pre-verified or pre-approved facts.
- New entities and relationships begin as `unverified + pending`.
- Approval requires at least one registered source.
- School readers see only `verified + published` active entities and relationships.
- Editing factual content must invalidate prior verification.
- Historical claims use validity/reference dates; do not overwrite prior facts.

## Initial API surface

- `GET /api/gk/entities`: published verified entities for school readers; Platform Admin can also inspect pending records.
- `POST /api/gk/entities`: Platform Admin creates an entity.
- `PATCH /api/gk/entities/:id/review`: Platform Admin approves or rejects an entity.
- `GET /api/gk/entity-relationships`: published verified relationships for school readers.
- `POST /api/gk/entity-relationships`: Platform Admin creates a relationship.
- `PATCH /api/gk/entity-relationships/:id/review`: Platform Admin approves or rejects a relationship.
- `GET /api/gk/sources` and `POST /api/gk/sources`: Platform Admin source register.
- `GET /api/gk/comparisons/definitions` and `POST /api/gk/comparisons/definitions`: comparison rule library.
- `POST /api/gk/comparisons/snapshots/calculate`, `GET /api/gk/comparisons/snapshots` and `PATCH /api/gk/comparisons/snapshots/:id/review`: calculate, browse and review comparison snapshots.
- `GET /api/gk/question-templates` and `POST /api/gk/question-templates`: browse and create Platform Admin question templates.
- `POST /api/gk/questions/generate-from-comparison`: create pending MCQs from an approved comparison snapshot, assigning the selected global category and optional subcategory/topic.
- `GET /api/gk/question-generation-jobs`: inspect Platform Admin generation history.
- `GET/POST /api/gk/administrative-area-profiles` and `PATCH /api/gk/administrative-area-profiles/:id/review`: hierarchical administrative areas.
- `GET/POST /api/gk/country-profiles` and `PATCH /api/gk/country-profiles/:id/review`: stable country profile data.
- `GET/POST /api/gk/country-language-relations` and `PATCH /api/gk/country-language-relations/:id/review`: source-backed historical language status.
- `GET/POST /api/gk/country-currency-relations` and `PATCH /api/gk/country-currency-relations/:id/review`: source-backed currency history.
- `GET/POST /api/gk/organization-memberships` and `PATCH /api/gk/organization-memberships/:id/review`: source-backed membership history.

## Next architecture stages

1. Extend specialized country, administrative-area, language, currency, organization, geographic, community and celestial profiles with richer validation and source review.
2. Measurement catalog and unit normalization registry.
3. Complete edit/review modals, geographic measurement normalization and source comparison, and school-facing published data pages.
4. Controlled source-backed seed batches with preview/dry-run before apply.

Do not run bulk GK seed imports until the schema and migration review is complete.


## Additional collections and current implementation status

- `gk_comparison_definitions`: implemented create/list and validated comparison configuration.
- `gk_comparison_snapshots`: implemented calculation, list and Platform Admin review. Publication rechecks every ranked entity, source fact, metric and validity window.
- `gk_question_templates`: implemented Platform Admin create and reader list endpoints.
- `gk_question_generation_jobs`: implemented generation history and audit status.

Comparison-based MCQ generation is implemented behind the Platform Admin endpoint. The Platform Admin country/organization and comparison/generation workspaces are connected to the new APIs. A school-facing read-only country reference page now consumes only published profiles and relations. Broader question formats and specialized geographic/community profiles remain future work.


## Published dependency revalidation

- Published comparison snapshots are revalidated after canonical entity, relationship, knowledge-record, geographic-profile, community-profile and question review/update mutations.
- Revalidation checks that ranked entities remain active, verified and published; source facts remain approved, verified, date-valid and traceable; and geographic profiles and their registered sources remain verified, published and active.
- The stored measurement value, normalized value/unit and measurement context are compared with current source evidence. A still-approved fact whose measurement changed invalidates its snapshot.
- An invalid snapshot is moved from `published/verified` to `draft/needs_review`; reviewer metadata is cleared. Dependent generated questions are moved to `rejected/needs_review`, using their explicit `comparisonSnapshotId` provenance and the legacy deterministic generation key fallback.
- The audit is idempotent and guarded by the current published/verified state. It does not automatically republish changed data; Platform Admin must resolve the source and review the snapshot and questions again.
- The mutation succeeds even if a background dependency audit fails; the failure is logged and Platform Admin can rerun the audit with `POST /api/gk/comparisons/audit-dependencies`.


## GK Notes revision history

- `gk_notes` remains the current published/draft note document. Each successful create or content update also writes a separate immutable `gk_note_revisions` record.
- A revision stores the note ID, monotonically increasing content version, action (`created` or `updated`), editor ID, timestamp and a snapshot of bilingual note content, ordered sections, scope and all linked reference IDs.
- A unique `(noteId, contentVersion)` index prevents duplicate versions. Revision fields and the snapshot are immutable; there is no update/delete API for revision records. The current note schema also enables optimistic concurrency so simultaneous edits cannot silently overwrite one another.
- `GET /api/gk/notes/:id/revisions` is Platform Admin only. The reader returns newest versions first and reports the current note version. School readers only receive the current published and verified note.
- Content edits still reset the current note to `draft/needs_review`; publishing/rejection state changes do not rewrite the content snapshot.


## GK Notes bidirectional discovery

- GK Notes keeps direct links to taxonomy categories, canonical entities, knowledge records, source registry records, geographic/community profiles, comparison snapshots and GK questions.
- `GET /api/gk/notes` supports backlink filters for each linked resource ID. Platform Admin can inspect all editorial states; school readers only receive published and verified notes.
- The GK question bank exposes related notes from each question. The comparison workspace exposes related notes from each ranking snapshot. Knowledge-record and master-reference workspaces also expose related notes from their linked records.
- The country reference page exposes related notes for the selected country. These entry points use the same backlink API rather than maintaining duplicate relationship collections.
