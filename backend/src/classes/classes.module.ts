import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  SchoolClass,
  SchoolClassSchema,
} from './schemas/class.schema.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: SchoolClass.name, schema: SchoolClassSchema },
    ]),
  ],
  exports: [MongooseModule],
})
export class ClassesModule {}