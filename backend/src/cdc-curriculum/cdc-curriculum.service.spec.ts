import { BadRequestException } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import { Types } from 'mongoose';
import { CurriculumSource } from '../learning-activities/schemas/learning-activity.schema.js';
import {
  CdcCurriculumCompetency, CdcCurriculumDomain, CdcCurriculumLesson,
  CdcCurriculumSubject, CdcCurriculumTheme, CdcCurriculumTopic, CdcCurriculumUnit,
} from './schemas/cdc-curriculum.schema.js';
import { CdcCurriculumService } from './cdc-curriculum.service.js';

describe('CdcCurriculumService structure provenance', () => {
  const sourceModel = { findById: vi.fn() };
  const domainModel = { create: vi.fn(), find: vi.fn() };
  const competencyModel = { create: vi.fn(), find: vi.fn() };
  const themeModel = { create: vi.fn(), find: vi.fn() };
  const subjectModel = { find: vi.fn() };
  const unitModel = { find: vi.fn() };
  const lessonModel = { find: vi.fn() };
  const topicModel = { find: vi.fn() };
  let service: CdcCurriculumService;

  const dto = (sourceId: string) => ({
    sourceId,
    sourceCode: 'CDC-ECED',
    sourceVersion: '2082',
    educationLevel: 'ECED',
    grade: 0,
    code: 'DOMAIN-01',
    title: 'Foundational development',
    sourceLocation: { page: 12 },
  });

  const mockSourceLookup = (source: unknown) => {
    sourceModel.findById.mockReturnValue({
      select: vi.fn().mockReturnThis(),
      lean: vi.fn().mockReturnValue({ exec: vi.fn().mockResolvedValue(source) }),
    });
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CdcCurriculumService,
        { provide: getModelToken(CurriculumSource.name), useValue: sourceModel },
        { provide: getModelToken(CdcCurriculumSubject.name), useValue: subjectModel },
        { provide: getModelToken(CdcCurriculumUnit.name), useValue: unitModel },
        { provide: getModelToken(CdcCurriculumLesson.name), useValue: lessonModel },
        { provide: getModelToken(CdcCurriculumTopic.name), useValue: topicModel },
        { provide: getModelToken(CdcCurriculumDomain.name), useValue: domainModel },
        { provide: getModelToken(CdcCurriculumCompetency.name), useValue: competencyModel },
        { provide: getModelToken(CdcCurriculumTheme.name), useValue: themeModel },
      ],
    }).compile();
    service = module.get<CdcCurriculumService>(CdcCurriculumService);
  });

  it('rejects a missing or inactive curriculum source', async () => {
    mockSourceLookup(null);
    await expect(service.createStructure('domain', dto(new Types.ObjectId().toString())))
      .rejects.toBeInstanceOf(BadRequestException);
    expect(domainModel.create).not.toHaveBeenCalled();
  });

  it('rejects source-code mismatches', async () => {
    mockSourceLookup({ sourceCode: 'CDC-ECED-OLD', isActive: true, curriculumVersion: '2082' });
    await expect(service.createStructure('domain', dto(new Types.ObjectId().toString())))
      .rejects.toBeInstanceOf(BadRequestException);
    expect(domainModel.create).not.toHaveBeenCalled();
  });

  it('rejects a version that differs from the registered source version', async () => {
    mockSourceLookup({ sourceCode: 'CDC-ECED', isActive: true, curriculumVersion: '2077' });
    await expect(service.createStructure('domain', dto(new Types.ObjectId().toString())))
      .rejects.toBeInstanceOf(BadRequestException);
    expect(domainModel.create).not.toHaveBeenCalled();
  });

  it('accepts a matching active ECED source and preserves grade zero', async () => {
    const sourceId = new Types.ObjectId();
    mockSourceLookup({ sourceCode: 'CDC-ECED', isActive: true, curriculumVersion: '2082' });
    domainModel.create.mockResolvedValue({ domainCode: 'DOMAIN-01' });

    await service.createStructure('domain', dto(sourceId.toString()));

    expect(domainModel.create).toHaveBeenCalledWith(expect.objectContaining({
      sourceId,
      sourceCode: 'CDC-ECED',
      sourceVersion: '2082',
      educationLevel: 'ECED',
      grade: 0,
    }));
  });

  it('rejects invalid source identifiers before querying MongoDB', async () => {
    await expect(service.createStructure('domain', dto('not-an-object-id')))
      .rejects.toBeInstanceOf(BadRequestException);
    expect(sourceModel.findById).not.toHaveBeenCalled();
  });
});
