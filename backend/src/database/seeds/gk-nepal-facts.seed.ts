import mongoose, { Types } from 'mongoose';
import { GkKnowledgeRecordSchema } from '../../gk/schemas/gk-knowledge-record.schema.js';

type Scope = 'NEPAL';
type Attribute = {
  key: string;
  valueType: 'TEXT' | 'NUMBER' | 'DATE' | 'YEAR';
  semanticType?: 'TEXT' | 'NUMBER' | 'DATE' | 'YEAR' | 'PROVINCE';
  textValue?: string;
  numberValue?: number;
  dateValue?: Date;
};
type Fact = {
  knowledgeScope: Scope;
  categorySlug: string;
  subcategorySlug: string;
  recordType: string;
  title: string;
  description: string;
  attributes: Attribute[];
  source: { name: string; url: string; publishedAt?: Date; locator: string };
  tags: string[];
  entityCode?: string;
  predicate?: string;
  geographicScopeCountryEntityCode?: string;
  measurement?: { metric: string; value: number; unit: string; normalizedValue: number; normalizedUnit: string; measurementContext: string; measuredAt: Date };
};

// First curated Nepal batch. These are candidate facts only: every record is
// deliberately inserted as pending/unverified for Platform Admin review.
const BATCH = 'nepal-facts-batch-01';
const facts: Fact[] = [
  {
    knowledgeScope: 'NEPAL', categorySlug: 'nepal-governance', subcategorySlug: 'constitution',
    recordType: 'CONSTITUTIONAL_PROVISION',
    entityCode: 'NPL', predicate: 'HAS_GOVERNMENT_STRUCTURE',
    title: 'Constitution of Nepal: three levels of government (Article 56(1))',
    description: 'Article 56(1) describes the state structure of Nepal as the Federation, State and Local level.',
    attributes: [
      { key: 'GOVERNMENT_LEVELS', valueType: 'TEXT', semanticType: 'TEXT', textValue: 'Federation, State and Local level' },
      { key: 'NUMBER_OF_LEVELS', valueType: 'NUMBER', semanticType: 'NUMBER', numberValue: 3 },
    ],
    source: { name: 'Nepal Law Commission — Constitution of Nepal', url: 'https://lawcommission.gov.np/content/13437/nepal-s-constitution/', locator: 'Article 56(1)' },
    tags: ['constitution', 'federalism', 'government-structure'],
  },
  {
    knowledgeScope: 'NEPAL', categorySlug: 'nepal-geography', subcategorySlug: 'provinces-districts',
    recordType: 'CENSUS_STATISTIC',
    entityCode: 'NPL', predicate: 'HAS_POPULATION',
    measurement: { metric: 'POPULATION', value: 29164578, unit: 'people', normalizedValue: 29164578, normalizedUnit: 'people', measurementContext: 'National census count; Nepal NPHC 2021; census day 25 November 2021', measuredAt: new Date('2021-11-25T00:00:00.000Z') },
    title: 'Nepal population in the 2021 National Population and Housing Census',
    description: 'The National Statistics Office reports a total population of 29,164,578 on the census day in 2021.',
    attributes: [
      { key: 'POPULATION', valueType: 'NUMBER', semanticType: 'NUMBER', numberValue: 29164578 },
      { key: 'CENSUS_DAY', valueType: 'DATE', semanticType: 'DATE', dateValue: new Date('2021-11-25T00:00:00.000Z') },
    ],
    source: { name: 'National Statistics Office — National Population and Housing Census 2021, National Report', url: 'https://censusnepal.cbs.gov.np/results/files/result-folder/National%20Report_English.pdf', locator: 'National Report, Table 3.1; national population total; census day 25 November 2021' },
    tags: ['census', 'population', '2021'],
  },
  ...[
    ['Koshi', 4961412, 'NPL-P1'],
    ['Madhesh', 6114600, 'NPL-P2'],
    ['Bagmati', 6116866, 'NPL-P3'],
    ['Gandaki', 2466427, 'NPL-P4'],
    ['Lumbini', 5122078, 'NPL-P5'],
    ['Karnali', 1688412, 'NPL-P6'],
    ['Sudurpaschim', 2694783, 'NPL-P7'],
  ].map(([province, population, entityCode]) => ({
    knowledgeScope: 'NEPAL' as const,
    categorySlug: 'nepal-geography',
    subcategorySlug: 'provinces-districts',
    recordType: 'PROVINCE_CENSUS_STATISTIC',
    entityCode: entityCode as string, predicate: 'HAS_POPULATION', geographicScopeCountryEntityCode: 'NPL',
    measurement: { metric: 'POPULATION', value: population as number, unit: 'people', normalizedValue: population as number, normalizedUnit: 'people', measurementContext: 'Provincial census count; Nepal NPHC 2021; census day 25 November 2021; Table 3.3', measuredAt: new Date('2021-11-25T00:00:00.000Z') },
    title: `${province} Province population (2021 census)`,
    description: `Population of ${province} Province reported in the 2021 National Population and Housing Census.`,
    attributes: [
      { key: 'PROVINCE', valueType: 'TEXT' as const, semanticType: 'PROVINCE' as const, textValue: province as string },
      { key: 'POPULATION', valueType: 'NUMBER' as const, semanticType: 'NUMBER' as const, numberValue: population as number },
      { key: 'CENSUS_DAY', valueType: 'DATE' as const, semanticType: 'DATE' as const, dateValue: new Date('2021-11-25T00:00:00.000Z') },
    ],
    source: {
      name: 'National Statistics Office — Population Composition of Nepal',
      url: 'https://censusnepal.cbs.gov.np/results/files/result-folder/Final_Population_compostion_12_2.pdf',
      locator: 'Table 3.3, provincial population, 2021 census',
    },
    tags: ['census', 'population', 'province', '2021'],
  })),
  {
    knowledgeScope: 'NEPAL', categorySlug: 'nepal-geography', subcategorySlug: 'national-parks-conservation',
    recordType: 'NATIONAL_PARK',
    entityCode: 'NPL-NP-SAGARMATHA', predicate: 'ESTABLISHED_ON',
    title: 'Sagarmatha National Park establishment date',
    description: 'The Sagarmatha National Park Office records the park establishment date as 19 July 1976.',
    attributes: [
      { key: 'ESTABLISHED_DATE', valueType: 'DATE', semanticType: 'DATE', dateValue: new Date('1976-07-19T00:00:00.000Z') },
    ],
    source: { name: 'Sagarmatha National Park Office — Establishment', url: 'https://www.snp.gov.np/establishment', locator: 'Establishment date stated on the official park page' },
    tags: ['national-park', 'sagarmatha', 'establishment'],
  },
  {
    knowledgeScope: 'NEPAL', categorySlug: 'nepal-culture-heritage', subcategorySlug: 'unesco-heritage-nepal',
    recordType: 'WORLD_HERITAGE_PROPERTY',
    entityCode: 'NPL-NP-SAGARMATHA', predicate: 'INSCRIBED_ON_YEAR',
    title: 'Sagarmatha National Park UNESCO inscription year',
    description: 'UNESCO lists Sagarmatha National Park as inscribed on the World Heritage List in 1979.',
    attributes: [
      { key: 'INSCRIPTION_YEAR', valueType: 'YEAR', semanticType: 'YEAR', numberValue: 1979 },
    ],
    source: { name: 'UNESCO World Heritage Centre — Sagarmatha National Park', url: 'https://whc.unesco.org/en/list/120/', locator: 'World Heritage List entry; date of inscription' },
    tags: ['unesco', 'world-heritage', 'sagarmatha'],
  },
];

