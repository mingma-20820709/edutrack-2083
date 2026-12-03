
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { StudentsController } from './students.controller.js';
import { StudentsService } from './students.service.js';

import {
  Student,
  StudentSchema,
} from './schemas/student.schema.js';

import {
  User,
  UserSchema,
} from '../users/schemas/user.schema.js';

import {
  SchoolClass,
  SchoolClassSchema,
} from '../classes/schemas/class.schema.js';

import {
  ParentStudent,
  ParentStudentSchema,
} from '../parent-students/schemas/parent-student.schema.js';

import { UsersModule } from '../users/users.module.js';
import { Enrollment, EnrollmentSchema } from '../enrollments/schemas/enrollment.schema.js';
import { Fee, FeeSchema } from '../fees/schemas/fee.schema.js';
import { FeePayment, FeePaymentSchema } from '../fees/schemas/fee-payment.schema.js';
import { AcademicYear, AcademicYearSchema } from '../academic-years/schemas/academic-year.schema.js';

@Module({
  imports: [
    UsersModule,
    MongooseModule.forFeature([
      {
        name: Student.name,
        schema: StudentSchema,
      },
      {
        name: User.name,
        schema: UserSchema,
      },
      {
        name: SchoolClass.name,
        schema: SchoolClassSchema,
      },
      {
        name: ParentStudent.name,
        schema: ParentStudentSchema,
      },
      {
        name: Enrollment.name,
        schema: EnrollmentSchema,
      },
      {
        name: Fee.name,
        schema: FeeSchema,
      },
      {
        name: FeePayment.name,
        schema: FeePaymentSchema,
      },
      {
        name: AcademicYear.name,
        schema: AcademicYearSchema,
      },
    ]),
  ],
  controllers: [StudentsController],
  providers: [StudentsService],
  exports: [StudentsService],
})
export class StudentsModule {}
