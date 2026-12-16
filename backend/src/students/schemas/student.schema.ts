
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import type { HydratedDocument } from 'mongoose';

export type StudentDocument = HydratedDocument<Student>;

export enum StudentStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  NEW = 'new',
  FAILED = 'failed',
  PROMOTED = 'promoted',
  REPEATING = 'repeating',
  TRANSFERRED = 'transferred',
  GRADUATED = 'graduated',
}

export enum StudentGender {
  MALE = 'male',
  FEMALE = 'female',
  OTHER = 'other',
}

export enum StudentBloodGroup {
  A_POSITIVE = 'A+',
  A_NEGATIVE = 'A-',
  B_POSITIVE = 'B+',
  B_NEGATIVE = 'B-',
  AB_POSITIVE = 'AB+',
  AB_NEGATIVE = 'AB-',
  O_POSITIVE = 'O+',
  O_NEGATIVE = 'O-',
}

@Schema({ timestamps: true, collection: 'students' })
export class Student {
  @Prop({
    type: String,
    required: true,
    unique: true,
    trim: true,
    uppercase: true,
  })
  admissionNumber: string;

  @Prop({ type: String, required: true, trim: true })
  firstName: string;

  @Prop({ type: String, trim: true, default: '' })
  middleName: string;

  @Prop({ type: String, required: true, trim: true })
  lastName: string;

  @Prop({ type: String, trim: true, maxlength: 120 })
  nameNepali?: string;

  @Prop({ type: String, enum: StudentGender })
  gender?: StudentGender;

  @Prop({ type: Date })
  dateOfBirth?: Date;

  @Prop({ type: String, trim: true })
  guardianName?: string;

  @Prop({ type: String, trim: true, maxlength: 120 })
  guardianNameNepali?: string;

  @Prop({ type: String, trim: true })
  guardianPhone?: string;

  @Prop({ type: String, trim: true, lowercase: true })
  guardianEmail?: string;

  @Prop({ type: String, trim: true })
  address?: string;

  @Prop({ type: String, enum: StudentBloodGroup })
  bloodGroup?: StudentBloodGroup;

  @Prop({ type: String, trim: true, maxlength: 500 })
  hobbies?: string;

  @Prop({ type: String, trim: true, maxlength: 500 })
  physicalConditions?: string;

  @Prop({ type: String, trim: true, maxlength: 500 })
  mentalHealthConditions?: string;

  @Prop({ type: String, trim: true, maxlength: 250 })
  permanentAddress?: string;

  @Prop({ type: String, trim: true, maxlength: 250 })
  temporaryAddress?: string;

  @Prop({ type: String, trim: true, maxlength: 100 })
  livesWith?: string;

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

  @Prop({ type: Types.ObjectId, ref: 'House' })
  houseId?: Types.ObjectId;

  @Prop({ type: Number, min: 1 })
  rollNumber?: number;

  @Prop({
    type: String,
    enum: StudentStatus,
    default: StudentStatus.ACTIVE,
  })
  status: StudentStatus;

  @Prop({ type: Date })
  admissionDate?: Date;

  @Prop({ type: String, trim: true })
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
