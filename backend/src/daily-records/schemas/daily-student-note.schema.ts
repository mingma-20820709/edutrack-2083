import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import type { HydratedDocument } from 'mongoose';

@Schema({ _id: false })
export class DailyDisciplineObservation {
  @Prop({ required: true, trim: true, maxlength: 80 })
  category: string;

  @Prop({ required: true, trim: true, maxlength: 1200 })
  observation: string;

  @Prop({ type: Boolean, default: false })
  positive: boolean;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  recordedBy: Types.ObjectId;

  @Prop({ type: Date, required: true })
  observedAt: Date;
}
export const DailyDisciplineObservationSchema = SchemaFactory.createForClass(DailyDisciplineObservation);

@Schema({ timestamps: true, collection: 'dailystudentnotes' })
export class DailyStudentNote {
  @Prop({ type: Types.ObjectId, ref: 'Student', required: true, index: true })
  studentId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'SchoolClass', required: true, index: true })
  classId: Types.ObjectId;

  @Prop({ required: true, match: /^\\d{4}-\\d{2}-\\d{2}$/ })
  dateKey: string;

  @Prop({ trim: true, maxlength: 3000 })
  teacherRemarks?: string;

  @Prop({ type: [DailyDisciplineObservationSchema], default: [] })
  disciplineObservations: DailyDisciplineObservation[];

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  updatedBy: Types.ObjectId;

  createdAt?: Date;
  updatedAt?: Date;
}
export type DailyStudentNoteDocument = HydratedDocument<DailyStudentNote>;
export const DailyStudentNoteSchema = SchemaFactory.createForClass(DailyStudentNote);
DailyStudentNoteSchema.index({ studentId: 1, classId: 1, dateKey: 1 }, { unique: true });
