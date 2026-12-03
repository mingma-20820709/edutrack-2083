import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Fee, FeeCategory, FeeStatus } from './schemas/fee.schema.js';
import { FeePayment } from './schemas/fee-payment.schema.js';
import { Student } from '../students/schemas/student.schema.js';
import { SchoolClass } from '../classes/schemas/class.schema.js';
import { AcademicYear, AcademicYearStatus } from '../academic-years/schemas/academic-year.schema.js';

@Injectable()
export class FeesService {
  constructor(
    @InjectModel(Fee.name) private readonly feeModel: Model<Fee>,
    @InjectModel(FeePayment.name) private readonly paymentModel: Model<FeePayment>,
    @InjectModel(Student.name) private readonly studentModel: Model<Student>,
    @InjectModel(SchoolClass.name) private readonly classModel: Model<SchoolClass>,
    @InjectModel(AcademicYear.name) private readonly academicYearModel: Model<AcademicYear>,
  ) {}

  createCharge(dto: {
    studentId: string;
    academicYearId: string;
    classId?: string;
    category: FeeCategory;
    month?: string;
    amount: number;
    dueDate?: string;
    description?: string;
  }) {
    if (dto.amount <= 0) throw new BadRequestException('Amount must be greater than zero');
    if (dto.category === 'monthly_fee' && !dto.month) {
      throw new BadRequestException('Month is required for a monthly fee');
    }
    return this.createChargeRecord(dto);
  }

  private async createChargeRecord(dto: {
    studentId: string;
    academicYearId: string;
    classId?: string;
    category: FeeCategory;
    month?: string;
    amount: number;
    dueDate?: string;
    description?: string;
  }) {
    const [student, academicYear] = await Promise.all([
      this.studentModel.findById(dto.studentId).lean(),
      this.academicYearModel.findById(dto.academicYearId).lean(),
    ]);
    if (!student) throw new NotFoundException('Student not found');
    if (!academicYear) throw new NotFoundException('Academic year not found');
    if (academicYear.status === AcademicYearStatus.COMPLETED) {
      throw new BadRequestException('Cannot add charges to a completed academic year');
    }

    if (dto.classId) {
      const schoolClass = await this.classModel.findById(dto.classId).lean();
      if (!schoolClass || !schoolClass.isActive) throw new NotFoundException('Active class not found');
      if (schoolClass.academicYear !== academicYear.name) {
        throw new BadRequestException('The selected class does not belong to the selected academic year');
      }
    }

    try {
      return await this.feeModel.create({
        studentId: new Types.ObjectId(dto.studentId),
        academicYearId: new Types.ObjectId(dto.academicYearId),
        classId: dto.classId ? new Types.ObjectId(dto.classId) : undefined,
        category: dto.category,
        month: dto.month,
        amount: dto.amount,
        paidAmount: 0,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : undefined,
        description: dto.description?.trim(),
        status: 'due',
      });
    } catch (error) {
      if (error && typeof error === 'object' && Reflect.get(error, 'code') === 11000) {
        throw new ConflictException('A monthly fee has already been created for this student and month');
      }
      throw error;
    }
  }

  async recordPayment(
    feeId: string,
    dto: { amount: number; paymentMethod?: string; receiptNumber?: string; remarks?: string },
    receivedBy: string,
  ) {
    if (dto.amount <= 0) throw new BadRequestException('Payment amount must be greater than zero');
    if (!Types.ObjectId.isValid(feeId)) throw new BadRequestException('Invalid fee ID');
    const fee = await this.feeModel.findById(feeId).exec();
    if (!fee) throw new NotFoundException('Fee charge not found');

    const updatedFee = await this.feeModel.findOneAndUpdate(
      {
        _id: fee._id,
        paidAmount: fee.paidAmount,
        $expr: {
          $lte: [
            { $add: ['$paidAmount', dto.amount] },
            '$amount',
          ],
        },
      },
      { $inc: { paidAmount: dto.amount } },
      { returnDocument: 'after' },
    ).exec();
    if (!updatedFee) {
      throw new ConflictException('This fee changed while the payment was being recorded. Refresh and try again.');
    }

    const paidAmount = updatedFee.paidAmount;
    const status: FeeStatus = paidAmount >= updatedFee.amount ? 'paid' : 'partial';
    await this.feeModel.updateOne(
      { _id: updatedFee._id, paidAmount },
      { $set: { status } },
    ).exec();

    try {
      return await this.paymentModel.create({
        feeId: fee._id,
        studentId: fee.studentId,
        amount: dto.amount,
        paidAt: new Date(),
        paymentMethod: dto.paymentMethod?.trim(),
        receiptNumber: dto.receiptNumber?.trim() || undefined,
        receivedBy: new Types.ObjectId(receivedBy),
        remarks: dto.remarks?.trim(),
      });
    } catch (error) {
      await this.feeModel.updateOne(
        { _id: updatedFee._id, paidAmount: { $gte: dto.amount } },
        [
          {
            $set: {
              paidAmount: { $subtract: ['$paidAmount', dto.amount] },
              status: {
                $cond: [
                  { $lte: [{ $subtract: ['$paidAmount', dto.amount] }, 0] },
                  'due',
                  'partial',
                ],
              },
            },
          },
        ],
      ).exec();
      if (error && typeof error === 'object' && Reflect.get(error, 'code') === 11000) {
        throw new ConflictException('Receipt number has already been used');
      }
      throw error;
    }
  }

  async findByStudent(studentId: string, academicYearId?: string) {
    if (!Types.ObjectId.isValid(studentId)) throw new BadRequestException('Invalid student ID');
    if (academicYearId && !Types.ObjectId.isValid(academicYearId)) {
      throw new BadRequestException('Invalid academic year ID');
    }
    const filter: Record<string, unknown> = {
      studentId: new Types.ObjectId(studentId),
    };
    if (academicYearId) filter.academicYearId = new Types.ObjectId(academicYearId);
    const fees = await this.feeModel.find(filter)
      .sort({ month: 1, createdAt: -1 })
      .lean();
    const feeIds = fees.map((fee) => fee._id);
    const payments = await this.paymentModel.find({ feeId: { $in: feeIds } })
      .populate('receivedBy', 'displayName username')
      .sort({ paidAt: -1 })
      .lean();
    const total = fees.reduce((sum, fee) => sum + fee.amount, 0);
    const paid = fees.reduce((sum, fee) => sum + fee.paidAmount, 0);
    return {
      summary: { total, paid, due: total - paid },
      charges: fees,
      payments,
    };
  }

  findAll(query: { studentId?: string; academicYearId?: string; status?: FeeStatus }) {
    const filter: Record<string, unknown> = {};
    if (query.studentId) {
      if (!Types.ObjectId.isValid(query.studentId)) throw new BadRequestException('Invalid student ID');
      filter.studentId = new Types.ObjectId(query.studentId);
    }
    if (query.academicYearId) {
      if (!Types.ObjectId.isValid(query.academicYearId)) throw new BadRequestException('Invalid academic year ID');
      filter.academicYearId = new Types.ObjectId(query.academicYearId);
    }
    if (query.status) filter.status = query.status;
    return this.feeModel.find(filter).sort({ month: 1, createdAt: -1 }).lean();
  }
}
