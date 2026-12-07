import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { ConfigService } from '@nestjs/config';
import type { Connection, Model } from 'mongoose';
import { School } from './schemas/school.schema.js';

const tenantCollections = [
  'users',
  'students',
  'schoolclasses',
  'academic_years',
  'enrollments',
  'parent_student_links',
  'teacherassignments',
  'subjects',
  'topics',
  'questions',
  'teachers',
  'academic_books',
  'academic_periods',
  'timetables',
];

@Injectable()
export class SchoolMigrationService implements OnApplicationBootstrap {
  private readonly logger = new Logger(SchoolMigrationService.name);

  constructor(
    @InjectConnection()
    private readonly connection: Connection,
    @InjectModel(School.name)
    private readonly schoolModel: Model<School>,
    private readonly configService: ConfigService,
  ) {}

  async onApplicationBootstrap() {
    const school = await this.schoolModel.findOneAndUpdate(
      { code: 'EDUTRACK' },
      {
        $setOnInsert: {
          name: this.configService.get<string>('SCHOOL_NAME', 'EduTrack'),
          code: 'EDUTRACK',
          isActive: true,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    ).exec();

    const db = this.connection.db;
    if (!db) throw new Error('MongoDB connection is not initialized');

    for (const collectionName of tenantCollections) {
      const exists = await db.listCollections(
        { name: collectionName },
        { nameOnly: true },
      ).hasNext();
      if (!exists) continue;

      const collection = db.collection(collectionName);
      const legacyIndexes = await collection.listIndexes().toArray();
      for (const index of legacyIndexes) {
        if (index.unique && !('schoolId' in index.key) && index.name !== '_id_') {
          await collection.dropIndex(index.name);
        }
      }

      const result = await collection.updateMany(
        { schoolId: { $exists: false } },
        { $set: { schoolId: school._id } },
      );
      if (result.modifiedCount > 0) {
        this.logger.log(
          `Assigned ${result.modifiedCount} existing ${collectionName} records to the EduTrack school`,
        );
      }
    }

    for (const [collectionName, oldIndexFields] of [
      ['academic_periods', ['schoolId', 'academicYearId', 'periodNumber']],
      ['timetables', ['schoolId', 'classId', 'academicYearId']],
    ] as const) {
      const exists = await db.listCollections(
        { name: collectionName },
        { nameOnly: true },
      ).hasNext();
      if (!exists) continue;

      const collection = db.collection(collectionName);
      await collection.updateMany(
        { sessionType: { $exists: false } },
        { $set: { sessionType: 'regular' } },
      );
      const indexes = await collection.listIndexes().toArray();
      const oldIndexSignature = [...oldIndexFields].sort().join(',');
      for (const index of indexes) {
        const keySignature = Object.keys(index.key).sort().join(',');
        if (index.unique && keySignature === oldIndexSignature) {
          await collection.dropIndex(index.name);
        }
      }
    }
  }
}
