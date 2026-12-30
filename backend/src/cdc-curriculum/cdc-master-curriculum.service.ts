import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import type { Connection } from 'mongoose';
import { CDC_COLLECTIONS } from './schemas/cdc-record.schema.js';

type RecordQuery = {
  datasetCode?: string; datasetVersion?: string; gradeCode?: string;
  subjectCode?: string; textbookCode?: string; parentCode?: string;
  curriculumScope?: string; jurisdictionLevel?: string; jurisdictionCode?: string;
  curriculumTrack?: string; approvalStatus?: string; languageCode?: string;
  nodeType?: string; verificationStatus?: string; search?: string;
  page?: number | string; limit?: number | string;
};

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const positiveInt = (value: number | string | undefined, fallback: number, max: number) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? Math.min(Math.floor(parsed), max) : fallback;
};

@Injectable()
export class CdcMasterCurriculumService {
  constructor(@InjectConnection() private readonly connection: Connection) {}

  private getDb() {
    const db = this.connection.db;
    if (!db) throw new BadRequestException('Database connection is unavailable');
    return db;
  }

  async overview(datasetCode?: string) {
    const db = this.getDb();
    const result: Array<{ collection: string; count: number }> = await Promise.all(CDC_COLLECTIONS.map(async (collection) => ({
      collection,
      count: await db.collection(collection).countDocuments(datasetCode ? { datasetCode } : {}),
    })));
    result.push({
      collection: 'cdc_catalogue_records',
      count: await db.collection('cdc_catalogue_records').countDocuments(
        datasetCode ? { 'sourceDatasets.datasetCode': datasetCode } : {},
      ),
    });
    const versions = await db.collection('cdc_curriculum_versions')
      .find(datasetCode ? { datasetCode } : {}, { projection: { code: 1, title: 1, datasetVersion: 1, status: 1, effectiveFrom: 1 } })
      .sort({ createdAt: -1 }).limit(100).toArray();
    return { collections: result, totalRecords: result.reduce((n, x) => n + x.count, 0), versions };
  }

  async list(collection: string, query: RecordQuery) {
    if (!(CDC_COLLECTIONS as readonly string[]).includes(collection)) throw new BadRequestException('Unsupported CDC collection');
    const filter: Record<string, unknown> = {};
    for (const key of ['datasetCode', 'datasetVersion', 'gradeCode', 'subjectCode', 'textbookCode', 'parentCode', 'curriculumScope', 'jurisdictionLevel', 'jurisdictionCode', 'curriculumTrack', 'approvalStatus', 'languageCode', 'nodeType', 'verificationStatus'] as const) {
      const value = query[key];
      if (typeof value === 'string' && value.trim()) filter[key] = value.trim();
    }
    if (query.search?.trim()) {
      const term = new RegExp(escapeRegex(query.search.trim().slice(0, 100)), 'i');
      filter.$or = [{ title: term }, { titleNe: term }, { code: term }];
    }
    const page = positiveInt(query.page, 1, 1000000);
    const limit = positiveInt(query.limit, 100, 500);
    const db = this.getDb();
    const [items, total] = await Promise.all([
      db.collection(collection).find(filter).sort({ order: 1, code: 1 }).skip((page - 1) * limit).limit(limit).toArray(),
      db.collection(collection).countDocuments(filter),
    ]);
    return { items, count: items.length, total, page, limit, pages: Math.ceil(total / limit) };
  }

  async catalogue(query: RecordQuery & { entityType?: string }) {
    const filter: Record<string, unknown> = {};
    if (query.entityType?.trim()) filter.entityType = query.entityType.trim();
    if (query.search?.trim()) {
      const term = new RegExp(escapeRegex(query.search.trim()), 'i');
      filter.$or = [{ title: term }, { titleNe: term }, { code: term }];
    }
    const page = positiveInt(query.page, 1, 1000000);
    const limit = positiveInt(query.limit, 200, 500);
    const db = this.getDb();
    const [records, total] = await Promise.all([
      db.collection('cdc_catalogue_records').find(filter)
        .sort({ entityType: 1, title: 1, code: 1 })
        .skip((page - 1) * limit).limit(limit).toArray(),
      db.collection('cdc_catalogue_records').countDocuments(filter),
    ]);
    return { records, count: records.length, total, page, limit, pages: Math.ceil(total / limit) };
  }

  private assertEditableCollection(collection: string) {
    if (!['cdc_content_nodes', 'cdc_learning_outcomes'].includes(collection)) {
      throw new BadRequestException('Draft editing is currently limited to curriculum content nodes and learning outcomes.');
    }
  }

