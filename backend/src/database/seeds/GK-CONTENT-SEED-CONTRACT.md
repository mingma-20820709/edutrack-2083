# Independent GK content seed contract

This contract is the authoring and review standard for all future global GK content batches. It applies to NEPAL, WORLD and IQ. It is a content contract, not a database seed and does not write data.

## Canonical taxonomy

All new knowledge records and questions use the same hierarchy:

`knowledgeScope -> categoryId -> subcategoryId -> topicId`

- `categoryId`: active top-level category for the selected scope.
- `subcategoryId`: active child of that category, when the taxonomy uses one.
- `topicId`: active child of the selected subcategory, when the taxonomy uses one.
- Questions retain `subtopicId` only as a deprecated compatibility alias. New writes use `topicId`; when compatibility requires it, the backend mirrors the canonical topic into the legacy alias.
- Never put a topic ID into `subcategoryId` merely because an older client used that name.

## Knowledge record field contract

| Field | Seed rule |
|---|---|
| knowledgeScope | Required: NEPAL, WORLD or IQ. Must match the selected category tree. |
| categoryId | Required active top-level category. |
| subcategoryId | Include when the category has a subcategory level; otherwise omit. |
| topicId | Include when the subcategory has a topic level; otherwise omit. |
| recordType | Required uppercase stable type, e.g. PERSON, PLACE, EVENT, CONCEPT. |
| title | Required concise English canonical name/title. |
| titleNepali | Include only when a reliable Nepali name/translation is known and reviewed. |
| description | Include a concise factual description when it adds useful context. |
| descriptionNepali | Include only when a reliable reviewed Nepali translation exists. |
| aliases | Include verified alternate names/spellings; otherwise use an empty array. |
| attributes | Typed factual claims. Every attribute must have exactly one value representation compatible with valueType. |
| relationships | Include only when the relationship and target record are both established; otherwise use an empty array. |
| sources | At least one source is required; at least one source in the record must include a valid HTTP(S) URL or a precise locator (article, table, page or section). Add publication date when available. |
| validFrom / validUntil | Use only for facts with a meaningful validity window; end must not precede start. |
| verificationStatus | Seed as unverified. Never seed verified. |
| status | Seed as pending or draft. Never seed approved. |
| tags | Relevant normalized search/filter terms; otherwise empty array. |
| createdBy | System-managed by the importing Platform Admin; never invent a user ID. |
| verifiedAt / reviewedBy / reviewedAt | Omit on import. These are review/audit fields. |

### Typed attribute rules

- TEXT: exactly `textValue`; optionally provide reviewed `displayValue` and `displayValueNepali`.
- NUMBER: exactly `numberValue`.
- YEAR: exactly `numberValue` containing an integer year.
- DATE: exactly `dateValue`.
- DATE_RANGE: both `dateRangeStart` and `dateRangeEnd`, in chronological order.
- BOOLEAN: exactly `booleanValue`.
- RECORD_REF: exactly `recordValue`, pointing to an existing knowledge record.
- LOCATION: `locationName` is required; optional address/country and coordinates must be valid and latitude/longitude must be supplied together.
- Add `semanticType` only when it accurately describes the answer domain. Do not guess semantic types to make automatic question generation work.

## Question field contract

| Field | Seed rule |
|---|---|
| text | Required English question wording. |
| textNepali | Include only after language review. |
| type | Required supported response type. |
| options | Required and validated for choice-based types; each option has text, optional reviewed Nepali text, provenance where applicable, and isCorrect. |
| correctAnswer | Required canonical answer. For choice questions it must correspond to the marked correct option(s). |
| correctAnswerNepali | Include only when reviewed Nepali answer is available. |
| explanation | Include a short explanation grounded in the cited facts. |
| explanationNepali | Include only when reviewed Nepali explanation is available. |
| categoryId / subcategoryId / topicId | Must follow the canonical hierarchy and match the knowledge scope. |
| knowledgeRecordIds | Reference the factual records used to establish the question and answer. |
| option knowledgeRecordId | Preserve per-option provenance for fact-based distractors. |
| sourceName / sourceUrl / sourcePublishedAt | Record traceable question source details when available. If the question derives from knowledge records, retain those record references as provenance. |
| difficulty | Required in seed batches: easy, medium or hard, based on reasoning demand and learner suitability. |
| language | Required: english, nepali or bilingual; do not label content bilingual unless both language versions are present and reviewed. |
| questionFormat | TEXT or IMAGE. |
| presentationType / mediaType / mediaUrl | Must agree. IMAGE questions and non-text presentations require a real accessible asset URL and matching media type. Never use placeholder URLs. |
| validFrom / validUntil | Required only when the question depends on time-sensitive facts; dates must be ordered. |
| compatibleRoundFormats | Include only round formats the question can actually support; otherwise an empty array. |
| tags | Useful topic/difficulty/format terms; otherwise empty array. |
| seedSource | Identify the content batch/source process where supported by the persistence path. |
| verificationStatus / status | Start unverified and pending. Human verification and approval remain separate actions. |
| createdBy / reviewedBy / reviewedAt | Creator is system-managed from the authenticated importer; review fields must not be fabricated. |

