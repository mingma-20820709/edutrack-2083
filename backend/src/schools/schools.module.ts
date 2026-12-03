import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { UsersModule } from '../users/users.module.js';
import { School } from './schemas/school.schema.js';
import { SchoolSchema } from './schemas/school.schema.js';
import { SchoolMigrationService } from './school-migration.service.js';
import { SchoolsController } from './schools.controller.js';
import { SchoolsService } from './schools.service.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: School.name, schema: SchoolSchema },
    ]),
    UsersModule,
  ],
  controllers: [SchoolsController],
  providers: [SchoolsService, SchoolMigrationService],
  exports: [MongooseModule, SchoolsService],
})
export class SchoolsModule {}
