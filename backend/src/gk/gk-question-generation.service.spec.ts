import { BadRequestException } from '@nestjs/common';
import { Types } from 'mongoose';
import { GkQuestionGenerationService } from './gk-question-generation.service.js';

describe('GkQuestionGenerationService', () => {
  const snapshotModel: any = { findById: vi.fn() };
  const definitionModel: any = { exists: vi.fn() };
  const templateModel: any = { findOne: vi.fn() };
  const categoryModel: any = { findOne: vi.fn() };
  const entityModel: any = { find: vi.fn() };
  const knowledgeModel: any = { find: vi.fn() };
  const geographicProfileModel: any = { find: vi.fn() };
  const sourceModel: any = { find: vi.fn() };
  const questionModel: any = { find: vi.fn(), insertMany: vi.fn() };
  const jobModel: any = vi.fn().mockImplementation(function (this: any, data: any) {
    Object.assign(this, data);
    this.save = vi.fn().mockResolvedValue(this);
  });
  let service: GkQuestionGenerationService;

  const chain = (value: any) => ({ lean: vi.fn().mockResolvedValue(value) });
  const selectChain = (value: any) => ({ select: vi.fn().mockReturnValue(chain(value)) });

  beforeEach(() => {
    vi.clearAllMocks();
    service = new GkQuestionGenerationService(
      snapshotModel, definitionModel, templateModel, jobModel, questionModel, knowledgeModel, entityModel, categoryModel, geographicProfileModel, sourceModel,
    );
  });

  it('creates pending MCQs from a published snapshot and retains all fact provenance', async () => {
    const entityIds = Array.from({ length: 4 }, () => new Types.ObjectId());
    const recordIds = Array.from({ length: 4 }, () => new Types.ObjectId());
    const snapshotId = new Types.ObjectId();
    const templateId = new Types.ObjectId();
    const categoryId = new Types.ObjectId();
    const userId = new Types.ObjectId();
    const referenceDate = new Date('2026-01-01T00:00:00.000Z');
    const rankedEntities = entityIds.map((entityId, index) => ({
      entityId, rank: [1, 1, 3, 4][index], measuredValue: [100, 100, 80, 70][index], unit: 'km2',
      knowledgeRecordIds: [recordIds[index]],
    }));
    snapshotModel.findById.mockReturnValue(chain({
      _id: snapshotId, verificationStatus: 'verified', publicationStatus: 'published',
      comparisonDefinitionId: new Types.ObjectId(), comparisonCode: 'COUNTRY_AREA',
      scope: 'WORLD', entityType: 'COUNTRY', metric: 'AREA', referenceDate, rankedEntities,
    }));
    templateModel.findOne.mockReturnValue(chain({
      _id: templateId, isActive: true, knowledgeScopes: ['WORLD'], applicableEntityTypes: ['COUNTRY'],
      questionType: 'mcq', answerPredicate: 'ENTITY_NAME', allowedDifficulties: ['easy', 'medium'],
      questionPattern: { english: 'Which {entityType} ranks {rank} for {metric} in the {scope} comparison?' },
    }));
    categoryModel.findOne.mockReturnValue(chain({ _id: categoryId, parentId: null, knowledgeScope: 'WORLD' }));
    entityModel.find.mockReturnValue(selectChain(entityIds.map((id, index) => ({
      _id: id, names: { primary: ['Aland', 'Bordia', 'Caspia', 'Doria'][index], english: ['Aland', 'Bordia', 'Caspia', 'Doria'][index] },
    }))));
    knowledgeModel.find.mockReturnValue(selectChain(recordIds.map((_id) => ({
      _id, sources: [{ name: 'Official statistics', url: 'https://example.org/statistics' }],
    }))));
    questionModel.find.mockReturnValue(selectChain([]));
    questionModel.insertMany.mockImplementation(async (items: any[]) => items.map((item, index) => ({ ...item, _id: new Types.ObjectId(), index })));

    const result = await service.generateFromComparison({
      snapshotId: String(snapshotId), templateId: String(templateId), categoryId: String(categoryId),
      requestedCount: 2, difficulty: 'medium',
    }, String(userId));

    expect(questionModel.insertMany).toHaveBeenCalledTimes(1);
    expect(questionModel.insertMany.mock.calls[0][0]).toHaveLength(2);
    expect(questionModel.insertMany.mock.calls[0][0][0]).toEqual(expect.objectContaining({
      status: 'pending', verificationStatus: 'needs_review', difficulty: 'medium',
      knowledgeRecordIds: recordIds, categoryId, generationKey: expect.stringContaining('comparison:'),
    }));
    expect(questionModel.insertMany.mock.calls[0][0][0].text).toContain('ranks 3');
    expect(questionModel.insertMany.mock.calls[0][0][0].correctAnswer).toBe('Caspia');
    expect(questionModel.insertMany.mock.calls[0][0][0].options).toHaveLength(4);
    expect(questionModel.insertMany.mock.calls[0][0][0].options.filter((option: any) => option.isCorrect)).toHaveLength(1);
    expect(result.job.status).toBe('completed');
    expect(result.job.generatedCount).toBe(2);

    questionModel.find.mockReturnValue(selectChain(entityIds.slice(2, 4).map((entityId) => ({
      generationKey: `comparison:${snapshotId}:template:${templateId}:category:${categoryId}:subcategory:none:topic:none:entity:${entityId}`,
    }))));
    await expect(service.generateFromComparison({
      snapshotId: String(snapshotId), templateId: String(templateId), categoryId: String(categoryId),
      requestedCount: 2, difficulty: 'medium',
    }, String(userId))).rejects.toThrow(/already been generated/);
    expect(questionModel.insertMany).toHaveBeenCalledTimes(1);
  });

  it('refuses to generate from an unpublished comparison snapshot', async () => {
    snapshotModel.findById.mockReturnValue(chain({
      verificationStatus: 'unverified', publicationStatus: 'pending',
    }));
    templateModel.findOne.mockReturnValue(chain({}));
    categoryModel.findOne.mockReturnValue(chain({}));

    await expect(service.generateFromComparison({
      snapshotId: String(new Types.ObjectId()), templateId: String(new Types.ObjectId()),
      categoryId: String(new Types.ObjectId()), requestedCount: 1,
    }, String(new Types.ObjectId()))).rejects.toBeInstanceOf(BadRequestException);
    expect(questionModel.insertMany).not.toHaveBeenCalled();
  });
});
