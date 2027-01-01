import mongoose from 'mongoose';

const normalize = (value: unknown) => String(value ?? '').normalize('NFKC').trim().replace(/\s+/g, ' ').toLocaleLowerCase();

async function main() {
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is not configured.');
  await mongoose.connect(process.env.MONGODB_URI);
  const db = mongoose.connection.db;
  if (!db) throw new Error('Database connection was not established.');

  const entities = await db.collection('gk_entities').find(
    { knowledgeScope: 'NEPAL' },
    { projection: { _id: 1, entityCode: 1, slug: 1, entityType: 1, names: 1, lifecycleStatus: 1, verificationStatus: 1, publicationStatus: 1, sourceIds: 1 } },
  ).toArray();
  const sources = await db.collection('gk_sources').find({}, { projection: { _id: 1, sourceCode: 1, status: 1 } }).toArray();
  const relationships = await db.collection('gk_entity_relationships').find({}, {
    projection: { _id: 1, fromEntityId: 1, toEntityId: 1, relationshipType: 1, verificationStatus: 1, publicationStatus: 1, sourceIds: 1 },
  }).toArray();
  const administrativeProfiles = await db.collection('gk_administrative_area_profiles').find({}, {
    projection: { _id: 1, administrativeAreaEntityId: 1, countryEntityId: 1, administrativeLevel: 1, parentAreaEntityId: 1, sourceIds: 1, verificationStatus: 1, publicationStatus: 1 },
  }).toArray();
  const facts = await db.collection('gk_knowledge_records').find(
    { knowledgeScope: 'NEPAL' },
    { projection: { _id: 1, title: 1, subjectEntityId: 1, objectEntityId: 1, geographicScope: 1, sources: 1, status: 1, verificationStatus: 1, measurement: 1 } },
  ).toArray();

  const sourceIds = new Set(sources.map((row) => String(row._id)));
  const allEntityIds = new Set((await db.collection('gk_entities').find({}, { projection: { _id: 1 } }).toArray()).map((row) => String(row._id)));
  const allSourceIds = sourceIds;

  const lifecycle = (rows: any[], key: string) => rows.reduce((result, row) => {
    const value = String(row[key] ?? 'missing');
    result[value] = (result[value] ?? 0) + 1;
    return result;
  }, {} as Record<string, number>);
  const entityById = new Map(entities.map((row) => [String(row._id), row]));
  const profileByAreaId = new Map(administrativeProfiles.map((row) => [String(row.administrativeAreaEntityId), row]));

  // Administrative names are only duplicates when they collide at the same
  // level under the same parent. Different districts can legitimately share
  // local-government names (for example, Madi or Likhu Municipality).
  const duplicateNames = new Map<string, any[]>();
  for (const entity of entities) {
    const profile = profileByAreaId.get(String(entity._id));
    const parentId = profile?.parentAreaEntityId ? String(profile.parentAreaEntityId) : 'ROOT';
    const scope = entity.entityType === 'ADMINISTRATIVE_AREA'
      ? [profile?.administrativeLevel ?? 'UNPROFILED', parentId].join('|')
      : 'GLOBAL';
    const key = [entity.entityType, scope, normalize(entity.names?.primary)].join('|');
    duplicateNames.set(key, [...(duplicateNames.get(key) ?? []), entity]);
  }
  const duplicateNameGroups = [...duplicateNames.entries()].filter(([, rows]) => rows.length > 1)
    .map(([key, rows]) => {
      const profile = profileByAreaId.get(String(rows[0]._id));
      const parent = profile?.parentAreaEntityId
        ? entityById.get(String(profile.parentAreaEntityId))
        : undefined;
      return {
        key,
        name: rows[0].names?.primary,
        administrativeLevel: profile?.administrativeLevel ?? null,
        parentEntityCode: parent?.entityCode ?? null,
        entityCodes: rows.map((row) => row.entityCode),
      };
    });

  const missingEntitySources = entities.filter((row) => !(row.sourceIds ?? []).length).map((row) => row.entityCode);
  const danglingEntitySources = entities.flatMap((row) => (row.sourceIds ?? [])
    .filter((id: any) => !allSourceIds.has(String(id))).map((id: any) => ({ entityCode: row.entityCode, sourceId: String(id) })));
  const danglingRelationships = relationships.filter((row) =>
    !allEntityIds.has(String(row.fromEntityId)) || !allEntityIds.has(String(row.toEntityId)));
  const danglingRelationshipSources = relationships.flatMap((row) => (row.sourceIds ?? [])
    .filter((id: any) => !allSourceIds.has(String(id))).map((id: any) => ({ relationshipId: String(row._id), sourceId: String(id) })));
  const danglingFactEntities = facts.flatMap((row) => [row.subjectEntityId, row.objectEntityId,
    row.geographicScope?.continentEntityId, row.geographicScope?.countryEntityId,
    row.geographicScope?.administrativeAreaEntityId, row.geographicScope?.locationEntityId]
    .filter((id: any) => id && !allEntityIds.has(String(id)))
    .map((id: any) => ({ factId: String(row._id), title: row.title, entityId: String(id) })));

  const provinces = entities.filter((row) => row.entityType === 'ADMINISTRATIVE_AREA' &&
    relationships.some((relation) => String(relation.fromEntityId) === String(row._id) &&
      relation.relationshipType === 'PART_OF' && entities.some((parent) =>
        String(parent._id) === String(relation.toEntityId) && parent.entityCode === 'NPL')));
  const administrativeAreas = entities.filter((row) => row.entityType === 'ADMINISTRATIVE_AREA');
  const localLevelTypes = ['METROPOLITAN_CITY', 'SUB_METROPOLITAN_CITY', 'MUNICIPALITY', 'RURAL_MUNICIPALITY'];
  const geographyHierarchyErrors = administrativeProfiles.flatMap((row) => {
    const parent = row.parentAreaEntityId ? profileByAreaId.get(String(row.parentAreaEntityId)) : undefined;
    const country = entityById.get(String(row.countryEntityId));
    const expectedParent = row.administrativeLevel === 'DISTRICT' ? 'PROVINCE'
      : localLevelTypes.includes(String(row.administrativeLevel)) ? 'DISTRICT' : undefined;
    const errors: string[] = [];
    if (country?.entityCode !== 'NPL') errors.push('country-not-NPL');
    if (expectedParent && parent?.administrativeLevel !== expectedParent) errors.push('invalid-parent-level');
    if (!expectedParent && row.administrativeLevel === 'PROVINCE' && row.parentAreaEntityId) errors.push('province-has-parent');
    return errors.length ? [{ areaEntityId: String(row.administrativeAreaEntityId), level: row.administrativeLevel, errors }] : [];
  });
  const localLevelTypeCounts = localLevelTypes.reduce((result, level) => {
    result[level] = administrativeProfiles.filter((row) => row.administrativeLevel === level).length;
    return result;
  }, {} as Record<string, number>);
  const expectedProvinceCodes = ['NPL-P1', 'NPL-P2', 'NPL-P3', 'NPL-P4', 'NPL-P5', 'NPL-P6', 'NPL-P7'];
  const existingEntityCodes = new Set(entities.map((row) => String(row.entityCode ?? '')));
  const relationshipTypes = relationships.reduce((result, row) => {
    const value = String(row.relationshipType ?? 'missing');
    result[value] = (result[value] ?? 0) + 1;
    return result;
  }, {} as Record<string, number>);
  const factsWithoutSources = facts.filter((row) => !(row.sources ?? []).some((source: any) => source.name && source.url));
  const output = {
    mode: 'read-only-audit',
    totals: { nepalEntities: entities.length, sources: sources.length, relationships: relationships.length, nepalFacts: facts.length },
    sourceStatus: lifecycle(sources, 'status'),
    entityTypes: lifecycle(entities, 'entityType'),
    entityLifecycle: lifecycle(entities, 'lifecycleStatus'),
    entityVerification: lifecycle(entities, 'verificationStatus'),
    entityPublication: lifecycle(entities, 'publicationStatus'),
    relationshipTypes,
    administrativeAreaProfileLevels: lifecycle(administrativeProfiles, 'administrativeLevel'),
    administrativeAreaProfileVerification: lifecycle(administrativeProfiles, 'verificationStatus'),
    administrativeAreaProfilePublication: lifecycle(administrativeProfiles, 'publicationStatus'),
    relationshipVerification: lifecycle(relationships, 'verificationStatus'),
    relationshipPublication: lifecycle(relationships, 'publicationStatus'),
    factStatus: lifecycle(facts, 'status'),
    factVerification: lifecycle(facts, 'verificationStatus'),
    geographicCoverage: {
      administrativeAreaEntities: administrativeAreas.length,
      administrativeAreaProfiles: administrativeProfiles.length,
      provinceProfiles: administrativeProfiles.filter((row) => row.administrativeLevel === 'PROVINCE').length,
      districtProfiles: administrativeProfiles.filter((row) => row.administrativeLevel === 'DISTRICT').length,
      localLevelProfiles: administrativeProfiles.filter((row) => ['METROPOLITAN_CITY', 'SUB_METROPOLITAN_CITY', 'MUNICIPALITY', 'RURAL_MUNICIPALITY'].includes(String(row.administrativeLevel))).length,
      localLevelTypeCounts,
      expectedCounts: { provinces: 7, districts: 77, localLevels: 753, total: 837 },
      countChecks: {
        provinces: administrativeProfiles.filter((row) => row.administrativeLevel === 'PROVINCE').length === 7,
        districts: administrativeProfiles.filter((row) => row.administrativeLevel === 'DISTRICT').length === 77,
        localLevels: administrativeProfiles.filter((row) => localLevelTypes.includes(String(row.administrativeLevel))).length === 753,
        total: administrativeProfiles.length === 837,
      },
      hierarchyErrors: geographyHierarchyErrors,
      provinceEntitiesLinkedToNepal: provinces.length,
      expectedProvinceCodes,
      missingProvinceCodes: expectedProvinceCodes.filter((code) => !existingEntityCodes.has(code)),
      districtEntities: administrativeAreas.filter((row) => /district/i.test(row.names?.primary ?? '') || /^NPL-D/i.test(row.entityCode ?? '')).length,
      localLevelEntities: administrativeAreas.filter((row) => /municipality|rural municipality|metropolitan|sub metropolitan/i.test(row.names?.primary ?? '') || /^NPL-(MUN|RM|MET)/i.test(row.entityCode ?? '')).length,
    },
    integrity: {
      entitiesWithoutSources: missingEntitySources,
      entitySourceReferencesMissing: danglingEntitySources,
      relationshipsWithMissingEndpoint: danglingRelationships.map((row) => String(row._id)),
      relationshipSourceReferencesMissing: danglingRelationshipSources,
      factsWithMissingEntityReferences: danglingFactEntities,
      administrativeProfilesWithMissingEntityReferences: administrativeProfiles.filter((row) =>
        !allEntityIds.has(String(row.administrativeAreaEntityId)) || !allEntityIds.has(String(row.countryEntityId)) ||
        (row.parentAreaEntityId && !allEntityIds.has(String(row.parentAreaEntityId))),
      ).map((row) => String(row._id)),
      administrativeProfilesWithMissingSources: administrativeProfiles.filter((row) =>
        !(row.sourceIds ?? []).length || (row.sourceIds ?? []).some((id: any) => !allSourceIds.has(String(id))),
      ).map((row) => String(row._id)),
      factsWithoutTraceableEmbeddedSources: factsWithoutSources.map((row) => ({ id: String(row._id), title: row.title })),
      duplicateEntityNames: duplicateNameGroups,
    },
    validation: {
      passed: true,
      failures: [] as string[],
    },
    note: 'Read-only audit. No records are inserted, updated, or deleted. Counts include unpublished records.',
  };
  const validationFailures: string[] = [];
  if (administrativeProfiles.filter((row) => row.administrativeLevel === 'PROVINCE').length !== 7) validationFailures.push('Expected 7 province profiles.');
  if (administrativeProfiles.filter((row) => row.administrativeLevel === 'DISTRICT').length !== 77) validationFailures.push('Expected 77 district profiles.');
  if (administrativeProfiles.filter((row) => localLevelTypes.includes(String(row.administrativeLevel))).length !== 753) validationFailures.push('Expected 753 local-level profiles.');
  if (administrativeProfiles.length !== 837) validationFailures.push('Expected 837 administrative profiles.');
  if (geographyHierarchyErrors.length) validationFailures.push(`Found ${geographyHierarchyErrors.length} geography hierarchy errors.`);
  if (duplicateNameGroups.length) validationFailures.push(`Found ${duplicateNameGroups.length} duplicate-name groups within the same administrative parent.`);
  if (missingEntitySources.length || danglingEntitySources.length || danglingRelationships.length ||
      danglingRelationshipSources.length || danglingFactEntities.length || factsWithoutSources.length ||
      output.integrity.administrativeProfilesWithMissingEntityReferences.length ||
      output.integrity.administrativeProfilesWithMissingSources.length) {
    validationFailures.push('Found one or more broken entity, source, relationship, fact, or profile references.');
  }
  output.validation.passed = validationFailures.length === 0;
  output.validation.failures = validationFailures;
  console.log(JSON.stringify(output, null, 2));
  if (validationFailures.length) process.exitCode = 1;
}

main().catch((error: unknown) => {
  console.error('Nepal GK audit failed:', error instanceof Error ? error.message : error);
  process.exitCode = 1;
}).finally(async () => {
  await mongoose.disconnect();
});