## Question answer invariants

- MCQ and true/false: exactly one correct option.
- Multiple choice: at least one correct option.
- True/false: exactly two options.
- No duplicate options after Unicode normalization and whitespace/case normalization.
- Every question has a non-empty correct answer and an explanation grounded in its sources/knowledge records.
- A generated distractor must be a real, compatible fact. Never fabricate distractors.
- Nepali and bilingual variants require reviewed Nepali text for the question, correct answer and every displayed option. Do not machine-fill missing translations as if verified.
- Visual IQ items must reference actual authored/licensed image assets. A text-only placeholder does not qualify as an image question.

## Batch preview acceptance checklist

A batch is eligible for apply only after preview confirms:

1. Every category/subcategory/topic reference exists, is active and belongs to the declared scope.
2. Required fields and all applicable conditional fields are present.
3. Typed attribute values match their declared valueType and semanticType.
4. Every record has at least one traceable source URL or precise locator; every supplied URL is a valid HTTP(S) URL.
5. Relationships and knowledge-record provenance point to existing records.
6. English and Nepali duplicate checks are clean after Unicode normalization.
7. Question option counts, correct answers and explanations are internally consistent.
8. Media URL, presentationType, questionFormat and mediaType agree; assets resolve.
9. Validity windows are chronological.
10. Every new record/question remains unverified and unpublished.
11. The preview reports ready, duplicate and rejected rows separately, with a reason for every non-ready row.

## Existing-question compatibility migration

Legacy questions may have their deepest taxonomy node stored in `subtopicId`. New writes use `topicId`, while reads continue to support the legacy field. A preview-first backfill is available:

```bash
cd backend
npm run migrate:gk-question-topic -- --dry-run
```

Review the candidate count and sample question/category references before considering `--apply`. The migration only copies `subtopicId` into `topicId` where the canonical field is absent; it does not delete or rewrite the legacy field. Do not run `--apply` until the dry-run is reviewed against the actual database.

## Seed order

1. Finalize taxonomy and hierarchy compatibility.
2. Prepare and preview canonical source, entity and relationship master data; apply only after review.
3. Prepare and review knowledge-record batches linked to canonical entities and source evidence.
4. Preview/apply knowledge records in small batches.
5. Prepare questions linked to those records.
6. Preview/apply questions in small batches.
7. Verify and publish through the Platform Admin review workflow.

For comparative facts, populate `subjectEntityId`, a typed `measurement` with `measuredAt`, and the relevant `geographicScope` fields. A numeric attribute alone is not sufficient input for the comparison engine.

## Import interfaces

- Knowledge records: Platform Admin `POST /api/gk/knowledge-records/import` with `{ mode: 'preview' | 'apply', items: [...] }`.
- Questions: Platform Admin `POST /api/gk/questions/import` with `{ mode: 'preview' | 'apply', items: [...] }`.
- Both imports are limited to 100 rows per batch, detect normalized duplicates, validate taxonomy/provenance and support a no-write preview. Both persist a `seedSource` batch identifier for traceability.
- Question imports require explicit difficulty, language, questionFormat and presentationType, plus an evidence-based explanation. Nepali/bilingual rows must include reviewed Nepali question, answer, explanation and every displayed option.
- Question imports are always persisted as pending and unverified. Knowledge-record imports are also persisted as pending and unverified.

No production content batch should be applied before its preview has been inspected and approved.
