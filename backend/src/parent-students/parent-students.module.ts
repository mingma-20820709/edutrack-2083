
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import {
  ParentStudent,
  ParentStudentSchema,
} from './schemas/parent-student.schema.js';
import { ParentStudentsController } from './parent-students.controller.js';
import { ParentStudentsService } from './parent-students.service.js';
import { Student, StudentSchema } from '../students/schemas/student.schema.js';
import { User, UserSchema } from '../users/schemas/user.schema.js';
import { Enrollment, EnrollmentSchema } from '../enrollments/schemas/enrollment.schema.js';
import { Fee, FeeSchema } from '../fees/schemas/fee.schema.js';
import { FeePayment, FeePaymentSchema } from '../fees/schemas/fee-payment.schema.js';
import { SchoolClass, SchoolClassSchema } from '../classes/schemas/class.schema.js';
import { AcademicYear, AcademicYearSchema } from '../academic-years/schemas/academic-year.schema.js';
import { UsersModule } from '../users/users.module.js';

@Module({
  imports: [
    UsersModule,
    MongooseModule.forFeature([
      {
        name: ParentStudent.name,
        schema: ParentStudentSchema,
      },
      { name: Student.name, schema: StudentSchema },
      { name: User.name, schema: UserSchema },
      { name: Enrollment.name, schema: EnrollmentSchema },
      { name: Fee.name, schema: FeeSchema },
      { name: FeePayment.name, schema: FeePaymentSchema },
      { name: SchoolClass.name, schema: SchoolClassSchema },
      { name: AcademicYear.name, schema: AcademicYearSchema },
    ]),
  ],
  controllers: [ParentStudentsController],
  providers: [ParentStudentsService],
  exports: [MongooseModule],
})
export class ParentStudentsModule {}
