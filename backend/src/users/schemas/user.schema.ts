
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import type { HydratedDocument } from 'mongoose';

export type UserDocument = HydratedDocument<User>;

export enum UserRole {
  ADMIN = 'admin',
  ACADEMIC_COORDINATOR = 'academic_coordinator',
  MANAGER = 'manager',
  TEACHER = 'teacher',
  STUDENT = 'student',
  PARENT = 'parent',
}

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
