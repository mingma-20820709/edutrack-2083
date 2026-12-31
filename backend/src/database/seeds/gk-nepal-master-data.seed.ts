import mongoose, { Types } from 'mongoose';

type SeedSource = {
  sourceCode: string; title: string; publisher: string; sourceType: string;
  url: string; reliabilityLevel: 'PRIMARY' | 'SECONDARY' | 'TERTIARY';
  locator: { detail: string; table?: string; section?: string };
};
type SeedEntity = {
  entityCode: string; slug: string; entityType: string; knowledgeScope: 'NEPAL';
  names: { primary: string; english: string; nepali?: string; aliases?: string[] };
  description: string; sourceCodes: string[];
};
type SeedRelationship = { fromCode: string; relationshipType: string; toCode: string; sourceCodes: string[]; properties?: Record<string, unknown> };
type SeedAdministrativeProfile = { areaCode: string; countryCode: string; parentCode: string; administrativeLevel: 'PROVINCE'; officialCode: string; sourceCodes: string[] };

const BATCH = 'nepal-master-data-batch-01';
const sources: SeedSource[] = [
  {
    sourceCode: 'NEPAL_LAW_COMMISSION_CONSTITUTION',
    title: 'Constitution of Nepal',
    publisher: 'Nepal Law Commission',
    sourceType: 'GOVERNMENT_PUBLICATION',
    url: 'https://lawcommission.gov.np/content/13437/nepal-s-constitution/',
    reliabilityLevel: 'PRIMARY',
    locator: { detail: 'Current consolidated Constitution of Nepal; Article 56(1)' },
  },
  {
    sourceCode: 'NSO_NPHC_2021_NATIONAL_REPORT',
    title: 'National Population and Housing Census 2021 — National Report',
    publisher: 'National Statistics Office',
    sourceType: 'CENSUS',
    url: 'https://censusnepal.cbs.gov.np/results/files/result-folder/National%20Report_English.pdf',
    reliabilityLevel: 'PRIMARY',
    locator: { detail: 'National Report; census day and national population total' },
  },
  {
    sourceCode: 'NSO_POPULATION_COMPOSITION_2021',
    title: 'Population Composition of Nepal — National Population and Housing Census 2021',
    publisher: 'National Statistics Office',
    sourceType: 'CENSUS',
    url: 'https://censusnepal.cbs.gov.np/results/files/result-folder/Final_Population_compostion_12_2.pdf',
    reliabilityLevel: 'PRIMARY',
    locator: { table: 'Table 3.3', detail: 'Provincial population values from the 2021 census' },
  },
  {
    sourceCode: 'SAGARMATHA_NATIONAL_PARK_OFFICE_ESTABLISHMENT',
    title: 'Sagarmatha National Park — Establishment',
    publisher: 'Sagarmatha National Park Office',
    sourceType: 'OFFICIAL_ORGANIZATION',
    url: 'https://www.snp.gov.np/establishment',
    reliabilityLevel: 'PRIMARY',
    locator: { detail: 'Official park establishment date' },
  },
  {
    sourceCode: 'UNESCO_SAGARMATHA_WORLD_HERITAGE_120',
    title: 'Sagarmatha National Park — World Heritage List',
    publisher: 'UNESCO World Heritage Centre',
    sourceType: 'OFFICIAL_ORGANIZATION',
    url: 'https://whc.unesco.org/en/list/120/',
    reliabilityLevel: 'PRIMARY',
    locator: { detail: 'World Heritage List entry; inscription year and property description' },
  },
];

const provinces = [
  { code: 'NPL-P1', slug: 'koshi-province', name: 'Koshi Province', nepali: 'कोशी प्रदेश' },
  { code: 'NPL-P2', slug: 'madhesh-province', name: 'Madhesh Province', nepali: 'मधेश प्रदेश' },
  { code: 'NPL-P3', slug: 'bagmati-province', name: 'Bagmati Province', nepali: 'बागमती प्रदेश' },
  { code: 'NPL-P4', slug: 'gandaki-province', name: 'Gandaki Province', nepali: 'गण्डकी प्रदेश' },
  { code: 'NPL-P5', slug: 'lumbini-province', name: 'Lumbini Province', nepali: 'लुम्बिनी प्रदेश' },
  { code: 'NPL-P6', slug: 'karnali-province', name: 'Karnali Province', nepali: 'कर्णाली प्रदेश' },
  { code: 'NPL-P7', slug: 'sudurpaschim-province', name: 'Sudurpaschim Province', nepali: 'सुदूरपश्चिम प्रदेश' },
];