function parseMode(): '--dry-run' | '--apply' {
  const args = process.argv.slice(2);
  if (args.length !== 1 || !['--dry-run', '--apply'].includes(args[0])) {
    throw new Error('Usage: npm run seed:gk-nepal-facts -- --dry-run | --apply');
  }
  return args[0] as '--dry-run' | '--apply';
}

function normalize(value: string): string {
  return value.normalize('NFKC').trim().replace(/\s+/g, ' ').toLocaleLowerCase();
}

if (normalize('  A\t B\nC  ') !== 'a b c') {
  throw new Error('Fact identity normalization failed its whitespace self-check.');
}

function validateFactBatch() {
  const identities = new Set<string>();
  for (const fact of facts) {
    const identity = [fact.knowledgeScope, fact.categorySlug, fact.recordType, normalize(fact.title)].join('|');
    if (identities.has(identity)) throw new Error(`Duplicate fact identity in seed definition: ${fact.title}`);
    identities.add(identity);
    if (!fact.source.name.trim() || !fact.source.url.startsWith('https://') || !fact.source.locator.trim()) {
      throw new Error(`Fact is missing traceable source provenance: ${fact.title}`);
    }
    if (!fact.attributes.length) throw new Error(`Fact has no typed attributes: ${fact.title}`);
  }

  const national = facts.find((fact) => fact.recordType === 'CENSUS_STATISTIC');
  const provincial = facts.filter((fact) => fact.recordType === 'PROVINCE_CENSUS_STATISTIC');
  const nationalPopulation = national?.attributes.find((item) => item.key === 'POPULATION')?.numberValue;
  const provincialPopulation = provincial.reduce((sum, fact) =>
    sum + (fact.attributes.find((item) => item.key === 'POPULATION')?.numberValue ?? 0), 0);
  if (provincial.length !== 7 || nationalPopulation !== 29164578 || provincialPopulation !== nationalPopulation) {
    throw new Error(`Census integrity check failed: provinces=${provincial.length}, national=${nationalPopulation}, provincial sum=${provincialPopulation}`);
  }
  return { uniqueFacts: identities.size, traceableSources: true, provinceCount: provincial.length, provincialPopulationMatchesNational: true };
}

