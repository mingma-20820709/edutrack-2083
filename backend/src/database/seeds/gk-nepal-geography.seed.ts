import mongoose, { Types } from 'mongoose';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

type FhirConcept = { code?: string; display?: string; concept?: FhirConcept[]; property?: Array<{ code?: string; valueString?: string }> };
type FhirCodeSystem = { resourceType?: string; id?: string; url?: string; version?: string; publisher?: string; date?: string; status?: string; content?: string; concept?: FhirConcept[] };
type AreaLevel = 'PROVINCE' | 'DISTRICT' | 'METROPOLITAN_CITY' | 'SUB_METROPOLITAN_CITY' | 'MUNICIPALITY' | 'RURAL_MUNICIPALITY';
type AreaDefinition = { code: string; name: string; entityCode: string; slug: string; level: AreaLevel; parentCode: string; provinceCode: string };
const SOURCE_CODE = 'MOHFS_NEPAL_ADMINISTRATIVE_LOCATION_FHIR_1_0_0';
const PROVINCE_CODES = ['NPL-P1', 'NPL-P2', 'NPL-P3', 'NPL-P4', 'NPL-P5', 'NPL-P6', 'NPL-P7'];
const EXPECTED = { provinces: 7, districts: 77, localLevels: 753 };
const slugify = (value: string) => value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function modeFromArgs(): '--dry-run' | '--apply' {
  const args = process.argv.slice(2);
  if (args.length !== 1 || !['--dry-run', '--apply'].includes(args[0])) {
    throw new Error('Usage: npm run seed:gk-nepal-geography -- --dry-run | --apply');
  }
  return args[0] as '--dry-run' | '--apply';
}

function flattenAndValidate(fhir: FhirCodeSystem): AreaDefinition[] {
  if (fhir.resourceType !== 'CodeSystem' || fhir.id !== 'nepal-administrative-location' ||
      fhir.version !== '1.0.0' || fhir.publisher !== 'MoHFS Nepal' || fhir.content !== 'complete') {
    throw new Error('Unexpected FHIR CodeSystem identity or metadata.');
  }
  const provinceNames = ['Koshi Province', 'Madhesh Province', 'Bagmati Province', 'Gandaki Province',
    'Lumbini Province', 'Karnali Province', 'Sudurpashchim Province'];
  if (!Array.isArray(fhir.concept) || fhir.concept.length !== EXPECTED.provinces) {
    throw new Error('FHIR dataset must contain exactly seven province concepts.');
  }
  const rows: AreaDefinition[] = [];
  const codes = new Set<string>();
  const add = (row: AreaDefinition) => {
    if (!row.code.trim() || !row.name.trim()) throw new Error('FHIR concept has an empty code or display.');
    if (codes.has(row.code)) throw new Error('Duplicate FHIR administrative code: ' + row.code);
    codes.add(row.code);
    rows.push(row);
  };
  fhir.concept.forEach((province, index) => {
    const provinceCode = PROVINCE_CODES[index];
    if (province.display !== provinceNames[index] || !province.concept?.length) {
      throw new Error('Province order/name mismatch at FHIR province index ' + index);
    }
    add({ code: province.code ?? '', name: province.display, entityCode: provinceCode,
      slug: slugify(province.display), level: 'PROVINCE', parentCode: 'NPL', provinceCode });
    for (const district of province.concept) {
      if (!district.concept?.length) throw new Error('District has no local-level concepts: ' + district.display);
      const districtCode = 'NPL-D-' + district.code;
      add({ code: district.code ?? '', name: district.display ?? '', entityCode: districtCode,
        slug: slugify(district.display ?? '') + '-' + district.code, level: 'DISTRICT',
        parentCode: provinceCode, provinceCode });
      for (const local of district.concept) {
        const name = local.display ?? '';
        let level: AreaLevel;
        if (/\bSub-Metropolitan City$/i.test(name)) level = 'SUB_METROPOLITAN_CITY';
        else if (/\bMetropolitan City$/i.test(name)) level = 'METROPOLITAN_CITY';
        else if (/\bRural Municipality$/i.test(name)) level = 'RURAL_MUNICIPALITY';
        else if (/\bMunicipality$/i.test(name)) level = 'MUNICIPALITY';
        else throw new Error('Unclassified local-level type; refusing silent fallback: ' + name);
        add({ code: local.code ?? '', name, entityCode: 'NPL-L-' + local.code,
          slug: slugify(name) + '-' + local.code, level, parentCode: districtCode, provinceCode });
      }
    }
  });
  const counts = {
    provinces: rows.filter((row) => row.level === 'PROVINCE').length,
    districts: rows.filter((row) => row.level === 'DISTRICT').length,
    localLevels: rows.filter((row) => !['PROVINCE', 'DISTRICT'].includes(row.level)).length,
  };
  if (counts.provinces !== EXPECTED.provinces || counts.districts !== EXPECTED.districts ||
      counts.localLevels !== EXPECTED.localLevels || rows.length !== 837) {
    throw new Error('FHIR hierarchy count mismatch: ' + JSON.stringify(counts));
  }
  return rows;
}