const entities: SeedEntity[] = [
  {
    entityCode: 'NPL', slug: 'nepal', entityType: 'COUNTRY', knowledgeScope: 'NEPAL',
    names: { primary: 'Nepal', english: 'Nepal', nepali: 'नेपाल', aliases: ['Federal Democratic Republic of Nepal'] },
    description: 'A sovereign country in South Asia.',
    sourceCodes: ['NEPAL_LAW_COMMISSION_CONSTITUTION', 'NSO_NPHC_2021_NATIONAL_REPORT'],
  },
  ...provinces.map((province) => ({
    entityCode: province.code, slug: province.slug, entityType: 'ADMINISTRATIVE_AREA' as const, knowledgeScope: 'NEPAL' as const,
    names: { primary: province.name, english: province.name, nepali: province.nepali, aliases: [] },
    description: province.name + ' is one of the seven provinces of Nepal.',
    sourceCodes: ['NEPAL_LAW_COMMISSION_CONSTITUTION', 'NSO_POPULATION_COMPOSITION_2021'],
  })),
  {
    entityCode: 'NPL-NP-SAGARMATHA', slug: 'sagarmatha-national-park', entityType: 'NATIONAL_PARK', knowledgeScope: 'NEPAL',
    names: { primary: 'Sagarmatha National Park', english: 'Sagarmatha National Park', nepali: 'सगरमाथा राष्ट्रिय निकुञ्ज', aliases: ['Sagarmatha National Park'] },
    description: 'A national park in Nepal and a UNESCO World Heritage property.',
    sourceCodes: ['SAGARMATHA_NATIONAL_PARK_OFFICE_ESTABLISHMENT', 'UNESCO_SAGARMATHA_WORLD_HERITAGE_120'],
  },
];

const relationships: SeedRelationship[] = [
  ...provinces.map((province) => ({
    fromCode: province.code, relationshipType: 'PART_OF', toCode: 'NPL',
    sourceCodes: ['NEPAL_LAW_COMMISSION_CONSTITUTION', 'NSO_POPULATION_COMPOSITION_2021'],
    properties: { administrativeLevel: 'PROVINCE', countryName: 'Nepal' },
  })),
  {
    fromCode: 'NPL-NP-SAGARMATHA', relationshipType: 'LOCATED_IN', toCode: 'NPL',
    sourceCodes: ['SAGARMATHA_NATIONAL_PARK_OFFICE_ESTABLISHMENT', 'UNESCO_SAGARMATHA_WORLD_HERITAGE_120'],
    properties: { countryName: 'Nepal' },
  },
];

function parseMode(): '--dry-run' | '--apply' {
  const args = process.argv.slice(2);
  if (args.length !== 1 || !['--dry-run', '--apply'].includes(args[0])) {
    throw new Error('Usage: npm run seed:gk-nepal-master-data -- --dry-run | --apply');
  }
  return args[0] as '--dry-run' | '--apply';
}

function validateDefinitions() {
  const sourceCodes = new Set<string>();
  for (const source of sources) {
    if (sourceCodes.has(source.sourceCode)) throw new Error('Duplicate source code: ' + source.sourceCode);
    sourceCodes.add(source.sourceCode);
    if (!source.url.startsWith('https://') || !source.locator.detail.trim()) throw new Error('Untraceable source: ' + source.sourceCode);
  }
  const entityCodes = new Set<string>();
  for (const entity of entities) {
    if (entityCodes.has(entity.entityCode)) throw new Error('Duplicate entity code: ' + entity.entityCode);
    entityCodes.add(entity.entityCode);
    if (!entity.names.primary.trim() || !entity.slug.trim() || !entity.sourceCodes.length) throw new Error('Incomplete entity: ' + entity.entityCode);
    for (const sourceCode of entity.sourceCodes) if (!sourceCodes.has(sourceCode)) throw new Error('Unknown source ' + sourceCode + ' for ' + entity.entityCode);
  }
  for (const relation of relationships) {
    if (!entityCodes.has(relation.fromCode) || !entityCodes.has(relation.toCode)) throw new Error('Unresolved relationship: ' + relation.fromCode + ' -> ' + relation.toCode);
    for (const sourceCode of relation.sourceCodes) if (!sourceCodes.has(sourceCode)) throw new Error('Unknown relationship source: ' + sourceCode);
  }
  if (provinces.length !== 7 || relationships.filter((item) => item.relationshipType === 'PART_OF').length !== 7) {
    throw new Error('Nepal province membership integrity check failed.');
  }
  return { sources: sources.length, entities: entities.length, provinces: provinces.length, relationships: relationships.length };
}

