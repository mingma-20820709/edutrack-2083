
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import type { HydratedDocument } from 'mongoose';

export type UserDocument = HydratedDocument<User>;

export enum UserRole {
  ADMIN = 'admin',
  ACADEMIC_COORDINATOR = 'academic_coordinator',
  ECA_COORDINATOR = 'eca_coordinator',
  ACADEMIC_HEAD = 'academic_head',
  PRINCIPAL = 'principal',
  EXAM_COORDINATOR = 'exam_coordinator',
  QUIZ_CLUB_COACH = 'quiz_club_coach',
  QUIZ_COORDINATOR = 'quiz_coordinator',
  QUIZ_ORGANIZER = 'quiz_organizer',
  HOUSE_COORDINATOR = 'house_coordinator',
  DANCE_COACH = 'dance_coach',
  SPORTS_COACH = 'sports_coach',
  LEVEL_COORDINATOR = 'level_coordinator',
  MANAGER = 'manager',
  TEACHER = 'teacher',
  STUDENT = 'student',
  PARENT = 'parent',
}

export enum AttendanceLevel {
  NURSERY_TO_3 = 'nursery_to_3',
  GRADES_4_TO_7 = 'grades_4_to_7',
  GRADES_8_TO_10 = 'grades_8_to_10',
}

export const TEACHING_STAFF_ROLES = [
  UserRole.TEACHER,
  UserRole.ECA_COORDINATOR,
  UserRole.QUIZ_CLUB_COACH,
  UserRole.DANCE_COACH,
  UserRole.SPORTS_COACH,
] as const;

export const ACADEMIC_STAFF_ROLES = [
  UserRole.ADMIN,
  UserRole.ACADEMIC_COORDINATOR,
  UserRole.ACADEMIC_HEAD,
  UserRole.PRINCIPAL,
  UserRole.EXAM_COORDINATOR,
] as const;

@Schema({ timestamps: true, collection: 'users' })
export class User {
  schoolId: Types.ObjectId;

  @Prop({
    type: String,
    lowercase: true,
    trim: true,
  })
  email?: string;

  @Prop({
    type: String,
    required: true,
    select: false,
  })
  passwordHash: string;

  @Prop({
    type: String,
    enum: UserRole,
    required: true,
  })
  role: UserRole;

  @Prop({ type: String, enum: AttendanceLevel })
  attendanceLevel?: AttendanceLevel;

  @Prop({
    type: String,
    trim: true,
  })
  username?: string;

  @Prop({
    type: String,
    trim: true,
    maxlength: 100,
  })
  displayName?: string;

  @Prop({ type: String, trim: true, maxlength: 120 })
  displayNameNepali?: string;

  @Prop({
    type: String,
    trim: true,
  })
  phoneNumber?: string;

  @Prop({
    type: String,
    trim: true,
  })
  spouseName?: string;

  @Prop({
    type: String,
    trim: true,
  })
  spousePhoneNumber?: string;

  @Prop({ type: String, trim: true, maxlength: 100 })
  occupation?: string;

  @Prop({ type: String, trim: true, maxlength: 100 })
  employerName?: string;

  @Prop({ type: String, trim: true, maxlength: 250 })
  workplaceAddress?: string;

  @Prop({ type: String, trim: true, maxlength: 250 })
  permanentAddress?: string;

  @Prop({ type: String, trim: true, maxlength: 250 })
  temporaryAddress?: string;

  @Prop({ type: String, trim: true, maxlength: 100 })
  spouseOccupation?: string;

  @Prop({ type: String, trim: true, maxlength: 100 })
  spouseEmployerName?: string;

  @Prop({ type: String, trim: true, maxlength: 250 })
  spouseWorkplaceAddress?: string;

  @Prop({ type: String, trim: true, maxlength: 500 })
  profileImage?: string;

  @Prop({ type: Boolean, default: true })
  isActive: boolean;

  @Prop({ type: Boolean, default: false })
  isEmailVerified: boolean;

  @Prop({ type: Boolean, default: false })
  isPhoneVerified: boolean;

  @Prop({ type: Boolean, default: false })
  mustChangePassword: boolean;

  @Prop({ type: Date })
  lastLogin?: Date;

  @Prop({ type: Date, select: false })
  passwordChangedAt?: Date;

  @Prop({ type: String, select: false })
  refreshTokenHash?: string;
}

export const UserSchema = SchemaFactory.createForClass(User);

// Email is optional, but any supplied email must be unique.
UserSchema.index(
  { email: 1 },
  {
    unique: true,
    sparse: true,
  },
);

// Usernames are also unique when supplied.
UserSchema.index(
  { username: 1 },
  {
    unique: true,
    sparse: true,
  },
);
