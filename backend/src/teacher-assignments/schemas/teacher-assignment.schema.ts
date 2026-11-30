
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import type { HydratedDocument } from 'mongoose';

export type TeacherAssignmentDocument =
  HydratedDocument<TeacherAssignment>;

@Schema({
  timestamps: true,
  collection: 'teacherassignments',
})
export class TeacherAssignment {
  @Prop({
    type: Types.ObjectId,
    ref: 'Teacher',
    required: true,
  })
  teacherId: Types.ObjectId;

  @Prop({
    type: Types.ObjectId,
    ref: 'SchoolClass',
    required: true,
  })
  classId: Types.ObjectId;

  @Prop({
    type: Types.ObjectId,
    ref: 'Subject',
    required: true,
  })
  subjectId: Types.ObjectId;

  @Prop({
    type: Types.ObjectId,
    ref: 'AcademicYear',
    required: true,
  })
  academicYearId: Types.ObjectId;

  @Prop({ default: true })
  isActive: boolean;

  @Prop({ trim: true })
  remarks?: string;
}

export const TeacherAssignmentSchema =
  SchemaFactory.createForClass(TeacherAssignment);

TeacherAssignmentSchema.index(
  {
    teacherId: 1,
    classId: 1,
    subjectId: 1,
    academicYearId: 1,
  },
  { unique: true },
);
