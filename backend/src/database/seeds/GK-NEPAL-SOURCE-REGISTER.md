# Independent GK — Nepal source register (initial batch)

This is a source-selection register, not imported content. Each fact still needs an individually reviewed knowledge record with a precise locator and applicable date. Do not treat the existence of a URL as automatic verification.

## Primary and authoritative references

| Source | URL | Best use | Handling notes |
|---|---|---|---|
| Nepal Law Commission — Constitution of Nepal | https://lawcommission.gov.np/content/13437/nepal-s-constitution/ | Constitutional provisions, national symbols, state structure, official language, schedules and legal definitions | Prefer the current consolidated Constitution; record amendment/version context and article/schedule locator. |
| Ministry of Foreign Affairs — promulgation press release | https://mofa.gov.np/content/272/press-release-on-promulgation-of-constitution/ | Historical context and date of promulgation (20 September 2015) | Use for the promulgation event, not as the sole source for current constitutional text. |
| National Statistics Office — National Population and Housing Census 2021, National Report | https://censusnepal.cbs.gov.np/results/files/result-folder/National%20Report_English.pdf | National and provincial population statistics from the 2021 census | Treat figures as a dated census snapshot; include census day (25 November 2021), table/page locator, and never label as current population. |
| UNESCO World Heritage Centre — Sagarmatha National Park | https://whc.unesco.org/en/list/120/ | World Heritage inscription, site description, area and outstanding universal value | Use UNESCO's official site record; keep inscription year and area attached to the fact. |
| Nepal Tourism Board — National Parks of Nepal | https://ntb.gov.np/national-parks-of-nepal | Tourism-facing park profiles, location, ecological highlights and visitor information | Useful supporting source; visitor fees, access and operational information can change and need a checked date. |
| Nepal Tourism Board — Sagarmatha National Park | https://ntb.gov.np/sagarmatha-national-park | Park location, attractions, wildlife and visitor context | Prefer UNESCO or government conservation sources for legal designation and protected-area facts. |

| Nepal Law Commission — Constitution of Nepal (second amendment) | https://lawcommission.gov.np/content/13437/nepal-s-constitution/ | Current consolidated constitutional text; state structure and national symbols | Cite exact article/schedule and retain amendment/version context. |
| National Statistics Office — Population Composition of Nepal (NPHC 2021) | https://censusnepal.cbs.gov.np/results/files/result-folder/Final_Population_compostion_12_2.pdf | National and provincial population values, growth and density | Table 3.1 for national census totals; Table 3.3 (printed page 24) for provincial values. Census reference date: 25 November 2021. |
| Sagarmatha National Park Office — Establishment | https://www.snp.gov.np/establishment | Establishment date, national park context and local description | Government park-office source. Its stated area differs from UNESCO's World Heritage property area; do not combine or publish an area claim until the scope difference is reconciled. |

## Research findings requiring careful authoring

- Constitution Article 56(1) identifies three levels: Federation, State and Local level. Use the current Nepal Law Commission consolidated Constitution and cite Article 56(1), not a secondary summary.
- The National Statistics Office's 2021 census report gives Nepal's census-day population as 29,164,578 on 25 November 2021. This is a dated census fact, not a current population estimate.
- Population Composition of Nepal, Table 3.3 (printed page 24), reports 2021 provincial populations: Koshi 4,961,412; Madhesh 6,114,600; Bagmati 6,116,866; Gandaki 2,466,427; Lumbini 5,122,078; Karnali 1,688,412; Sudurpaschim 2,694,783. The values sum to the national total 29,164,578.
- UNESCO lists Sagarmatha National Park as inscribed in 1979 with a World Heritage property area of 124,400 ha. The Sagarmatha National Park Office describes the park as 1,148 km² (114,800 ha). These may describe different mapped scopes or reflect source differences. Do not create a single generic "park area" fact until the boundary/scope is reconciled; if both are later retained, label the semantic scope explicitly (World Heritage property vs national park administrative area) and cite each source separately.

## Initial taxonomy mapping for batch 01

Use the existing taxonomy slugs below when authoring records. These are intended mappings; resolve the actual category ObjectIds from the seeded taxonomy at import/seed time rather than hard-coding IDs.

| Fact group | Category slug | Subcategory slug |
|---|---|---|
| Constitution and state structure | `nepal-governance` | `constitution` |
| National census population | `nepal-geography` | `provinces-districts` |
| Provincial census population | `nepal-geography` | `provinces-districts` |
| Sagarmatha National Park | `nepal-geography` | `national-parks-conservation` |
| UNESCO World Heritage inscription | `nepal-culture-heritage` | `unesco-heritage-nepal` |

The taxonomy currently permits a subcategory without a topic. Do not invent topic nodes solely to satisfy a question-bank hierarchy; add a topic only when it represents a real, useful content grouping.

## Master data batch 01 — seed prepared, not applied

`backend/src/database/seeds/gk-nepal-master-data.seed.ts` now prepares five source-registry records, nine canonical entities (Nepal, seven provinces and Sagarmatha National Park), and eight sourced relationships (seven province-to-Nepal memberships and the park's location in Nepal). All new entities and relationships remain pending/unverified. Run `npm run seed:gk-nepal-master-data -- --dry-run` from `backend` first. This is the prerequisite for the fact batch's canonical entity references; do not apply until its preview is reviewed.

## Batch 01 — seed prepared, not applied

The first structured seed is implemented at `backend/src/database/seeds/gk-nepal-facts.seed.ts` with the command `npm run seed:gk-nepal-facts -- --dry-run` (run from `backend`). It prepares 11 candidate records: Article 56(1) state structure; national census population; seven provincial census population records; Sagarmatha National Park establishment date; and UNESCO inscription year. The script resolves taxonomy by stable slugs and canonical entities by stable entity codes, checks for existing records by category/type/title, inserts only missing records, and leaves every inserted row `pending` and `unverified`. National and provincial population facts now carry `subjectEntityId`, a dated `POPULATION` measurement and (for provinces) Nepal geographic scope so they can feed a later reviewed country-scope comparison. It does not update or delete existing records and does not generate questions.

The script has not been run against a database. Review its dry-run output and the evidence before any `--apply` run. The disputed park-area value is intentionally excluded.

## Remaining candidate knowledge records

Potential follow-up candidates, requiring separate source and wording review:

1. Constitution of Nepal — promulgation and commencement dates, retaining the exact distinction between them.
2. National symbols of Nepal — each symbol as its own attribute/fact, with Article 9 locator.
3. Sagarmatha National Park — location and major natural/cultural attributes, with UNESCO/government source provenance.

## Authoring rules for this register

- Keep a source locator such as article number, schedule, table number, page, or section.
- Separate permanent legal facts from dated statistical snapshots and changeable visitor information.
- For census facts, include the reference date and source publication date when known.
- Do not turn a current web page into a source for claims it does not explicitly support.
- Do not invent Nepali wording for a source title or attribute. Add reviewed Nepali fields only after language review.
- Each question must be linked to the knowledge record(s) supporting its correct answer; distractors need their own factual provenance where the question format uses sourced distractors.
- All imported rows remain unverified and pending until the Platform Admin reviews the evidence.