  private async validateDraftReferences(
    collection: string,
    payload: Record<string, unknown>,
    excludeId?: Types.ObjectId,
  ) {
    const db = this.getDb();
    const datasetCode = String(payload.datasetCode ?? '').trim();
    const datasetVersion = String(payload.datasetVersion ?? '').trim();
    const code = String(payload.code ?? '').trim();
    const sourceCodes = payload.sourceCodes;
    if (!datasetCode || !datasetVersion || !code) {
      throw new BadRequestException('datasetCode, datasetVersion and code are required.');
    }
    if (!Array.isArray(sourceCodes) || sourceCodes.length === 0 || sourceCodes.some((value) => typeof value !== 'string' || !value.trim())) {
      throw new BadRequestException('At least one valid sourceCode is required.');
    }
    const duplicate = await db.collection(collection).findOne({
      datasetCode, datasetVersion, code,
      ...(excludeId ? { _id: { $ne: excludeId } } : {}),
    });
    if (duplicate) throw new BadRequestException(`Record code already exists in this dataset version: ${code}`);

    const sources = await db.collection('cdc_sources').countDocuments({
      datasetCode, datasetVersion, code: { $in: sourceCodes },
    });
    if (sources !== sourceCodes.length) {
      throw new BadRequestException('Every sourceCode must identify a source registered in the same dataset version.');
    }

    if (payload.parentCode) {
      if (collection !== 'cdc_content_nodes') {
        throw new BadRequestException('Learning outcomes use explicit contentNodeCode links; parentCode is not supported here.');
      }
      const parent = await db.collection('cdc_content_nodes').findOne({
        datasetCode, datasetVersion, code: String(payload.parentCode),
      }, { projection: { _id: 1 } });
      if (!parent) throw new BadRequestException('parentCode must reference a content node in the same dataset version.');
    }

    const referenceTargets: Record<string, string> = {
      curriculumVersionCode: 'cdc_curriculum_versions',
      gradeCode: 'cdc_grades',
      subjectCode: 'cdc_subjects',
      curriculumSubjectCode: 'cdc_curriculum_subjects',
      contentNodeCode: 'cdc_content_nodes',
    };
    for (const [field, target] of Object.entries(referenceTargets)) {
      const value = payload[field];
      if (value === undefined || value === null || value === '') continue;
      const exists = await db.collection(target).findOne({
        datasetCode, datasetVersion, code: String(value),
      }, { projection: { _id: 1 } });
      if (!exists) throw new BadRequestException(`${field} must reference a record in the same dataset version.`);
    }
  }

  async createDraft(collection: string, payload: Record<string, unknown>) {
    this.assertEditableCollection(collection);
    const allowed = new Set([
      'code','title','titleNe','description','descriptionNe','datasetCode','datasetVersion',
      'curriculumVersionCode','educationLevelCode','gradeCode','programmeCode','subjectCode',
      'curriculumSubjectCode','contentNodeCode','parentCode','nodeType','order','sourceCodes',
      'sourcePage','sourceSection','languageCode','learningOutcomeType','verificationNotes',
    ]);
    const clean = Object.fromEntries(Object.entries(payload).filter(([key]) => allowed.has(key)));
    await this.validateDraftReferences(collection, clean);
    const now = new Date();
    const document = {
      ...clean,
      code: String(clean.code).trim(),
      datasetCode: String(clean.datasetCode).trim(),
      datasetVersion: String(clean.datasetVersion).trim(),
      sourceCodes: (clean.sourceCodes as string[]).map((value) => value.trim()),
      verificationStatus: 'draft',
      createdAt: now,
      updatedAt: now,
    };
    const result = await this.getDb().collection(collection).insertOne(document);
    return { ...document, _id: result.insertedId };
  }

  async updateDraft(collection: string, id: string, payload: Record<string, unknown>) {
    this.assertEditableCollection(collection);
    if (!Types.ObjectId.isValid(id)) throw new BadRequestException('Invalid record id.');
    const objectId = new Types.ObjectId(id);
    const db = this.getDb();
    const existing = await db.collection(collection).findOne({ _id: objectId });
    if (!existing) throw new BadRequestException('Curriculum record was not found.');
    if (!['draft', 'needs_review'].includes(String(existing.verificationStatus))) {
      throw new BadRequestException('Only draft or needs-review records can be edited. Published/verified records require a new version.');
    }
    const allowed = new Set([
      'title','titleNe','description','descriptionNe','educationLevelCode','gradeCode','programmeCode',
      'subjectCode','curriculumSubjectCode','contentNodeCode','parentCode','nodeType','order',
      'sourceCodes','sourcePage','sourceSection','languageCode','learningOutcomeType','verificationNotes',
    ]);
    const clean = Object.fromEntries(Object.entries(payload).filter(([key]) => allowed.has(key)));
    if (Object.keys(clean).length === 0) {
      throw new BadRequestException('Provide at least one editable curriculum field.');
    }
    const candidate = { ...existing, ...clean };
    await this.validateDraftReferences(collection, candidate, objectId);
    const versionFilter = existing.updatedAt === undefined
      ? { updatedAt: { $exists: false } }
      : { updatedAt: existing.updatedAt };
    const result = await db.collection(collection).findOneAndUpdate(
      { _id: objectId, verificationStatus: { $in: ['draft', 'needs_review'] }, ...versionFilter },
      { $set: { ...clean, updatedAt: new Date() } },
      { returnDocument: 'after' },
    );
    if (!result) {
      throw new BadRequestException('Curriculum record changed during the update; reload it and try again.');
    }
    return result;
  }

  async contentTree(query: RecordQuery) {
    const filter: Record<string, unknown> = {};
    for (const key of ['datasetCode', 'datasetVersion', 'gradeCode', 'subjectCode', 'textbookCode', 'parentCode', 'curriculumScope', 'jurisdictionLevel', 'jurisdictionCode', 'curriculumTrack', 'approvalStatus', 'languageCode', 'nodeType', 'verificationStatus'] as const) {
      const value = query[key];
      if (typeof value === 'string' && value.trim()) filter[key] = value.trim();
    }
    if (query.search?.trim()) {
      const term = new RegExp(escapeRegex(query.search.trim().slice(0, 100)), 'i');
      filter.$or = [{ title: term }, { titleNe: term }, { code: term }];
    }
    const page = positiveInt(query.page, 1, 1000000);
    const limit = positiveInt(query.limit, 500, 1000);
    const db = this.getDb();
    const [nodes, total] = await Promise.all([
      db.collection('cdc_content_nodes').find(filter).sort({ order: 1, code: 1 }).skip((page - 1) * limit).limit(limit).toArray(),
      db.collection('cdc_content_nodes').countDocuments(filter),
    ]);
    return { nodes, count: nodes.length, total, page, limit, pages: Math.ceil(total / limit) };
  }
}
