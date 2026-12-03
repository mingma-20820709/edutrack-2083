import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';

@Schema({ timestamps: true, collection: 'student_status_history' })
export class StudentStatusHistory {
  @Prop({ type: Types.ObjectId, ref: 'Student', required: true })
  studentId: Types.ObjectId;

  @Prop({ type: String, required: true })
  status: string;

  @Prop({ type: String })
  previousStatus?: string;

  @Prop({ type: Types.ObjectId, ref: 'SchoolClass' })
  classId?: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'AcademicYear' })
  academicYearId?: Types.ObjectId;

  @Prop({ type: String, trim: true })
  reason?: string;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  changedBy: Types.ObjectId;
}

export const StudentStatusHistorySchema =
  SchemaFactory.createForClass(StudentStatusHistory);

StudentStatusHistorySchema.index({ studentId: 1, createdAt: -1 });