async function main() {
  const batchAudit = validateFactBatch();
  const mode = parseMode();
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is not configured.');
  await mongoose.connect(process.env.MONGODB_URI);
  const db = mongoose.connection.db;
  if (!db) throw new Error('Database connection was not established.');

  const categories = db.collection('gk_categories');
  const records = db.collection('gk_knowledge_records');
  const knowledgeModel = mongoose.model('GkKnowledgeRecord', GkKnowledgeRecordSchema);
  const requiredSlugs = [...new Set(facts.flatMap((fact) => [fact.categorySlug, fact.subcategorySlug]))];
  const taxonomyRows = await categories.find({
    scope: 'global',
    slug: { $in: requiredSlugs },
    isActive: true,
  }, { projection: { _id: 1, slug: 1, parentId: 1, knowledgeScope: 1 } }).toArray();
  const taxonomyBySlug = new Map(taxonomyRows.map((row) => [row.slug, row]));
  const unresolved: string[] = [];
  for (const fact of facts) {
    const category = taxonomyBySlug.get(fact.categorySlug);
    const subcategory = taxonomyBySlug.get(fact.subcategorySlug);
    if (!category || category.parentId !== null || category.knowledgeScope !== fact.knowledgeScope) {
      unresolved.push(`root:${fact.categorySlug}`);
    }
    if (!subcategory || !category || String(subcategory.parentId) !== String(category._id) ||
        subcategory.knowledgeScope !== fact.knowledgeScope) {
      unresolved.push(`subcategory:${fact.subcategorySlug} (parent must be ${fact.categorySlug})`);
    }
  }
  if (unresolved.length) {
    throw new Error(`Taxonomy resolution failed; run/review the taxonomy seed first: ${[...new Set(unresolved)].join(', ')}`);
  }

  const requiredEntityCodes = [...new Set(facts.flatMap((fact) => [fact.entityCode, fact.geographicScopeCountryEntityCode].filter((value): value is string => Boolean(value))))];
  const entityRows = await db.collection('gk_entities').find({ entityCode: { $in: requiredEntityCodes } }, { projection: { _id: 1, entityCode: 1 } }).toArray();
  const entityByCode = new Map(entityRows.map((entity) => [entity.entityCode, entity]));
  const missingEntities = requiredEntityCodes.filter((code) => !entityByCode.has(code));
  if (missingEntities.length) {
    throw new Error(`Canonical entities are missing: ${missingEntities.join(', ')}. Run and review the Nepal master-data seed first.`);
  }

  const categoryIds = [...new Set(facts.map((fact) => String(taxonomyBySlug.get(fact.categorySlug)!._id)))].map((id) => new Types.ObjectId(id));
  const existing = await records.find({
    scope: 'global',
    categoryId: { $in: categoryIds },
    knowledgeScope: 'NEPAL',
  }, { projection: { categoryId: 1, recordType: 1, title: 1, _id: 1 } }).toArray();
  const existingKeys = new Set(existing.map((row) =>
    [String(row.categoryId), String(row.recordType).toUpperCase(), normalize(String(row.title))].join('|')));

  const planned = facts.map((fact) => {
    const category = taxonomyBySlug.get(fact.categorySlug)!;
    const subcategory = taxonomyBySlug.get(fact.subcategorySlug)!;
    const key = [String(category._id), fact.recordType, normalize(fact.title)].join('|');
    return { fact, category, subcategory, entity: fact.entityCode ? entityByCode.get(fact.entityCode) : undefined, countryEntity: fact.geographicScopeCountryEntityCode ? entityByCode.get(fact.geographicScopeCountryEntityCode) : undefined, duplicate: existingKeys.has(key) };
  });
  const ready = planned.filter((item) => !item.duplicate);
  const now = new Date();
  console.log(JSON.stringify({
    mode: mode === '--apply' ? 'apply' : 'dry-run',
    batch: BATCH,
    batchAudit,
    taxonomy: { resolvedSlugs: requiredSlugs.length, unresolved: 0 },
    totalFacts: facts.length,
    readyToInsert: ready.length,
    existingDuplicates: planned.length - ready.length,
    canonicalEntities: { resolved: requiredEntityCodes.length, unresolved: 0 },
    records: planned.map(({ fact, duplicate }) => ({ title: fact.title, category: fact.categorySlug, subcategory: fact.subcategorySlug, entityCode: fact.entityCode, comparableMetric: fact.measurement?.metric, outcome: duplicate ? 'skip-existing-batch-record' : 'ready' })),
    safety: 'No existing records are updated or deleted. All inserted records are pending and unverified. No questions are generated.',
  }, null, 2));

  if (mode === '--apply' && ready.length) {
    const documents = ready.map(({ fact, category, subcategory, entity, countryEntity }) => ({
      scope: 'global',
      knowledgeScope: fact.knowledgeScope,
      categoryId: category._id,
      subcategoryId: subcategory._id,
      ...(entity ? { subjectEntityId: entity._id } : {}),
      ...(fact.predicate ? { predicate: fact.predicate } : {}),
      ...(fact.measurement ? { measurement: fact.measurement } : {}),
      ...(countryEntity ? { geographicScope: { countryEntityId: countryEntity._id } } : {}),
      recordType: fact.recordType,
      title: fact.title,
      description: fact.description,
      aliases: [],
      attributes: fact.attributes,
      relationships: [],
      sources: [fact.source],
      verificationStatus: 'unverified',
      status: 'pending',
      tags: fact.tags,
      seedSource: BATCH,
      createdAt: now,
      updatedAt: now,
    }));
    const result = await knowledgeModel.insertMany(documents, { ordered: true });
    console.log(`Inserted ${result.length} pending/unverified Nepal knowledge records.`);
  } else if (mode === '--apply') {
    console.log('No new records to insert; batch is already present.');
  } else {
    console.log('Dry-run only. No database writes were made.');
  }
}

main().catch((error: unknown) => {
  console.error('GK Nepal facts seed failed:', error instanceof Error ? error.message : error);
  process.exitCode = 1;
}).finally(async () => {
  await mongoose.disconnect();
});
