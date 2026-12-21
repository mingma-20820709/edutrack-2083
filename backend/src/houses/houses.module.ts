import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { House, HouseSchema } from './schemas/house.schema.js';
import { HouseRecommendation, HouseRecommendationSchema } from './schemas/house-recommendation.schema.js';
import { CompetitionGroup, CompetitionGroupSchema } from './schemas/competition-group.schema.js';
import { HousesController } from './houses.controller.js';
import { HousesService } from './houses.service.js';
import { Student, StudentSchema } from '../students/schemas/student.schema.js';
import { SchoolClass, SchoolClassSchema } from '../classes/schemas/class.schema.js';
import { User, UserSchema } from '../users/schemas/user.schema.js';
import { QuizEvent, QuizEventSchema } from '../quiz/schemas/quiz-event.schema.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: House.name, schema: HouseSchema },
      { name: HouseRecommendation.name, schema: HouseRecommendationSchema },
      { name: CompetitionGroup.name, schema: CompetitionGroupSchema },
      { name: Student.name, schema: StudentSchema },
      { name: SchoolClass.name, schema: SchoolClassSchema },
      { name: User.name, schema: UserSchema },
      { name: QuizEvent.name, schema: QuizEventSchema },
    ]),
  ],
  controllers: [HousesController],
  providers: [HousesService],
  exports: [HousesService],
})
export class HousesModule {}
