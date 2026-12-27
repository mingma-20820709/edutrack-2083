import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection } from 'mongoose';
import { CDC_COLLECTIONS } from './schemas/cdc-record.schema.js';

@Injectable()
export class CdcCurriculumService {
  constructor(@InjectConnection() private readonly connection: Connection) {}

  async overview(datasetCode?: string) {
    const db = this.connection.db;
    if (!db) throw new BadRequestException('Database connection is unavailable');
    const result = await Promise.all(CDC_COLLECTIONS.map(async (collection) => ({
      collection,
      count: await db.collection(collection).countDocuments(datasetCode ? { datasetCode } : {}),
    })));
    const versions = await db.collection('cdc_curriculum_versions')
      .find(datasetCode ? { datasetCode } : {}, { projection: { code: 1, title: 1, datasetVersion: 1, status: 1, effectiveFrom: 1 } })
      .sort({ createdAt: -1 }).limit(100).toArray();
    return { collections: result, totalRecords: result.reduce((n, x) => n + x.count, 0), versions };
  }

  async list(collection: string, query: { datasetCode?: string; datasetVersion?: string; gradeCode?: string; subjectCode?: string; parentCode?: string; search?: string; limit?: number }) {
    if (!(CDC_COLLECTIONS as readonly string[]).includes(collection)) throw new BadRequestException('Unsupported CDC collection');
    const filter: Record<string, unknown> = {};
    for (const key of ['datasetCode','datasetVersion','gradeCode','subjectCode','parentCode'] as const) {
      if (query[key]) filter[key] = query[key];
    }
    if (query.search?.trim()) filter.$or = [
      { title: { $regex: query.search.trim(), $options: 'i' } },
      { titleNe: { $regex: query.search.trim(), $options: 'i' } },
      { code: { $regex: query.search.trim(), $options: 'i' } },
    ];
    const limit = Math.min(Math.max(Number(query.limit) || 100, 1), 500);
    const db = this.connection.db;
    if (!db) throw new BadRequestException('Database connection is unavailable');
    const items = await db.collection(collection).find(filter).sort({ order: 1, code: 1 }).limit(limit).toArray();
    return { items, count: items.length, limit };
  }

  async contentTree(query: { datasetCode?: string; datasetVersion?: string; gradeCode?: string; subjectCode?: string; textbookCode?: string }) {
    const db = this.connection.db;
    if (!db) throw new BadRequestException('Database connection is unavailable');
    const filter: Record<string, unknown> = {};
    for (const key of ['datasetCode','datasetVersion','gradeCode','subjectCode','textbookCode'] as const) if (query[key]) filter[key] = query[key];
    const nodes = await db.collection('cdc_content_nodes').find(filter).sort({ order: 1, code: 1 }).limit(5000).toArray();
    return { nodes, count: nodes.length };
  }
}
