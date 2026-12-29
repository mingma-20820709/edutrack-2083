# Independent Public GK — Product and Technical Blueprint

## 1. Purpose

Independent Public GK is a reusable, centrally governed knowledge and question platform inside EduTrack. It is independent of the CDC academic curriculum and has two primary use cases:

1. **School GK growth and competitions** — school-wide, inter-school, house, class/level, ECA and coordinator-led activities.
2. **Individual GK learning and exam preparation** — self-practice, topic practice, mock tests and preparation for government-service and other competitive examinations.

This work is developed on `feat/independent-public-gk`. It must not change or destabilize the period-wise quiz feature branch.

## 2. Core product principles

- Separate Independent Public GK from the Academic Question Bank.
- Organize public knowledge into two top-level scopes: **Nepal GK** and **World GK**.
- Store verified knowledge records (facts/entities/events and relationships) separately from questions.
- Support both manually authored questions and automatically generated questions.
- Admins govern the shared public bank. School roles can assemble and use approved public questions according to their permissions.
- Keep generated questions traceable to source knowledge records and references.
- MCQ options must be semantically compatible with the requested answer type, not merely the same primitive data type.
- Do not publish automatically generated questions without validation and the configured approval policy.
- Support English and Nepali content, including Nepali calendar dates where dates are displayed to users.

## 3. Master taxonomy

### A. Nepal GK

1. Nepal History
   - Ancient Nepal; Medieval Nepal; Modern Nepal; Political History; Kings and Dynasties; Prime Ministers and Governments; Historical Events and Movements; Treaties and Agreements; Historical Dates and Timelines.
2. Nepal Geography
   - Provinces and Districts; Rivers and Lakes; Mountains and Himalayas; National Parks and Conservation Areas; Cities and Headquarters; Geographical Features; Climate and Natural Resources; Borders and Locations.
3. Constitution and Governance
   - Constitution; Fundamental Rights and Duties; Federal, Provincial and Local Government; Parliament and Judiciary; Constitutional Bodies; Elections and Political System.
4. Nepal Science and Technology
   - Scientists and Inventors; Discoveries; Nepalese Innovations; Astronomy; Information Technology; Research and Institutions.
5. Nepal Economy
   - Agriculture; Industries and Trade; Banking and Finance; National Budget; Economic Indicators; Natural Resources; Tourism Economy.
6. Nepal Culture and Heritage
   - World Heritage Sites of Nepal; Temples and Monuments; Festivals and Traditions; Ethnic Cultures; Languages and Scripts; Music and Dance; Religious Heritage; Arts and Architecture.
7. Nepal Literature and Personalities
   - Writers and Poets; Books and Publications; Historical Personalities; National Leaders; Artists and Musicians; Social Reformers; Awards and Honours.
8. Nepal Sports
   - Cricket; Football; Volleyball; National Games; Athletes and Players; Tournaments; Records and Achievements.
9. Nepal Environment and Biodiversity
   - Flora and Fauna; Endangered Species; National Parks; Climate and Environment; Conservation; Natural Disasters.
10. Nepal Current Affairs
    - National Events; Government Appointments; Awards and Honours; National Sports News; Science and Technology; Policies and Programmes; Important Days.

### B. World GK

1. World History
   - Ancient Civilizations; Medieval History; Modern World History; World Wars; Revolutions and Movements; Historical Leaders; Historical Events and Dates; Treaties and Agreements.
2. World Geography
   - Continents and Oceans; Countries and Capitals; Rivers and Lakes; Mountains and Deserts; Islands and Peninsulas; Seas and Straits; Climate and Natural Resources; Borders and Locations.
3. World Politics and Governance
   - Political Systems; Constitutions and Democracy; World Leaders; International Relations; United Nations; International Organisations; Treaties and Diplomacy.
4. World Science and Technology
   - Physics and Chemistry; Biology and Medicine; Astronomy and Space; Scientists and Inventors; Inventions and Discoveries; Artificial Intelligence; Robotics and Technology.
5. World Economy and Business
   - World Economy; Currencies; Banking and Finance; International Trade; Multinational Companies; Economic Organisations; Business Personalities.
6. World Culture and Heritage
   - World Heritage Sites; Ancient Monuments; Religions and Traditions; Languages and Scripts; Music and Dance; Art and Architecture; Cultural Festivals.
7. World Literature and Personalities
   - Authors and Poets; Books and Publications; Famous Personalities; Nobel Laureates; Artists and Musicians; Social Reformers; Awards and Honours.