async function main() {
  const mode = modeFromArgs();
  const filePath = resolve(process.cwd(), 'src/database/seeds/data/nepal-administrative-location.fhir.json');
  const fhir = JSON.parse(await readFile(filePath, 'utf8')) as FhirCodeSystem;
  const rows = flattenAndValidate(fhir);
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is not configured.');
  await mongoose.connect(process.env.MONGODB_URI);
  const db = mongoose.connection.db;
  if (!db) throw new Error('Database connection was not established.');

  const sourceCollection = db.collection('gk_sources');
  const entityCollection = db.collection('gk_entities');
  const profileCollection = db.collection('gk_administrative_area_profiles');
  const relationshipCollection = db.collection('gk_entity_relationships');
  const sourceDefinition = {
    sourceCode: SOURCE_CODE, title: 'Nepal Administrative Location — FHIR CodeSystem 1.0.0',
    publisher: 'MoHFS Nepal', sourceType: 'GOVERNMENT_PUBLICATION',
    url: fhir.url ?? 'http://fhir.digitalhealth.gov.np/core/CodeSystem/nepal-administrative-location',
    publicationDate: fhir.date ? new Date(fhir.date) : undefined,
    reliabilityLevel: 'PRIMARY', locator: { detail: 'FHIR CodeSystem; hierarchical concepts for province, district and local administrative levels; version 1.0.0.' },
  };
  const existingSource = await sourceCollection.findOne({ sourceCode: SOURCE_CODE });
  if (existingSource && (existingSource.url !== sourceDefinition.url ||
      existingSource.publisher !== sourceDefinition.publisher || existingSource.sourceType !== sourceDefinition.sourceType)) {
    throw new Error('Existing FHIR source code has conflicting canonical metadata.');
  }
  const existingNepalEntities = await entityCollection.find({ entityCode: { $in: ['NPL', ...rows.map((row) => row.entityCode)] } }).toArray();
  const byCode = new Map(existingNepalEntities.map((item) => [String(item.entityCode), item]));
  const country = byCode.get('NPL');
  if (!country || country.entityType !== 'COUNTRY' || country.knowledgeScope !== 'NEPAL') {
    throw new Error('Canonical Nepal country entity NPL is missing or incompatible. Run the master-data seed first.');
  }
  const provinceRows = rows.filter((row) => row.level === 'PROVINCE');
  // Preserve the already-seeded canonical province label while accepting the
  // FHIR spelling used by the administrative source for Sudurpashchim.
  const canonicalProvinceNameAliases: Record<string, string[]> = {
    'NPL-P7': ['Sudurpaschim Province'],
  };
  for (const province of provinceRows) {
    const entity = byCode.get(province.entityCode);
    const acceptedNames = [province.name, ...(canonicalProvinceNameAliases[province.entityCode] ?? [])];
    if (!entity || entity.entityType !== 'ADMINISTRATIVE_AREA' || !acceptedNames.includes(entity.names?.primary)) {
      throw new Error('Existing canonical province entity is missing or incompatible: ' + province.entityCode);
    }
  }

  const entityDefinitions = rows.filter((row) => row.level !== 'PROVINCE').map((row) => ({
    entityCode: row.entityCode, slug: row.slug, entityType: 'ADMINISTRATIVE_AREA', knowledgeScope: 'NEPAL',
    names: { primary: row.name, english: row.name, aliases: [] },
    description: row.level === 'DISTRICT' ? row.name + ' is a district of Nepal.' : row.name + ' is a local administrative unit of Nepal.',
  }));
  const entityCollisionRows = entityDefinitions.length ? await entityCollection.find({
    $or: entityDefinitions.flatMap((item) => [{ entityCode: item.entityCode }, { slug: item.slug }]),
  }).toArray() : [];
  const entityDefinitionByCode = new Map(entityDefinitions.map((item) => [item.entityCode, item]));
  const incompatibleEntities = entityCollisionRows.filter((item) => {
    const expected = entityDefinitionByCode.get(String(item.entityCode));
    if (expected) return item.slug !== expected.slug || item.entityType !== expected.entityType ||
      item.knowledgeScope !== expected.knowledgeScope || item.names?.primary !== expected.names.primary;
    return true;
  });
  if (incompatibleEntities.length) throw new Error('Entity code/slug collision or canonical mismatch: ' +
    incompatibleEntities.map((item) => item.entityCode + '/' + item.slug).join(', '));

  const sourceId = (existingSource?._id as Types.ObjectId | undefined) ?? new Types.ObjectId();
  const entityIds = new Map<string, Types.ObjectId>();
  for (const row of rows) {
    const existing = byCode.get(row.entityCode);
    entityIds.set(row.entityCode, (existing?._id as Types.ObjectId | undefined) ?? new Types.ObjectId());
  }
  entityIds.set('NPL', country._id as Types.ObjectId);
  const allRows = rows.filter((row) => row.level !== 'PROVINCE');
  const profiles = allRows.map((row) => ({
    entityCode: row.entityCode, countryCode: 'NPL', level: row.level,
    parentCode: row.parentCode, officialCode: row.code,
  }));
  const profileExisting = profiles.length ? await profileCollection.find({
    administrativeAreaEntityId: { $in: profiles.map((row) => entityIds.get(row.entityCode)) },
  }).toArray() : [];
  const profileByEntity = new Map(profileExisting.map((item) => [String(item.administrativeAreaEntityId), item]));
  const incompatibleProfiles = profiles.filter((row) => {
    const existing = profileByEntity.get(String(entityIds.get(row.entityCode)));
    return existing && (String(existing.countryEntityId) !== String(entityIds.get('NPL')) ||
      existing.administrativeLevel !== row.level ||
      String(existing.parentAreaEntityId ?? '') !== String(entityIds.get(row.parentCode)) ||
      String(existing.officialCode ?? '') !== row.officialCode);
  });
  if (incompatibleProfiles.length) throw new Error('Existing administrative profile conflict: ' +
    incompatibleProfiles.map((row) => row.entityCode).join(', '));

  const relationshipDefinitions = allRows.map((row) => ({
    from: row.entityCode, to: row.parentCode,
  }));
  const existingRelations = relationshipDefinitions.length ? await relationshipCollection.find({
    relationshipType: 'PART_OF',
    $or: relationshipDefinitions.map((row) => ({
      fromEntityId: entityIds.get(row.from), toEntityId: entityIds.get(row.to), validFrom: null,
    })),
  }).toArray() : [];
  const relationKeys = new Set(existingRelations.map((row) =>
    String(row.fromEntityId) + '|' + String(row.toEntityId)));
  const now = new Date();
  const planned = {
    source: { code: SOURCE_CODE, create: !existingSource },
    entities: { total: entityDefinitions.length, create: entityDefinitions.filter((row) => !byCode.has(row.entityCode)).length },
    profiles: { total: profiles.length, create: profiles.filter((row) => !profileByEntity.has(String(entityIds.get(row.entityCode)))).length },
    relationships: { total: relationshipDefinitions.length, create: relationshipDefinitions.filter((row) =>
      !relationKeys.has(String(entityIds.get(row.from)) + '|' + String(entityIds.get(row.to)))).length },
    hierarchy: { provinces: 7, districts: 77, localLevels: 753, total: 837 },
    localLevelTypes: allRows.filter((row) => row.level !== 'DISTRICT').reduce((acc, row) => {
      acc[row.level] = (acc[row.level] ?? 0) + 1; return acc;
    }, {} as Record<string, number>),
  };
  console.log(JSON.stringify({ mode: mode === '--apply' ? 'apply' : 'dry-run', sourceMetadata: sourceDefinition,
    planned, safety: 'Insert-only. Existing records are never overwritten or deleted. New administrative entities, profiles and relationships remain unverified and pending publication.' }, null, 2));

  if (mode === '--apply') {
    await sourceCollection.updateOne({ sourceCode: SOURCE_CODE }, { $setOnInsert: {
      _id: sourceId, ...sourceDefinition, accessedAt: now, language: 'en', status: 'active',
      createdAt: now, updatedAt: now,
    } }, { upsert: true });
    const persistedSource = await sourceCollection.findOne({ sourceCode: SOURCE_CODE });
    if (!persistedSource) throw new Error('FHIR source record was not persisted.');
    const persistedSourceId = persistedSource._id as Types.ObjectId;
    if (entityDefinitions.length) await entityCollection.bulkWrite(entityDefinitions.map((item) => ({
      updateOne: { filter: { entityCode: item.entityCode }, update: { $setOnInsert: {
        _id: entityIds.get(item.entityCode), ...item, lifecycleStatus: 'active',
        verificationStatus: 'unverified', publicationStatus: 'pending',
        sourceIds: [persistedSourceId], createdAt: now, updatedAt: now,
      } }, upsert: true },
    })), { ordered: true });
    const persistedEntities = await entityCollection.find({ entityCode: { $in: rows.map((row) => row.entityCode) } }).toArray();
    for (const entity of persistedEntities) entityIds.set(String(entity.entityCode), entity._id as Types.ObjectId);
    const profileOps = profiles.map((row) => ({
      updateOne: { filter: { administrativeAreaEntityId: entityIds.get(row.entityCode) }, update: { $setOnInsert: {
        administrativeAreaEntityId: entityIds.get(row.entityCode), countryEntityId: entityIds.get('NPL'),
        administrativeLevel: row.level, parentAreaEntityId: entityIds.get(row.parentCode),
        officialCode: row.officialCode, sourceIds: [persistedSourceId],
        verificationStatus: 'unverified', publicationStatus: 'pending',
        createdAt: now, updatedAt: now,
      } }, upsert: true },
    }));
    if (profileOps.length) await profileCollection.bulkWrite(profileOps, { ordered: true });
    const relationOps = relationshipDefinitions.map((row) => ({
      updateOne: { filter: { fromEntityId: entityIds.get(row.from), relationshipType: 'PART_OF',
        toEntityId: entityIds.get(row.to), validFrom: null }, update: { $setOnInsert: {
        fromEntityId: entityIds.get(row.from), relationshipType: 'PART_OF', toEntityId: entityIds.get(row.to),
        properties: {}, sourceIds: [persistedSourceId], verificationStatus: 'unverified',
        publicationStatus: 'pending', validFrom: null, createdAt: now, updatedAt: now,
      } }, upsert: true },
    }));
    if (relationOps.length) await relationshipCollection.bulkWrite(relationOps, { ordered: true });
    console.log('Nepal geography seed applied. Run audit:gk-nepal to verify persisted hierarchy.');
  } else {
    console.log('Dry-run only. No database writes were made.');
  }
}

main().catch((error: unknown) => {
  console.error('Nepal geography seed failed:', error instanceof Error ? error.message : error);
  process.exitCode = 1;
}).finally(async () => { await mongoose.disconnect(); });
