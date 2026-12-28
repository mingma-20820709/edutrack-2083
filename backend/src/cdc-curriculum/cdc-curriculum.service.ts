import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection } from 'mongoose';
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
export class CdcCurriculumService {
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