8. World Sports
   - Football; Cricket; Basketball; Olympics; Athletics; Tennis; Other Sports; World Records and Tournaments.
9. World Environment and Nature
   - Biodiversity; Endangered Species; National Parks; Climate Change; Pollution; Natural Disasters; Conservation.
10. World Current Affairs
    - International Events; World Politics; Global Appointments; Awards and Honours; Sports News; Science and Technology News; Summits and Conferences.

Categories, subcategories and topics must be data-managed, not hardcoded into application logic. Administrators can add, rename, reorder, merge, deactivate and localize taxonomy nodes while preserving references.

## 4. Knowledge-first data model

### 4.1 Knowledge records

Suggested collection: `gk_knowledge_records`.

A record represents a fact-bearing entity or event, not a question. Examples include a historical event, person, district, river, mountain, country, organisation, invention, book, tournament or award.

Core fields:

- `scope`: `NEPAL` or `WORLD`
- `categoryId`, `subcategoryId`, optional `topicId`
- `recordType`: extensible type such as `HISTORICAL_EVENT`, `PERSON`, `DISTRICT`, `RIVER`, `MOUNTAIN`, `COUNTRY`, `ORGANISATION`, `DISCOVERY`, `SPORTS_EVENT`
- `title`, `description`, aliases and localized labels
- typed attributes and relationships
- valid-time information where facts change over time
- source references, source excerpts/locator, confidence and verification status
- tags, status, created/updated metadata and audit trail

Do not model every fact as an untyped key/value string. Use validated attribute definitions and typed values (string, number, date, date range, entity reference, location, etc.). Relationships should be explicit and time-aware where needed.

Example historical event attributes: event date, year, location, ruler/king, prime minister, participants, predecessor/successor events, historical period. A historical office-holder association should include its role and effective dates so a builder does not infer a person merely from an overlapping year.

### 4.2 Answer type registry

Suggested collection: `gk_answer_types`.

Examples: `DATE`, `YEAR`, `PERSON`, `DISTRICT`, `PROVINCE`, `COUNTRY`, `CITY`, `PLACE`, `RIVER`, `MOUNTAIN`, `ORGANISATION`, `EVENT`, `BOOK`, `LANGUAGE`, `NUMBER`, `CURRENCY`, `DURATION`, `TEXT`.

Each answer type defines display/normalization rules, allowed reference record types, localized labels and validation behavior. Date, year and date-range are distinct answer types.

### 4.3 Questions

Suggested collection: `gk_questions`.

Core fields:

- scope and taxonomy references
- question text and localized versions
- question format: MCQ, true/false, short answer and future formats
- `answerType`
- correct answer as a typed value and optional knowledge-record reference
- linked source knowledge record IDs
- explanation and source references
- difficulty, language, tags
- authoring mode: manual or automatic
- review status and version
- usage eligibility / publication status

### 4.4 Options

Options may be embedded in a question or stored separately if later scale and reuse justify it. Each option should contain a typed value, optional reference-record ID, display labels and correctness. Enforce exactly one correct option for single-answer MCQ.

## 5. Smart question builder and distractor generation

The builder workflow:

1. Choose Nepal GK or World GK.
2. Choose category, subcategory and optional topic.
3. Choose a knowledge record or a record set.
4. Choose the question target/answer type (e.g. event date, year, king, prime minister, location).
5. Choose format, language, difficulty and quantity.
6. Generate question wording from an approved template or author manually.
7. Resolve the correct answer from the selected record and relationship.
8. Generate distractors from approved, compatible records.
9. Validate options and factual references.
10. Preview, edit, save as draft and submit for approval.

### Distractor rules

- Same answer type is necessary but not sufficient.
- Prefer same scope, category/subcategory and topic.
- Historical date questions should draw distractors from dates of other verified events in the relevant historical domain, not arbitrary calendar dates.
- District questions should draw from the canonical district registry; optionally constrain distractors to the same province or a similar region.
- Person questions should use records of the same role or comparable context where possible.
- Do not use an option if its fact is uncertain, ambiguous, duplicated after normalization or temporally incompatible.
- Ensure exactly one correct option and shuffle positions.
- If there are not enough good distractors, do not fabricate them. Ask for more approved source records or allow a reviewer to supply distractors.
- Generated question and options retain provenance to the source records used.

## 6. Roles, permissions and workflows

### Platform GK administrator

- Manage global taxonomy, answer types, reference datasets and shared knowledge records.
- Create/import/edit questions manually or generate them automatically.
- Review and approve/reject questions and knowledge records.
- Publish, archive, version and retire content.
- Configure which public collections are available to schools and individual practice.
- Review audit history and source quality.

