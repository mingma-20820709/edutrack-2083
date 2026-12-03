import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Student } from '../students/schemas/student.schema.js';
import { StudentStatusHistory } from './schemas/student-status-history.schema.js';

@Injectable()
export class StudentHistoryService {
  constructor(
    @InjectModel(Student.name) private readonly studentModel: Model<Student>,
    @InjectModel(StudentStatusHistory.name)
    private readonly historyModel: Model<StudentStatusHistory>,
  ) {}

  async changeStatus(dto: {
    studentId: string;
    status: string;
    reason?: string;
    classId?: string;
    academicYearId?: string;
  }, changedBy: string) {
    const student = await this.studentModel.findById(dto.studentId);
    if (!student) throw new NotFoundException('Student not found');
    const previousStatus = student.status;
    student.status = dto.status as Student['status'];
    await student.save();
    return this.historyModel.create({
      studentId: new Types.ObjectId(dto.studentId),
      status: dto.status,
      previousStatus,
      classId: dto.classId ? new Types.ObjectId(dto.classId) : undefined,
      academicYearId: dto.academicYearId ? new Types.ObjectId(dto.academicYearId) : undefined,
      reason: dto.reason,
      changedBy: new Types.ObjectId(changedBy),
    });
  }

  async getHistory(studentId: string) {
    return this.historyModel.find({ studentId: new Types.ObjectId(studentId) })
      .sort({ createdAt: -1 })
      .lean();
  }
}
