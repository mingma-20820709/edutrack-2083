import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  SchoolClass,
  SchoolClassSchema,
} from './schemas/class.schema.js';
import { User, UserSchema } from '../users/schemas/user.schema.js';
import { ClassesController } from './classes.controller.js';
import { ClassesService } from './classes.service.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: SchoolClass.name, schema: SchoolClassSchema },
      { name: User.name, schema: UserSchema },
    ]),
  ],
  controllers: [ClassesController],
  providers: [ClassesService],
  exports: [MongooseModule, ClassesService],
})
export class ClassesModule {}