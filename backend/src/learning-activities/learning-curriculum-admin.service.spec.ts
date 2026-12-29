import { BadRequestException } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import { Types } from 'mongoose';
import { CurriculumSource, LearningIndicator, LearningOutcome } from './schemas/learning-activity.schema.js';
import { LearningCurriculumAdminService } from './learning-curriculum-admin.service.js';

describe('LearningCurriculumAdminService', () => {
  const sources = { findById: vi.fn() };
  const outcomes = { create: vi.fn(), findById: vi.fn(), findByIdAndUpdate: vi.fn() };
  const indicators = { create: vi.fn(), findByIdAndUpdate: vi.fn(), updateMany: vi.fn() };
  let service: LearningCurriculumAdminService;

  const sourceId = new Types.ObjectId();
  const outcomeId = new Types.ObjectId();
  const sourceLookup = (value: unknown) => sources.findById.mockReturnValue({
    select: vi.fn().mockReturnThis(),
    lean: vi.fn().mockReturnValue({ exec: vi.fn().mockResolvedValue(value) }),
  });

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        LearningCurriculumAdminService,
        { provide: getModelToken(CurriculumSource.name), useValue: sources },
        { provide: getModelToken(LearningOutcome.name), useValue: outcomes },
        { provide: getModelToken(LearningIndicator.name), useValue: indicators },
      ],
    }).compile();
    service = module.get(LearningCurriculumAdminService);
  });

  it('rejects a grade-zero outcome outside ECED', async () => {
    await expect(service.createOutcome({
      sourceId: sourceId.toString(), sourceCode: 'CDC-ECED', sourceVersion: '2082',
      grade: 0, educationLevel: 'BASIC', subjectCode: 'ECD', subjectName: 'Development',
      outcomeCode: 'ECD-01', indicator: 'Legacy indicator', sourceLocation: { pdfPage: 1 },
    })).rejects.toBeInstanceOf(BadRequestException);
    expect(sources.findById).not.toHaveBeenCalled();
  });

  it('validates source provenance and preserves an explicit CDC outcome code', async () => {
    sourceLookup({ sourceCode: 'CDC-ECED', curriculumVersion: '2082', isActive: true });
    outcomes.create.mockResolvedValue({ outcomeCode: 'ECED-OUT-01', grade: 0 });
    await service.createOutcome({
      sourceId: sourceId.toString(), sourceCode: 'cdc-eced', sourceVersion: '2082',
      grade: 0, educationLevel: 'ECED', subjectCode: 'ecd', subjectName: 'Development',
      outcomeCode: 'eced-out-01', indicator: 'Legacy indicator', sourceLocation: { pdfPage: 1 },
    });
    expect(outcomes.create).toHaveBeenCalledWith(expect.objectContaining({
      outcomeCode: 'ECED-OUT-01', sourceId, sourceCode: 'CDC-ECED', grade: 0, educationLevel: 'ECED',
    }));
  });

  it('rejects indicators whose linked outcome is missing or inactive', async () => {
    outcomes.findById.mockReturnValue({ lean: vi.fn().mockReturnValue({ exec: vi.fn().mockResolvedValue(null) }) });
    await expect(service.createIndicator({
      outcomeId: outcomeId.toString(), indicatorCode: 'IND-01', order: 1,
      statement: 'Identifies patterns', sourceLocation: { pdfPage: 2 },
    })).rejects.toBeInstanceOf(BadRequestException);
    expect(indicators.create).not.toHaveBeenCalled();
  });

  it('inherits provenance and grade from its active linked outcome', async () => {
    outcomes.findById.mockReturnValue({
      lean: vi.fn().mockReturnValue({ exec: vi.fn().mockResolvedValue({
        _id: outcomeId, sourceId, sourceCode: 'CDC-ECED', sourceVersion: '2082',
        grade: 0, educationLevel: 'ECED', isActive: true,
      }) }),
    });
    sourceLookup({ sourceCode: 'CDC-ECED', curriculumVersion: '2082', isActive: true });
    indicators.create.mockResolvedValue({ indicatorCode: 'IND-01' });
    await service.createIndicator({
      outcomeId: outcomeId.toString(), indicatorCode: 'ind-01', order: 1,
      statement: 'Identifies patterns', sourceLocation: { pdfPage: 2 },
    });
    expect(indicators.create).toHaveBeenCalledWith(expect.objectContaining({
      outcomeId, sourceId, sourceCode: 'CDC-ECED', sourceVersion: '2082',
      grade: 0, educationLevel: 'ECED', indicatorCode: 'ind-01',
    }));
  });

  it('archives an outcome and deactivates its indicators', async () => {
    const archived = { _id: outcomeId };
    outcomes.findByIdAndUpdate.mockReturnValue({ exec: vi.fn().mockResolvedValue(archived) });
    indicators.updateMany.mockReturnValue({ exec: vi.fn().mockResolvedValue({ modifiedCount: 2 }) });
    await service.archiveOutcome(outcomeId.toString());
    expect(indicators.updateMany).toHaveBeenCalledWith({ outcomeId }, { isActive: false });
  });
});
