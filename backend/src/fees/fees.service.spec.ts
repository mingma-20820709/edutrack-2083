import { ConflictException } from '@nestjs/common';
import type { Model } from 'mongoose';
import { Types } from 'mongoose';
import { FeesService } from './fees.service.js';
import { Fee } from './schemas/fee.schema.js';
import { FeePayment } from './schemas/fee-payment.schema.js';
import { Student } from '../students/schemas/student.schema.js';
import { SchoolClass } from '../classes/schemas/class.schema.js';
import { AcademicYear } from '../academic-years/schemas/academic-year.schema.js';

describe('FeesService', () => {
  const feeId = new Types.ObjectId();
  const feeModel = {
    findById: vi.fn(),
    findOneAndUpdate: vi.fn(),
    updateOne: vi.fn(),
  };
  const paymentModel = { create: vi.fn() };
  let service: FeesService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new FeesService(
      feeModel as unknown as Model<Fee>,
      paymentModel as unknown as Model<FeePayment>,
      {} as Model<Student>,
      {} as Model<SchoolClass>,
      {} as Model<AcademicYear>,
    );
    feeModel.findById.mockReturnValue({
      exec: vi.fn().mockResolvedValue({
        _id: feeId,
        studentId: new Types.ObjectId(),
        amount: 100,
        paidAmount: 80,
      }),
    });
  });

  it('rejects a payment that would exceed the remaining balance', async () => {
    feeModel.findOneAndUpdate.mockReturnValue({
      exec: vi.fn().mockResolvedValue(null),
    });

    await expect(service.recordPayment(
      feeId.toString(),
      { amount: 30 },
      new Types.ObjectId().toString(),
    )).rejects.toBeInstanceOf(ConflictException);

    expect(paymentModel.create).not.toHaveBeenCalled();
  });

  it('records a payment after atomically applying the balance update', async () => {
    const updatedFee = {
      _id: feeId,
      studentId: new Types.ObjectId(),
      amount: 100,
      paidAmount: 100,
    };
    const updateResult = { exec: vi.fn().mockResolvedValue({ modifiedCount: 1 }) };
    feeModel.findOneAndUpdate.mockReturnValue({
      exec: vi.fn().mockResolvedValue(updatedFee),
    });
    feeModel.updateOne.mockReturnValue(updateResult);
    paymentModel.create.mockResolvedValue({ _id: new Types.ObjectId() });

    await service.recordPayment(
      feeId.toString(),
      { amount: 20, paymentMethod: 'cash' },
      new Types.ObjectId().toString(),
    );

    expect(feeModel.findOneAndUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        _id: feeId,
        paidAmount: 80,
        $expr: expect.any(Object),
      }),
      { $inc: { paidAmount: 20 } },
      { returnDocument: 'after' },
    );
    expect(paymentModel.create).toHaveBeenCalledTimes(1);
  });
});