### School admin

- Browse and use approved public GK content.
- Configure school-level GK practice/competition access and local question collections.
- Assign school staff permissions.
- Propose school-relevant additions if enabled; proposals do not silently modify the global bank.

### ECA coordinator

- Build and manage GK competition question sets.
- Select manually or request automatic selection from approved public questions.
- Configure event/competition-specific topic, difficulty, language and question count within permissions.
- Preview and review the final set before publishing.

### Level-wise coordinator

- Prepare question sets for assigned levels/classes.
- Filter by scope, topic, difficulty and intended level.
- Use approved public questions and create event-specific selections.
- Cannot edit global factual records unless separately granted permission.

### Quiz organizer / quiz host

- Assemble rounds and question sets for assigned competitions.
- Manually select questions or use automatic selection.
- Review questions and options before they enter a live quiz.
- Cannot approve or alter the canonical public source record by default.

### Teacher / student / individual learner

- Access permitted practice, mock tests, topic practice and learning history.
- Student/learner attempts never modify the public question bank.

### Key distinction

**Selecting questions for a quiz is not the same as editing the public bank.** Organizers and coordinators select from approved public content. They can optionally create private event-specific copies/overrides with provenance, but the canonical public record remains governed centrally.

## 7. Selection modes

Support both:

- **Manual selection:** search/filter approved questions, preview each, add to a collection or round, and reorder.
- **Automatic selection:** specify scope, taxonomy, answer type/format, difficulty distribution, language, question count, exclusions and duplicate policy. The engine returns a preview for organizer approval.

Automatic selection must support balanced distribution and avoid repeating the same knowledge record or near-duplicate question within a set unless explicitly requested.

## 8. Public GK growth and individual exam preparation

### School growth

- School-wide GK practice and question-of-the-day.
- Class/level-wise practice and competitions.
- House-wise and inter-house competitions.
- ECA-managed quizzes and inter-school events.
- Progress reports by category, topic and difficulty.
- Reusable question collections and round templates.

### Individual preparation

- Open practice by Nepal GK / World GK / category / topic.
- Timed practice and mock tests.
- Government-service and competitive-exam-oriented practice sets.
- Difficulty progression and weak-topic recommendations.
- Attempt history, explanations, bookmarks and revision.
- Exam-specific collections can reference the public bank without duplicating canonical questions.

Exam-specific syllabus mappings and mock-test blueprints should be configurable separately; do not make the public GK taxonomy dependent on one exam syllabus.

## 9. Current affairs and temporal correctness

Current-affairs records need event date, source publication date, jurisdiction, validity/review date and status. Facts that can change (office holders, rankings, records, organisational membership) must be versioned or time-bounded. Old questions should be reviewed, updated or archived rather than silently treated as current.

All user-facing dates should support Nepali Bikram Sambat display where appropriate, while storing normalized dates consistently in the backend. Preserve timezone-safe date-only semantics.

## 10. Proposed implementation phases

1. Inspect existing repository modules, auth roles, question-bank models and quiz selection endpoints.
2. Design taxonomy and answer-type schemas with indexes and migrations/seeds.
3. Implement knowledge-record CRUD, validation, source references and approval.
4. Implement question CRUD and manual MCQ option validation.
5. Implement knowledge-driven question templates and distractor generation.
6. Implement public bank browsing/search and role-based selection workflows.
7. Integrate manual/automatic public GK selection into quiz rounds without coupling it to period-wise academic scope.
8. Implement individual practice and mock-test experiences.
9. Add import/export, analytics, deduplication, audit and comprehensive tests.

## 11. Non-goals for the first milestone

- Do not bulk-seed unverified historical facts.
- Do not auto-publish generated questions without review.
- Do not merge Independent GK into the Academic Question Bank.
- Do not let event organizers edit global source facts by default.
- Do not assume every answer type has enough valid distractors.
- Do not start by creating thousands of question strings before the knowledge schema and provenance rules are stable.

## 12. First milestone acceptance criteria

The foundation is ready when:

- Nepal GK and World GK taxonomy can be managed independently.
- A verified knowledge record can be created, edited, reviewed and linked to taxonomy.
- Typed attributes and entity relationships validate correctly.
- A manual question can reference one or more knowledge records.
- MCQ validation enforces one correct answer and compatible option types.
- Role permissions distinguish global administration from school/event selection.
- Tests cover access control, data validation, provenance, duplicate options and temporal relationships.
