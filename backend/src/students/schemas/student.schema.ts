
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import type { HydratedDocument } from 'mongoose';

export type StudentDocument = HydratedDocument<Student>;

export enum StudentStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  TRANSFERRED = 'transferred',
  GRADUATED = 'graduated',
}

export enum StudentGender {
  MALE = 'male',
  FEMALE = 'female',
  OTHER = 'other',
}

@Schema({ timestamps: true, collection: 'students' })
export class Student {
  @Prop({
    required: true,
    unique: true,
    trim: true,
    uppercase: true,
  })
  admissionNumber: string;

  @Prop({ required: true, trim: true })
  firstName: string;

  @Prop({ trim: true, default: '' })
  middleName: string;

  @Prop({ required: true, trim: true })
  lastName: string;

  @Prop({ type: String, enum: StudentGender })
  gender?: StudentGender;

  @Prop()
  dateOfBirth?: Date;

  @Prop({ trim: true })
  guardianName?: string;

  @Prop({ trim: true })
  guardianPhone?: string;

  @Prop({ trim: true, lowercase: true })
  guardianEmail?: string;

  @Prop({ trim: true })
  address?: string;

  // Each student can have at most one student login account.
  @Prop({
    type: Types.ObjectId,
    ref: 'User',
  })
  userId?: Types.ObjectId;

  // Current class is a convenience reference.
  // Enrollment records will maintain academic-year history.
  @Prop({
    type: Types.ObjectId,
    ref: 'SchoolClass',
  })
  currentClassId?: Types.ObjectId;

  @Prop({
    type: String,
    enum: StudentStatus,
    default: StudentStatus.ACTIVE,
  })
  status: StudentStatus;

  @Prop()
  admissionDate?: Date;

  @Prop({ trim: true })
  profileImage?: string;
}

export const StudentSchema = SchemaFactory.createForClass(Student);

StudentSchema.index(
  { userId: 1 },
  {
    unique: true,
    sparse: true,
  },
);