async function main() {
  const audit = validateDefinitions();
  const mode = parseMode();
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is not configured.');
  await mongoose.connect(process.env.MONGODB_URI);
  const db = mongoose.connection.db;
  if (!db) throw new Error('Database connection was not established.');

  const sourceCollection = db.collection('gk_sources');
  const entityCollection = db.collection('gk_entities');
  const relationshipCollection = db.collection('gk_entity_relationships');
  const existingSources = await sourceCollection.find({ sourceCode: { $in: sources.map((item) => item.sourceCode) } }).toArray();
  const existingEntities = await entityCollection.find({ entityCode: { $in: entities.map((item) => item.entityCode) } }).toArray();
  const sourceDefinitions = new Map(sources.map((item) => [item.sourceCode, item]));
  const incompatibleSources = existingSources.filter((row) => {
    const expected = sourceDefinitions.get(row.sourceCode);
    return expected && (row.url !== expected.url || row.publisher !== expected.publisher || row.sourceType !== expected.sourceType);
  });
  if (incompatibleSources.length) throw new Error('Existing source codes have conflicting canonical metadata: ' + incompatibleSources.map((row) => row.sourceCode).join(', '));
  const entityDefinitions = new Map(entities.map((item) => [item.entityCode, item]));
  const incompatibleEntities = existingEntities.filter((row) => {
    const expected = entityDefinitions.get(row.entityCode);
    return expected && (row.slug !== expected.slug || row.entityType !== expected.entityType || row.knowledgeScope !== expected.knowledgeScope || row.names?.primary !== expected.names.primary);
  });
  if (incompatibleEntities.length) throw new Error('Existing entity codes have conflicting canonical metadata: ' + incompatibleEntities.map((row) => row.entityCode).join(', '));
  const sourceIds = new Map<string, Types.ObjectId>(existingSources.map((item) => [item.sourceCode, item._id as Types.ObjectId]));
  const entityIds = new Map<string, Types.ObjectId>(existingEntities.map((item) => [item.entityCode, item._id as Types.ObjectId]));
  for (const source of sources) if (!sourceIds.has(source.sourceCode)) sourceIds.set(source.sourceCode, new Types.ObjectId());
  for (const entity of entities) if (!entityIds.has(entity.entityCode)) entityIds.set(entity.entityCode, new Types.ObjectId());

  const administrativeProfiles: SeedAdministrativeProfile[] = provinces.map((province, index) => ({
    areaCode: province.code,
    countryCode: 'NPL',
    parentCode: 'NPL',
    administrativeLevel: 'PROVINCE',
    officialCode: String(index + 1),
    sourceCodes: ['NEPAL_LAW_COMMISSION_CONSTITUTION', 'NSO_POPULATION_COMPOSITION_2021'],
  }));
  const profileFilters = administrativeProfiles.map((item) => ({
    administrativeAreaEntityId: entityIds.get(item.areaCode),
  }));
  const existingProfiles = profileFilters.length
    ? await db.collection('gk_administrative_area_profiles').find({ $or: profileFilters }).toArray() : [];
  const profileDefinitions = new Map(administrativeProfiles.map((item) => [String(entityIds.get(item.areaCode)), item]));
  const incompatibleProfiles = existingProfiles.filter((row) => {
    const expected = profileDefinitions.get(String(row.administrativeAreaEntityId));
    return expected && (
      String(row.countryEntityId) !== String(entityIds.get(expected.countryCode)) ||
      row.administrativeLevel !== expected.administrativeLevel ||
      String(row.parentAreaEntityId ?? '') !== String(entityIds.get(expected.parentCode)) ||
      String(row.officialCode ?? '') !== expected.officialCode
    );
  });
  if (incompatibleProfiles.length) throw new Error('Existing administrative-area profiles conflict with canonical province definitions: ' + incompatibleProfiles.map((row) => String(row.administrativeAreaEntityId)).join(', '));
  const existingProfileEntityIds = new Set(existingProfiles.map((row) => String(row.administrativeAreaEntityId)));

  const relationshipFilters = relationships.map((item) => ({
    fromEntityId: entityIds.get(item.fromCode), relationshipType: item.relationshipType,
    toEntityId: entityIds.get(item.toCode), validFrom: null,
  }));
  const existingRelationships = relationshipFilters.length
    ? await relationshipCollection.find({ $or: relationshipFilters }).toArray() : [];
  const existingRelationshipKeys = new Set(existingRelationships.map((item) =>
    [String(item.fromEntityId), item.relationshipType, String(item.toEntityId)].join('|'),
  ));
  const missingRelationships = relationships.filter((item) =>
    !existingRelationshipKeys.has([String(entityIds.get(item.fromCode)), item.relationshipType, String(entityIds.get(item.toCode))].join('|')),
  );

  console.log(JSON.stringify({
    mode: mode === '--apply' ? 'apply' : 'dry-run',
    batch: BATCH,
    audit,
    sources: { total: sources.length, readyToCreate: sources.filter((item) => !existingSources.some((row) => row.sourceCode === item.sourceCode)).length },
    entities: { total: entities.length, readyToCreate: entities.filter((item) => !existingEntities.some((row) => row.entityCode === item.entityCode)).length },
    relationships: { total: relationships.length, readyToCreate: missingRelationships.length },
    administrativeAreaProfiles: { total: administrativeProfiles.length, readyToCreate: administrativeProfiles.filter((item) => !existingProfileEntityIds.has(String(entityIds.get(item.areaCode)))).length },
    plannedEntityCodes: entities.map((item) => item.entityCode),
    plannedRelationshipTypes: relationships.map((item) => item.fromCode + ' ' + item.relationshipType + ' ' + item.toCode),
    safety: 'No existing records are overwritten or deleted. New sources are active but entities and relationships remain pending/unverified. No facts or questions are generated.',
  }, null, 2));

  if (mode === '--apply') {
    const now = new Date();
    await sourceCollection.bulkWrite(sources.map((source) => ({
      updateOne: {
        filter: { sourceCode: source.sourceCode },
        update: { $setOnInsert: {
          _id: sourceIds.get(source.sourceCode), ...source, accessedAt: now,
          language: 'en', status: 'active', createdAt: now, updatedAt: now,
        } },
        upsert: true,
      },
    })), { ordered: true });

    const persistedSources = await sourceCollection.find({ sourceCode: { $in: sources.map((item) => item.sourceCode) } }).toArray();
    const persistedSourceIds = new Map<string, Types.ObjectId>(persistedSources.map((item) => [item.sourceCode, item._id as Types.ObjectId]));
    await entityCollection.bulkWrite(entities.map((entity) => ({
      updateOne: {
        filter: { entityCode: entity.entityCode },
        update: { $setOnInsert: {
          _id: entityIds.get(entity.entityCode), entityCode: entity.entityCode, slug: entity.slug,
          entityType: entity.entityType, knowledgeScope: entity.knowledgeScope, names: entity.names,
          description: entity.description,
          lifecycleStatus: 'active', verificationStatus: 'unverified', publicationStatus: 'pending',
          sourceIds: entity.sourceCodes.map((code) => persistedSourceIds.get(code)).filter(Boolean),
          createdAt: now, updatedAt: now,
        } },
        upsert: true,
      },
    })), { ordered: true });

    const persistedEntities = await entityCollection.find({ entityCode: { $in: entities.map((item) => item.entityCode) } }).toArray();
    const persistedEntityIds = new Map<string, Types.ObjectId>(persistedEntities.map((item) => [item.entityCode, item._id as Types.ObjectId]));
    const administrativeProfileOps = administrativeProfiles.map((profile) => ({
      updateOne: {
        filter: { administrativeAreaEntityId: persistedEntityIds.get(profile.areaCode) },
        update: { $setOnInsert: {
          administrativeAreaEntityId: persistedEntityIds.get(profile.areaCode),
          countryEntityId: persistedEntityIds.get(profile.countryCode),
          administrativeLevel: profile.administrativeLevel,
          parentAreaEntityId: persistedEntityIds.get(profile.parentCode),
          officialCode: profile.officialCode,
          sourceIds: profile.sourceCodes.map((code) => persistedSourceIds.get(code)).filter(Boolean),
          verificationStatus: 'unverified', publicationStatus: 'pending',
          createdAt: now, updatedAt: now,
        } },
        upsert: true,
      },
    }));
    if (administrativeProfileOps.length) await db.collection('gk_administrative_area_profiles').bulkWrite(administrativeProfileOps, { ordered: true });

    const relationOps = relationships.map((relation) => ({
      updateOne: {
        filter: {
          fromEntityId: persistedEntityIds.get(relation.fromCode),
          relationshipType: relation.relationshipType,
          toEntityId: persistedEntityIds.get(relation.toCode),
          validFrom: null,
        },
        update: { $setOnInsert: {
          fromEntityId: persistedEntityIds.get(relation.fromCode),
          relationshipType: relation.relationshipType,
          toEntityId: persistedEntityIds.get(relation.toCode),
          properties: relation.properties || {},
          sourceIds: relation.sourceCodes.map((code) => persistedSourceIds.get(code)).filter(Boolean),
          verificationStatus: 'unverified', publicationStatus: 'pending',
          validFrom: null, createdAt: now, updatedAt: now,
        } },
        upsert: true,
      },
    }));
    if (relationOps.length) await relationshipCollection.bulkWrite(relationOps, { ordered: true });
    console.log('Inserted or confirmed source registry, entity, administrative-area profile and relationship seed records. All new entity, profile and relationship records remain pending/unverified.');
  } else {
    console.log('Dry-run only. No database writes were made.');
  }
}

main().catch((error: unknown) => {
  console.error('GK Nepal master-data seed failed:', error instanceof Error ? error.message : error);
  process.exitCode = 1;
}).finally(async () => {
  await mongoose.disconnect();
});
