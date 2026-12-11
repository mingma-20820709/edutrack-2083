import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { skipSchoolTenant } from '../../schools/school-tenant.plugin.js';

export const SELECTION_METHODS = ['registration', 'written_test', 'teacher_selection'] as const;
export type SelectionMethod = (typeof SELECTION_METHODS)[number];

export const TIE_BREAKER_RULES = ['earliest_submission', 'higher_accuracy', 'manual'] as const;
export type TieBreakerRule = (typeof TIE_BREAKER_RULES)[number];

@Schema({ _id: false })
export class GroupApplicant {
  @Prop({ required: true, type: Types.ObjectId, ref: 'Student' })
  studentId: Types.ObjectId;

  @Prop({ required: true, trim: true, maxlength: 120 })
  studentName: string;

  @Prop({ trim: true, maxlength: 60 })
  className?: string;

  @Prop({ default: () => new Date() })
  appliedAt: Date;

  @Prop({ type: Number })
  score?: number;

  @Prop({ type: Number })
  accuracy?: number;

  @Prop({ type: Number })
  timeTakenSeconds?: number;

  @Prop({ type: Number, min: 1 })
  rank?: number;

  @Prop({ type: String, enum: ['applied', 'selected', 'waitlisted', 'rejected'], default: 'applied' })
  status: 'applied' | 'selected' | 'waitlisted' | 'rejected';

  @Prop({ default: false })
  isCaptain: boolean;

  @Prop({ default: false })
  isViceCaptain: boolean;
}
export const GroupApplicantSchema = SchemaFactory.createForClass(GroupApplicant);
skipSchoolTenant(GroupApplicantSchema);

@Schema({ timestamps: true, collection: 'competition_groups' })
export class CompetitionGroup {
  @Prop({ required: true, trim: true, maxlength: 100 })
  name: string;

  @Prop({ trim: true, uppercase: true, maxlength: 20 })
  code?: string;

  @Prop({ trim: true, maxlength: 500 })
  description?: string;

  @Prop({ trim: true, maxlength: 30, default: 'indigo' })
  color: string;

  @Prop({ type: Types.ObjectId, ref: 'QuizEvent' })
  eventId?: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'AcademicYear' })
  academicYearId?: Types.ObjectId;

  @Prop({ trim: true, maxlength: 80 })
  competitionCategory?: string;

  @Prop({ type: Number, min: 1, default: 1 })
  minMembers: number;

  @Prop({ type: Number, min: 1, max: 100, default: 8 })
  maxMembers: number;

  @Prop({ type: Types.ObjectId, ref: 'Student' })
  captainId?: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Student' })
  viceCaptainId?: Types.ObjectId;

  @Prop({ type: String, enum: SELECTION_METHODS, default: 'registration' })
  selectionMethod: SelectionMethod;

  @Prop({ type: String, enum: TIE_BREAKER_RULES, default: 'earliest_submission' })
  tieBreakerRule: TieBreakerRule;

  @Prop({ type: Number, min: 0, default: 0 })
  minQualifyingMarks: number;

  @Prop({ default: true })
  autoSelect: boolean;

  @Prop({ type: Types.ObjectId, ref: 'Quiz' })
  selectionQuizId?: Types.ObjectId;

  @Prop({ type: String, enum: ['draft', 'approved'], default: 'approved' })
  approvalStatus: 'draft' | 'approved';

  @Prop({ default: true })
  isActive: boolean;

  @Prop({ required: true, type: Types.ObjectId, ref: 'User' })
  createdBy: Types.ObjectId;

  @Prop({ type: [GroupApplicantSchema], default: [] })
  applicants: GroupApplicant[];
}

export const CompetitionGroupSchema = SchemaFactory.createForClass(CompetitionGroup);
CompetitionGroupSchema.index({ eventId: 1, isActive: 1 });
