
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import type { HydratedDocument } from 'mongoose';

export type ParentStudentDocument =
  HydratedDocument<ParentStudent>;

export enum ParentRelationship {
  FATHER = 'father',
  MOTHER = 'mother',
  STEP_FATHER = 'step_father',
  STEP_MOTHER = 'step_mother',
  GUARDIAN = 'guardian',
  GRANDPARENT = 'grandparent',
  UNCLE = 'uncle',
  AUNT = 'aunt',
  SIBLING = 'sibling',
  OTHER = 'other',
  NEIGHBOR = 'neighbor',
}

@Schema({
  timestamps: true,
  collection: 'parent_student_links',
})
export class ParentStudent {
  @Prop({
    type: Types.ObjectId,
    ref: 'User',
    required: true,
  })
  parentUserId: Types.ObjectId;

  @Prop({
    type: Types.ObjectId,
    ref: 'Student',
    required: true,
  })
  studentId: Types.ObjectId;

  @Prop({
    type: String,
    enum: ParentRelationship,
    required: true,
  })
  relationship: ParentRelationship;

  @Prop({
    type: Boolean,
    default: false,
  })
  isPrimaryContact: boolean;

  @Prop({
    type: Boolean,
    default: true,
  })
  canViewResults: boolean;

  @Prop({
    type: Boolean,
    default: true,
  })
  canViewAttendance: boolean;

  @Prop({
    type: Boolean,
    default: true,
  })
  canReceiveNotifications: boolean;

  @Prop({
    type: Boolean,
    default: true,
  })
  isActive: boolean;

  @Prop({
    type: String,
    trim: true,
    maxlength: 250,
  })
  remarks?: string;
}

export const ParentStudentSchema =
  SchemaFactory.createForClass(ParentStudent);

// Prevent duplicate parent-student relationships.
ParentStudentSchema.index(
  {
    parentUserId: 1,
    studentId: 1,
  },
  {
    unique: true,
  },
);

// Find all parents linked to a student.
ParentStudentSchema.index({
  studentId: 1,
  isActive: 1,
});

// Find all students linked to a parent.
ParentStudentSchema.index({
  parentUserId: 1,
  isActive: 1,
});

// Allow only one primary contact per student.
ParentStudentSchema.index(
  {
    studentId: 1,
  },
  {
    unique: true,
    partialFilterExpression: {
      isPrimaryContact: true,
    },
  },
);
