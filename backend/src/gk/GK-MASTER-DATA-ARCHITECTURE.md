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

## Knowledge record extensions

Existing knowledge records now support:

- `subjectEntityId`, `predicate` and `objectEntityId` for structured claims.
- `geographicScope` references for continent, country, administrative area and specific location.
- `measurement` with metric, original value/unit, optional normalized value/unit, method, context and reference date.

The original typed attributes and embedded sources remain supported for backward compatibility. Entity references must resolve to active canonical entities. Measurements require a metric, finite value and unit; normalized values must include their normalized unit.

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

## Next architecture stages

1. Specialized country, administrative-area, language, currency, organization, geographic and celestial profiles.
2. Measurement catalog and unit normalization registry.
3. Comparison definitions and historical ranking snapshots.
4. Question templates, generation jobs, provenance and quality checks.
5. Platform Admin tables, profile accordions, edit/review modals and school-facing published data pages.
6. Controlled source-backed seed batches with preview/dry-run before apply.

Do not run bulk GK seed imports until the schema and migration review is complete.
