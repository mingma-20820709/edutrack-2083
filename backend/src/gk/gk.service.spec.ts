import { BadRequestException } from '@nestjs/common';
import { Types } from 'mongoose';
import type { Model } from 'mongoose';
import { UserRole } from '../users/schemas/user.schema.js';
import { GkService } from './gk.service.js';
import { GkCategory } from './schemas/gk-category.schema.js';
import { GkQuestion } from './schemas/gk-question.schema.js';
import { GkKnowledgeRecord } from './schemas/gk-knowledge-record.schema.js';
import { GkQuestionReport } from './schemas/gk-question-report.schema.js';
import { GkEntity } from './schemas/gk-entity.schema.js';

describe('GkService', () => {
  const categoryModel = { findOne: vi.fn(), find: vi.fn() };
  const questionModel = { findOne: vi.fn(), find: vi.fn(), countDocuments: vi.fn(), insertMany: vi.fn() };
  const knowledgeModel = { findOne: vi.fn(), find: vi.fn(), countDocuments: vi.fn(), exists: vi.fn(), insertMany: vi.fn() };
  const entityModel = { find: vi.fn() };
  const questionReportModel: any = Object.assign(
    vi.fn().mockImplementation(function (this: Record<string, any>, data: Record<string, any>) { Object.assign(this, data); this.save = vi.fn().mockResolvedValue(this); }),
    { findOne: vi.fn(), find: vi.fn(), countDocuments: vi.fn(), findById: vi.fn() },
  );
  let service: GkService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new GkService(
      categoryModel as unknown as Model<GkCategory>,
      questionModel as unknown as Model<GkQuestion>,
      knowledgeModel as unknown as Model<GkKnowledgeRecord>,
      questionReportModel as unknown as Model<GkQuestionReport>,
      entityModel as unknown as Model<GkEntity>,
    );
  });

  it('validates comparison measurements and requires normalized value/unit pairs', () => {
    const validate = (service as any).assertKnowledgeMeasurement.bind(service);
    expect(() => validate({ metric: 'LENGTH', value: 120, unit: 'km' })).not.toThrow();
    expect(() => validate({ metric: 'LENGTH', value: 120, unit: 'km', normalizedValue: 120000 })).toThrow(/both normalizedValue and normalizedUnit/);
    expect(() => validate({ metric: 'LENGTH', value: Number.NaN, unit: 'km' })).toThrow(/finite numeric value/);
  });

  it('requires knowledge entity references to resolve to active canonical entities', async () => {
    const id = new Types.ObjectId();
    entityModel.find.mockReturnValue({
      select: vi.fn().mockReturnValue({ lean: vi.fn().mockResolvedValue([{ _id: id }]) }),
    });
    const validate = (service as any).assertGkEntityReferences.bind(service);
    await expect(validate([String(id)])).resolves.toBeUndefined();
    entityModel.find.mockReturnValue({
      select: vi.fn().mockReturnValue({ lean: vi.fn().mockResolvedValue([]) }),
    });
    await expect(validate([String(id)])).rejects.toThrow(/do not exist or are inactive/);
  });

  it('requires image-based questions to reference an image asset', () => {
    expect(() => (service as any).assertMediaConfiguration('IMAGE', 'image', 'https://cdn.example.test/q.png', 'audio'))
      .toThrow(/must use an image media asset/);
    expect(() => (service as any).assertMediaConfiguration('IMAGE', 'image', '', 'image'))
      .toThrow(/media URL is required/);
    expect(() => (service as any).assertMediaConfiguration('IMAGE', 'image', 'https://cdn.example.test/q.png', 'image'))
      .not.toThrow();
  });

  it('matches non-text presentation types to their media asset types', () => {
    expect(() => (service as any).assertMediaConfiguration('TEXT', 'audio', 'https://cdn.example.test/q.mp3', 'image'))
      .toThrow(/requires a audio media asset/);
    expect(() => (service as any).assertMediaConfiguration('TEXT', 'diagram', 'https://cdn.example.test/q.png', 'image'))
      .not.toThrow();
    expect(() => (service as any).assertMediaConfiguration('TEXT', 'text', undefined, undefined))
      .not.toThrow();
  });

  it('accepts a correction report only for a currently published global question', async () => {
    const questionId = new Types.ObjectId();
    const reporterId = new Types.ObjectId();
    const schoolId = new Types.ObjectId();
    questionModel.findOne.mockReturnValue({ select: vi.fn().mockResolvedValue({ _id: questionId }) });
    questionReportModel.findOne.mockResolvedValue(null);

    const result = await service.createQuestionReport({
      questionId: String(questionId), reason: 'incorrect_fact', details: 'The stated year appears incorrect.',
    }, String(reporterId), String(schoolId), UserRole.TEACHER);

    expect(questionModel.findOne).toHaveBeenCalledWith(expect.objectContaining({
      _id: questionId, scope: 'global', status: 'approved', verificationStatus: 'verified',
    }));
    expect(questionReportModel).toHaveBeenCalledWith(expect.objectContaining({
      questionId, schoolId, reporterId, reporterRole: UserRole.TEACHER,
      reason: 'incorrect_fact', status: 'open',
    }));
    expect(result.details).toBe('The stated year appears incorrect.');
  });

  it('prevents the same reporter from opening a second active report for one question', async () => {
    const questionId = new Types.ObjectId();
    const reporterId = new Types.ObjectId();
    const schoolId = new Types.ObjectId();
    questionModel.findOne.mockReturnValue({ select: vi.fn().mockResolvedValue({ _id: questionId }) });
    questionReportModel.findOne.mockResolvedValue({ _id: new Types.ObjectId(), status: 'open' });

    await expect(service.createQuestionReport({
      questionId: String(questionId), reason: 'incorrect_fact', details: 'Another report.',
    }, String(reporterId), String(schoolId), UserRole.TEACHER)).rejects.toThrow(/already have an open report/);
    expect(questionReportModel).not.toHaveBeenCalled();
  });

  it('does not allow a new GK question to self-certify as verified', async () => {
    await expect(service.create({
      verificationStatus: 'verified',
    } as any, String(new Types.ObjectId()))).rejects.toThrow(/separate verification step/);
    expect(categoryModel.findOne).not.toHaveBeenCalled();
  });

  it('does not allow a new GK question to bypass publication review', async () => {
    await expect(service.create({
      status: 'approved',
    } as any, String(new Types.ObjectId()))).rejects.toThrow(/separate review workflow/);
    expect(categoryModel.findOne).not.toHaveBeenCalled();
  });

  it('does not allow question edits to bypass the dedicated publication review action', async () => {
    await expect(service.update(String(new Types.ObjectId()), {
      status: 'approved',
    } as any)).rejects.toThrow(/dedicated review action/);
    expect(questionModel.findOne).not.toHaveBeenCalled();
  });

  it('invalidates GK question approval when question content is edited', async () => {
    const id = new Types.ObjectId();
    const question: any = {
      _id: id, scope: 'global', categoryId: new Types.ObjectId(),
      type: 'short_answer', options: [], knowledgeRecordIds: [],
      text: 'Old question', correctAnswer: 'Answer',
      sourceName: 'Official source', verificationStatus: 'verified',
      verifiedAt: new Date('2025-01-01T00:00:00.000Z'),
      status: 'approved', reviewedBy: new Types.ObjectId(),
      reviewedAt: new Date('2025-01-02T00:00:00.000Z'),
      save: vi.fn().mockResolvedValue(undefined),
    };
    questionModel.findOne.mockResolvedValue(question);
    vi.spyOn(service as any, 'assertCategory').mockResolvedValue(undefined);
    vi.spyOn(service as any, 'assertApprovedKnowledgeRecords').mockResolvedValue(undefined);

    await service.update(String(id), { text: 'Corrected question' } as any);

    expect(question.text).toBe('Corrected question');
    expect(question.verificationStatus).toBe('needs_review');
    expect(question.verifiedAt).toBeUndefined();
    expect(question.reviewedBy).toBeUndefined();
    expect(question.reviewedAt).toBeUndefined();
    expect(question.status).toBe('pending');
    expect(question.save).toHaveBeenCalledOnce();
  });

  it('requires question edits and re-verification to happen in separate actions', async () => {
    const id = new Types.ObjectId();
    const question: any = {
      _id: id, scope: 'global', categoryId: new Types.ObjectId(),
      type: 'short_answer', options: [], knowledgeRecordIds: [],
      text: 'Original question', correctAnswer: 'Answer',
      sourceName: 'Official source', verificationStatus: 'verified', status: 'approved',
    };
    questionModel.findOne.mockResolvedValue(question);
    vi.spyOn(service as any, 'assertCategory').mockResolvedValue(undefined);
    vi.spyOn(service as any, 'assertApprovedKnowledgeRecords').mockResolvedValue(undefined);

    await expect(service.update(String(id), {
      text: 'Edited question', verificationStatus: 'verified',
    } as any)).rejects.toThrow(/verify the question in a separate action/);
    expect(question.text).toBe('Original question');
  });

  it('uses an explicit as-of date for historical knowledge retrieval', async () => {
    const queryChain: any = {
      sort: vi.fn().mockReturnThis(),
      skip: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      populate: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue([]),
    };
    knowledgeModel.find.mockReturnValue(queryChain);
    knowledgeModel.countDocuments.mockResolvedValue(0);
    const historicalDate = new Date('1990-01-01T00:00:00.000Z');

    await service.knowledgeRecords({ asOf: historicalDate } as any, UserRole.TEACHER);

    const filter = knowledgeModel.find.mock.calls[0][0];
    expect(filter.status).toBe('approved');
    expect(filter.verificationStatus).toBe('verified');
    expect(filter.$and[0].$or[2].validFrom.$lte).toEqual(historicalDate);
    expect(filter.$and[1].$or[2].validUntil.$gte).toEqual(historicalDate);
  });

  it('filters school GK knowledge to approved current facts and preserves the admin review archive', async () => {
    const queryChain: any = {
      sort: vi.fn().mockReturnThis(),
      skip: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      populate: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue([]),
    };
    knowledgeModel.find.mockReturnValue(queryChain);
    knowledgeModel.countDocuments.mockResolvedValue(0);

    await service.knowledgeRecords({} as any, UserRole.TEACHER);

    const publicFilter = knowledgeModel.find.mock.calls[0][0];
    expect(publicFilter.status).toBe('approved');
    expect(publicFilter.verificationStatus).toBe('verified');
    expect(publicFilter.$and).toHaveLength(2);
    expect(publicFilter.$and[0].$or).toEqual([
      { validFrom: { $exists: false } }, { validFrom: null }, { validFrom: { $lte: expect.any(Date) } },
    ]);
    expect(publicFilter.$and[1].$or).toEqual([
      { validUntil: { $exists: false } }, { validUntil: null }, { validUntil: { $gte: expect.any(Date) } },
    ]);

    vi.clearAllMocks();
    const adminChain: any = {
      sort: vi.fn().mockReturnThis(),
      skip: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      populate: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue([]),
    };
    knowledgeModel.find.mockReturnValue(adminChain);
    knowledgeModel.countDocuments.mockResolvedValue(0);
    await service.knowledgeRecords({} as any, UserRole.PLATFORM_ADMIN);
    const adminFilter = knowledgeModel.find.mock.calls[0][0];
    expect(adminFilter.$and).toHaveLength(2);
    expect(adminFilter.status).toBeUndefined();
    expect(adminFilter.verificationStatus).toBeUndefined();
  });

  it('rejects empty bulk knowledge imports before querying the database', async () => {
    await expect(service.importKnowledgeRecords([], 'preview', String(new Types.ObjectId())))
      .rejects.toThrow(/at least one knowledge record/);
    expect(knowledgeModel.find).not.toHaveBeenCalled();
  });

  it('rejects duplicate identities inside one bulk import batch', async () => {
    const categoryId = new Types.ObjectId().toString();
    const item = {
      knowledgeScope: 'NEPAL', categoryId, recordType: 'PLACE', title: 'Pokhara',
      sources: [{ name: 'Official source', url: 'https://example.org' }],
      seedSource: 'nepal-facts-batch-01',
    };
    await expect(service.importKnowledgeRecords([item, { ...item, title: '  POKHARA  ' }] as any, 'preview', String(new Types.ObjectId())))
      .rejects.toThrow(/duplicate title\/type\/scope/);
    expect(knowledgeModel.find).not.toHaveBeenCalled();
  });

  it('does not allow bulk import rows to arrive pre-verified or pre-approved', async () => {
    const item = {
      knowledgeScope: 'NEPAL', categoryId: new Types.ObjectId().toString(),
      recordType: 'PLACE', title: 'Pokhara', verificationStatus: 'verified',
      sources: [{ name: 'Official source' }],
    };
    await expect(service.importKnowledgeRecords([item] as any, 'preview', String(new Types.ObjectId())))
      .rejects.toThrow(/cannot be pre-verified or pre-approved/);
    expect(knowledgeModel.find).not.toHaveBeenCalled();
  });

  it('rejects bulk knowledge imports without a traceable source URL or locator', async () => {
    const item = {
      knowledgeScope: 'NEPAL', categoryId: new Types.ObjectId().toString(), recordType: 'PLACE', title: 'Pokhara',
      sources: [{ name: 'Official source' }],
    };
    await expect(service.importKnowledgeRecords([item] as any, 'preview', String(new Types.ObjectId())))
      .rejects.toThrow(/source URL or precise source locator/);
    expect(knowledgeModel.find).not.toHaveBeenCalled();
  });

  it('previews valid knowledge imports without writing records', async () => {
    const categoryId = new Types.ObjectId();
    const item = {
      knowledgeScope: 'NEPAL', categoryId: String(categoryId), recordType: 'PLACE', title: 'Pokhara',
      sources: [{ name: 'Official source', url: 'https://example.org' }],
    };
    knowledgeModel.find.mockReturnValue({
      select: vi.fn().mockReturnValue({ lean: vi.fn().mockResolvedValue([]) }),
    });
    categoryModel.findOne.mockImplementation((filter: any) => {
      if (Object.prototype.hasOwnProperty.call(filter, 'parentId')) {
        return { select: vi.fn().mockResolvedValue({ knowledgeScope: 'NEPAL' }) };
      }
      return Promise.resolve({ _id: categoryId, parentId: null });
    });

    const result = await service.importKnowledgeRecords([item] as any, 'preview', String(new Types.ObjectId()));

    expect(result).toMatchObject({ mode: 'preview', total: 1, ready: 1, duplicates: 0, inserted: 0 });
    expect(result.rows[0]).toMatchObject({ index: 1, title: 'Pokhara', outcome: 'ready' });
    expect(knowledgeModel.insertMany).not.toHaveBeenCalled();
  });

  it('applies imports only as pending and unverified records', async () => {
    const categoryId = new Types.ObjectId();
    const userId = new Types.ObjectId();
    const item = {
      knowledgeScope: 'NEPAL', categoryId: String(categoryId), recordType: 'place', title: 'Pokhara',
      sources: [{ name: 'Official source', url: 'https://example.org' }],
      seedSource: 'nepal-facts-batch-01',
    };
    knowledgeModel.find.mockReturnValue({
      select: vi.fn().mockReturnValue({ lean: vi.fn().mockResolvedValue([]) }),
    });
    knowledgeModel.insertMany.mockImplementation(async (documents: any[]) => documents);
    categoryModel.findOne.mockImplementation((filter: any) => {
      if (Object.prototype.hasOwnProperty.call(filter, 'parentId')) {
        return { select: vi.fn().mockResolvedValue({ knowledgeScope: 'NEPAL' }) };
      }
      return Promise.resolve({ _id: categoryId, parentId: null });
    });

    const result = await service.importKnowledgeRecords([item] as any, 'apply', String(userId));

    expect(result).toMatchObject({ mode: 'apply', total: 1, ready: 1, duplicates: 0, inserted: 1 });
    const inserted = knowledgeModel.insertMany.mock.calls[0][0];
    expect(inserted[0]).toMatchObject({
      scope: 'global', recordType: 'PLACE', verificationStatus: 'unverified',
      status: 'pending', createdBy: userId, seedSource: 'nepal-facts-batch-01',
    });
  });

  it('invalidates prior verification when factual knowledge content is edited', async () => {
    const id = new Types.ObjectId();
    const record: any = {
      _id: id,
      scope: 'global',
      knowledgeScope: 'NEPAL',
      categoryId: new Types.ObjectId(),
      title: 'Old title',
      recordType: 'PLACE',
      attributes: [],
      relationships: [],
      sources: [{ name: 'Official source', url: 'https://example.org' }],
      verificationStatus: 'verified',
      verifiedAt: new Date('2025-01-01T00:00:00.000Z'),
      status: 'approved',
      reviewedBy: new Types.ObjectId(),
      reviewedAt: new Date('2025-01-02T00:00:00.000Z'),
      save: vi.fn().mockResolvedValue(undefined),
    };
    knowledgeModel.findOne.mockResolvedValue(record);
    vi.spyOn(service as any, 'assertCategory').mockResolvedValue(undefined);
    vi.spyOn(service as any, 'assertKnowledgeCategoryScope').mockResolvedValue(undefined);
    vi.spyOn(service as any, 'assertKnowledgeRelationships').mockResolvedValue(undefined);

    await service.updateKnowledgeRecord(String(id), { title: 'Corrected title' } as any);

    expect(record.title).toBe('Corrected title');
    expect(record.verificationStatus).toBe('needs_review');
    expect(record.verifiedAt).toBeUndefined();
    expect(record.reviewedBy).toBeUndefined();
    expect(record.reviewedAt).toBeUndefined();
    expect(record.status).toBe('pending');
    expect(record.save).toHaveBeenCalledOnce();
  });

  it('requires factual edits and re-verification to happen in separate actions', async () => {
    const id = new Types.ObjectId();
    const record: any = {
      _id: id, scope: 'global', knowledgeScope: 'NEPAL',
      categoryId: new Types.ObjectId(), title: 'Existing title', recordType: 'PLACE',
      attributes: [], relationships: [], sources: [{ name: 'Official source' }],
      verificationStatus: 'verified', status: 'approved',
    };
    knowledgeModel.findOne.mockResolvedValue(record);
    vi.spyOn(service as any, 'assertCategory').mockResolvedValue(undefined);
    vi.spyOn(service as any, 'assertKnowledgeCategoryScope').mockResolvedValue(undefined);
    vi.spyOn(service as any, 'assertKnowledgeRelationships').mockResolvedValue(undefined);

    await expect(service.updateKnowledgeRecord(String(id), {
      title: 'Changed title', verificationStatus: 'verified',
    } as any)).rejects.toThrow(/verify the knowledge record in a separate action/);
    expect(record.title).toBe('Existing title');
  });

  it('does not allow a newly submitted knowledge record to self-certify as verified', async () => {
    await expect(service.createKnowledgeRecord({
      verificationStatus: 'verified',
    } as any, String(new Types.ObjectId()))).rejects.toThrow(/separate verification step/);
    expect(categoryModel.findOne).not.toHaveBeenCalled();
  });

  it('keeps approve and reject decisions inside the dedicated review action', async () => {
    const id = new Types.ObjectId();
    knowledgeModel.findOne.mockResolvedValue({ _id: id, scope: 'global', status: 'pending' });
    await expect(service.updateKnowledgeRecord(String(id), { status: 'approved' } as any))
      .rejects.toThrow(/dedicated review action/);
    expect(categoryModel.findOne).not.toHaveBeenCalled();
  });

  it('rejects a knowledge record whose scope conflicts with its root category', async () => {
    const categoryId = new Types.ObjectId();
    categoryModel.findOne.mockReturnValue({
      select: vi.fn().mockResolvedValue({ _id: categoryId, knowledgeScope: 'NEPAL' }),
    });
    const validate = (service as unknown as {
      assertKnowledgeCategoryScope: (categoryId: string, scope: 'NEPAL' | 'WORLD' | 'IQ') => Promise<void>;
    }).assertKnowledgeCategoryScope.bind(service);

    await expect(validate(String(categoryId), 'WORLD')).rejects.toBeInstanceOf(BadRequestException);
  });

  it('accepts a knowledge record scope that matches its root category', async () => {
    const categoryId = new Types.ObjectId();
    categoryModel.findOne.mockReturnValue({
      select: vi.fn().mockResolvedValue({ _id: categoryId, knowledgeScope: 'WORLD' }),
    });
    const validate = (service as unknown as {
      assertKnowledgeCategoryScope: (categoryId: string, scope: 'NEPAL' | 'WORLD' | 'IQ') => Promise<void>;
    }).assertKnowledgeCategoryScope.bind(service);

    await expect(validate(String(categoryId), 'WORLD')).resolves.toBeUndefined();
  });

  it('requires exactly one correct option for single-answer MCQ', () => {
    const validate = (service as unknown as { assertQuestionAnswerConfiguration: (type: string, options: Array<{ text: string; isCorrect: boolean }>) => void }).assertQuestionAnswerConfiguration.bind(service);
    expect(() => validate('mcq', [
      { text: 'A', isCorrect: true },
      { text: 'B', isCorrect: true },
    ])).toThrow(BadRequestException);
  });

  it('rejects duplicate choice options', () => {
    const validate = (service as unknown as { assertQuestionAnswerConfiguration: (type: string, options: Array<{ text: string; isCorrect: boolean }>) => void }).assertQuestionAnswerConfiguration.bind(service);
    expect(() => validate('mcq', [
      { text: 'Kathmandu', isCorrect: true },
      { text: ' kathmandu ', isCorrect: false },
    ])).toThrow(BadRequestException);
  });

  it('allows multiple correct options only for multiple-choice response type', () => {
    const validate = (service as unknown as { assertQuestionAnswerConfiguration: (type: string, options: Array<{ text: string; isCorrect: boolean }>) => void }).assertQuestionAnswerConfiguration.bind(service);
    expect(() => validate('multiple_choice', [
      { text: 'A', isCorrect: true },
      { text: 'B', isCorrect: true },
    ])).not.toThrow();
  });

  it('requires exactly two options for true/false questions', () => {
    const validate = (service as unknown as { assertQuestionAnswerConfiguration: (type: string, options: Array<{ text: string; isCorrect: boolean }>) => void }).assertQuestionAnswerConfiguration.bind(service);
    expect(() => validate('true_false', [
      { text: 'True', isCorrect: true },
      { text: 'False', isCorrect: false },
      { text: 'Maybe', isCorrect: false },
    ])).toThrow(BadRequestException);
  });

  it('accepts a structured date range and rejects an inverted range', () => {
    const validate = (service as unknown as { assertKnowledgeAttributes: (attributes: any[]) => void }).assertKnowledgeAttributes.bind(service);
    expect(() => validate([{ key: 'EVENT_PERIOD', valueType: 'DATE_RANGE', dateRangeStart: new Date('1950-01-01'), dateRangeEnd: new Date('1951-01-01') }])).not.toThrow();
    expect(() => validate([{ key: 'EVENT_PERIOD', valueType: 'DATE_RANGE', dateRangeStart: new Date('1951-01-01'), dateRangeEnd: new Date('1950-01-01') }])).toThrow(BadRequestException);
    expect(() => validate([{ key: 'EVENT_PERIOD', valueType: 'DATE_RANGE', dateRangeStart: new Date('1950-01-01') }])).toThrow(BadRequestException);
  });

  it('rejects an attribute carrying more than one scalar value', () => {
    const validate = (service as unknown as { assertKnowledgeAttributes: (attributes: any[]) => void }).assertKnowledgeAttributes.bind(service);
    expect(() => validate([{ key: 'FOUNDING_YEAR', valueType: 'YEAR', numberValue: 1950, textValue: '1950' }])).toThrow(BadRequestException);
  });

  it('accepts expanded geographic and heritage semantic answer types only with entity-compatible storage', () => {
    const validate = (service as unknown as { assertKnowledgeAttributes: (attributes: any[]) => void }).assertKnowledgeAttributes.bind(service);
    expect(() => validate([{ key: 'CONTINENT', valueType: 'TEXT', semanticType: 'CONTINENT', textValue: 'Asia' }])).not.toThrow();
    expect(() => validate([{ key: 'NATIONAL_PARK', valueType: 'LOCATION', semanticType: 'NATIONAL_PARK', locationName: 'Chitwan National Park' }])).not.toThrow();
    expect(() => validate([{ key: 'OCEAN', valueType: 'NUMBER', semanticType: 'OCEAN', numberValue: 5 }])).toThrow(BadRequestException);
  });

  it('accepts structured locations and validates coordinate pairs and ranges', () => {
    const validate = (service as unknown as { assertKnowledgeAttributes: (attributes: any[]) => void }).assertKnowledgeAttributes.bind(service);
    expect(() => validate([{ key: 'LOCATION', valueType: 'LOCATION', locationName: 'Kathmandu', locationCountry: 'Nepal', latitude: 27.7172, longitude: 85.324 }])).not.toThrow();
    expect(() => validate([{ key: 'LOCATION', valueType: 'LOCATION', locationName: 'Kathmandu', latitude: 27.7 }])).toThrow(BadRequestException);
    expect(() => validate([{ key: 'LOCATION', valueType: 'LOCATION', locationName: 'Kathmandu', latitude: 95, longitude: 85 }])).toThrow(BadRequestException);
  });

  it('rejects mismatched typed attribute payloads and accepts a false boolean', () => {
    const validate = (service as unknown as { assertKnowledgeAttributes: (attributes: any[]) => void }).assertKnowledgeAttributes.bind(service);
    expect(() => validate([{ key: 'IS_CAPITAL', valueType: 'BOOLEAN', textValue: 'yes' }])).toThrow(BadRequestException);
    expect(() => validate([{ key: 'RULER', valueType: 'YEAR', numberValue: 1950, semanticType: 'PERSON' }])).toThrow(BadRequestException);
    expect(() => validate([{ key: 'RULER', valueType: 'TEXT', textValue: 'A ruler', semanticType: 'PERSON' }])).not.toThrow();
    expect(() => validate([{ key: 'IS_CAPITAL', valueType: 'BOOLEAN', booleanValue: false }])).not.toThrow();
  });

  it('creates a pending MCQ with four distinct options and provenance for every fact', async () => {
    const sourceId = new Types.ObjectId();
    const categoryId = new Types.ObjectId();
    const source = {
      _id: sourceId,
      status: 'approved',
      verificationStatus: 'verified',
      attributes: [{ key: 'CAPITAL', valueType: 'TEXT', textValue: 'Kathmandu' }],
      knowledgeScope: 'NEPAL',
      categoryId,
      recordType: 'COUNTRY',
      title: 'Nepal',
      sources: [{ name: 'Official reference', url: 'https://example.org/source' }],
    };
    knowledgeModel.findOne.mockResolvedValue(source);
    knowledgeModel.find.mockReturnValue({
      limit: vi.fn().mockReturnValue({
        lean: vi.fn().mockResolvedValue([
          { _id: new Types.ObjectId(), attributes: [{ key: 'CAPITAL', valueType: 'TEXT', semanticType: 'PERSON', textValue: 'Not a city' }] },
          ...['Thimphu', 'Dhaka', 'New Delhi'].map((value) => ({
            _id: new Types.ObjectId(),
            attributes: [{ key: 'CAPITAL', valueType: 'TEXT', textValue: value }],
          })),
        ]),
      }),
    });
    const questionConstructor = vi.fn(function (this: any, payload: any) {
      Object.assign(this, payload);
      this.save = vi.fn().mockResolvedValue(this);
    });
    (service as any).questionModel = questionConstructor;

    const generated = await service.generateQuestionFromKnowledge({
      knowledgeRecordId: String(sourceId),
      attributeKey: 'CAPITAL',
    }, String(new Types.ObjectId()));

    expect(generated.status).toBe('pending');
    expect(generated.verificationStatus).toBe('needs_review');
    expect(generated.verifiedAt).toBeUndefined();
    expect(generated.type).toBe('mcq');
    expect(generated.options).toHaveLength(4);
    expect(generated.options.filter((option: any) => option.isCorrect)).toHaveLength(1);
    expect(generated.knowledgeRecordIds).toHaveLength(4);
    expect(generated.options.every((option: any) => option.knowledgeRecordId)).toBe(true);
    expect(new Set(generated.options.map((option: any) => String(option.knowledgeRecordId))).size).toBe(4);
    expect(new Set(generated.options.map((option: any) => option.text)).size).toBe(4);
    expect(generated.options.some((option: any) => option.text === 'Not a city')).toBe(false);
    const candidateFilter = knowledgeModel.find.mock.calls[0][0];
    expect(candidateFilter.categoryId).toBeUndefined();
    expect(candidateFilter.recordType).toBeUndefined();
    expect(candidateFilter.attributes.$elemMatch.$or).toEqual([
      { semanticType: 'CITY' }, { semanticType: { $exists: false } }, { semanticType: null },
    ]);
  });

  it('generates bilingual questions only when all four facts have explicit Nepali values', async () => {
    const sourceId = new Types.ObjectId();
    const categoryId = new Types.ObjectId();
    const source = {
      _id: sourceId,
      status: 'approved',
      verificationStatus: 'verified',
      attributes: [{ key: 'CAPITAL', valueType: 'TEXT', textValue: 'Kathmandu', displayValueNepali: 'काठमाडौं' }],
      knowledgeScope: 'NEPAL',
      categoryId,
      recordType: 'COUNTRY',
      title: 'Nepal',
      titleNepali: 'नेपाल',
      sources: [{ name: 'Official reference', url: 'https://example.org/source' }],
    };
    knowledgeModel.findOne.mockResolvedValue(source);
    knowledgeModel.find.mockReturnValue({
      limit: vi.fn().mockReturnValue({
        lean: vi.fn().mockResolvedValue([
          ['Thimphu', 'थिम्पु'], ['Dhaka', 'ढाका'], ['New Delhi', 'नयाँ दिल्ली'],
        ].map(([textValue, displayValueNepali]) => ({
          _id: new Types.ObjectId(),
          attributes: [{ key: 'CAPITAL', valueType: 'TEXT', textValue, displayValueNepali }],
        }))),
      }),
    });
    const questionConstructor = vi.fn(function (this: any, payload: any) {
      Object.assign(this, payload);
      this.save = vi.fn().mockResolvedValue(this);
    });
    (service as any).questionModel = questionConstructor;

    const generated = await service.generateQuestionFromKnowledge({
      knowledgeRecordId: String(sourceId),
      attributeKey: 'CAPITAL',
      language: 'bilingual',
    }, String(new Types.ObjectId()));

    expect(generated.language).toBe('bilingual');
    expect(generated.textNepali).toContain('नेपाल');
    expect(generated.options).toHaveLength(4);
    expect(generated.options.every((option: any) => option.textNepali)).toBe(true);
  });

  it('refuses to generate an MCQ when three distinct verified distractors are unavailable', async () => {
    const sourceId = new Types.ObjectId();
    const categoryId = new Types.ObjectId();
    const source = {
      _id: sourceId,
      status: 'approved',
      verificationStatus: 'verified',
      validFrom: undefined,
      validUntil: undefined,
      attributes: [{ key: 'CAPITAL', valueType: 'TEXT', textValue: 'Kathmandu' }],
      knowledgeScope: 'NEPAL',
      categoryId,
      recordType: 'COUNTRY',
      title: 'Nepal',
      sources: [{ name: 'Official reference' }],
    };
    knowledgeModel.findOne.mockResolvedValue(source);
    knowledgeModel.find.mockReturnValue({
      limit: vi.fn().mockReturnValue({
        lean: vi.fn().mockResolvedValue([
          { _id: new Types.ObjectId(), attributes: [{ key: 'CAPITAL', valueType: 'TEXT', textValue: 'Thimphu' }] },
          { _id: new Types.ObjectId(), attributes: [{ key: 'CAPITAL', valueType: 'TEXT', textValue: 'Thimphu' }] },
        ]),
      }),
    });
    await expect(service.generateQuestionFromKnowledge({
      knowledgeRecordId: String(sourceId),
      attributeKey: 'CAPITAL',
    }, String(new Types.ObjectId()))).rejects.toThrow(/Not enough distinct verified facts/);
  });

  it('extracts usable answers from supported typed knowledge attributes', () => {
    const extract = (service as unknown as { knowledgeAttributeAnswer: (attribute: any) => string | undefined }).knowledgeAttributeAnswer.bind(service);
    expect(extract({ valueType: 'YEAR', numberValue: 1956 })).toBe('1956');
    expect(extract({ valueType: 'BOOLEAN', booleanValue: false })).toBe('No');
    expect(extract({ valueType: 'LOCATION', locationName: 'Pokhara' })).toBe('Pokhara');
    expect(extract({ valueType: 'DATE_RANGE', dateRangeStart: new Date(), dateRangeEnd: new Date() })).toBeUndefined();
  });

  it('uses explicit Nepali display values without inventing translations for text facts', () => {
    const extract = (service as unknown as { knowledgeAttributeAnswer: (attribute: any, language?: 'english' | 'nepali') => string | undefined }).knowledgeAttributeAnswer.bind(service);
    expect(extract({ valueType: 'TEXT', textValue: 'Kathmandu', displayValueNepali: 'काठमाडौं' }, 'nepali')).toBe('काठमाडौं');
    expect(extract({ valueType: 'TEXT', textValue: 'Kathmandu' }, 'nepali')).toBeUndefined();
    expect(extract({ valueType: 'YEAR', numberValue: 1951 }, 'nepali')).toBe('1951');
    expect(extract({ valueType: 'BOOLEAN', booleanValue: false }, 'nepali')).toBe('होइन');
  });

  it('infers only known semantic answer domains and respects explicit types', () => {
    const resolve = (service as unknown as { knowledgeAttributeSemanticType: (attribute: any) => string | undefined }).knowledgeAttributeSemanticType.bind(service);
    expect(resolve({ key: 'CAPITAL', valueType: 'TEXT' })).toBe('CITY');
    expect(resolve({ key: 'PRIME_MINISTER', valueType: 'TEXT' })).toBe('PERSON');
    expect(resolve({ key: 'UNCLASSIFIED_FACT', valueType: 'TEXT' })).toBeUndefined();
    expect(resolve({ key: 'CAPITAL', valueType: 'TEXT', semanticType: 'PERSON' })).toBe('PERSON');
  });

  it('normalizes fact answers before checking distractor uniqueness', () => {
    const normalize = (service as unknown as { normalizeKnowledgeAnswer: (value: string) => string }).normalizeKnowledgeAnswer.bind(service);
    expect(normalize('  KATHMANDU  ')).toBe(normalize('kathmandu'));
    expect(normalize('ＡＢＣ')).toBe(normalize('ABC'));
  });

  it('does not publish a legacy verified GK question without a source reference', async () => {
    const id = new Types.ObjectId();
    questionModel.findOne.mockResolvedValue({
      _id: id, scope: 'global', verificationStatus: 'verified',
      sourceName: '', sourceUrl: '', status: 'pending',
    });
    await expect(service.review(String(id), { status: 'approved' } as any, String(new Types.ObjectId())))
      .rejects.toThrow(/attach a source reference/);
  });

  it('allows a verified GK question with a source to enter publication review', async () => {
    const id = new Types.ObjectId();
    const question = {
      _id: id, scope: 'global', verificationStatus: 'verified',
      sourceName: 'Official source', status: 'pending',
      save: vi.fn().mockResolvedValue({ status: 'approved' }),
    };
    questionModel.findOne.mockResolvedValue(question);
    await expect(service.review(String(id), { status: 'approved' } as any, String(new Types.ObjectId())))
      .resolves.toMatchObject({ status: 'approved' });
    expect(question.save).toHaveBeenCalledOnce();
  });

  it('rejects duplicate knowledge provenance references within a question list', () => {
    const validate = (service as unknown as { assertUniqueKnowledgeRecordIds: (ids: string[]) => void }).assertUniqueKnowledgeRecordIds.bind(service);
    const id = new Types.ObjectId().toString();
    expect(() => validate([id, id])).toThrow(BadRequestException);
    expect(() => validate([id, new Types.ObjectId().toString()])).not.toThrow();
  });

  it('requires every linked GK knowledge record to be approved and verified', async () => {
    const id = new Types.ObjectId();
    knowledgeModel.find.mockReturnValue({
      select: vi.fn().mockReturnValue({ lean: vi.fn().mockResolvedValue([{ _id: id }]) }),
    });
    const validate = (service as unknown as { assertApprovedKnowledgeRecords: (ids: string[]) => Promise<void> }).assertApprovedKnowledgeRecords.bind(service);
    await expect(validate([String(id)])).resolves.toBeUndefined();
    knowledgeModel.find.mockReturnValue({
      select: vi.fn().mockReturnValue({ lean: vi.fn().mockResolvedValue([]) }),
    });
    await expect(validate([String(id)])).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects duplicate knowledge record references on a GK question', async () => {
    const id = new Types.ObjectId().toString();
    const validate = (service as unknown as { assertApprovedKnowledgeRecords: (ids: string[]) => Promise<void> }).assertApprovedKnowledgeRecords.bind(service);
    await expect(validate([id, id])).rejects.toBeInstanceOf(BadRequestException);
  });

  it('writes canonical topicId while preserving the legacy subtopicId alias', async () => {
    const id = new Types.ObjectId();
    const categoryId = new Types.ObjectId();
    const subcategoryId = new Types.ObjectId();
    const topicId = new Types.ObjectId();
    const question: any = {
      _id: id, categoryId, subcategoryId, subtopicId: topicId,
      type: 'short_answer', options: [], knowledgeRecordIds: [],
      sourceName: 'Test source', verificationStatus: 'unverified', status: 'draft',
      save: vi.fn().mockResolvedValue(undefined),
    };
    questionModel.findOne.mockResolvedValue(question);
    const assertHierarchy = vi.spyOn(service as any, 'assertCategory').mockResolvedValue(undefined);
    vi.spyOn(service as any, 'assertApprovedKnowledgeRecords').mockResolvedValue(undefined);

    await service.update(String(id), { topicId: String(topicId) } as any);

    expect(assertHierarchy).toHaveBeenCalledWith(String(categoryId), String(subcategoryId), String(topicId));
    expect(question.topicId).toEqual(topicId);
    expect(question.subtopicId).toEqual(topicId);
    expect(question.save).toHaveBeenCalledOnce();
  });

  it('previews valid question imports without inserting them', async () => {
    const categoryId = new Types.ObjectId();
    const item = {
      text: 'Which city is known as the tourism capital of Nepal?',
      type: 'short_answer', correctAnswer: 'Pokhara', categoryId: String(categoryId),
      explanation: 'Pokhara is identified by the cited reference as a major tourism centre.',
      difficulty: 'medium', language: 'english', questionFormat: 'TEXT', presentationType: 'text',
      sourceName: 'Reviewed reference source', status: 'pending',
    };
    questionModel.find.mockReturnValue({
      select: vi.fn().mockReturnValue({ lean: vi.fn().mockResolvedValue([]) }),
    });
    categoryModel.findOne.mockResolvedValue({ _id: categoryId, parentId: null, scope: 'global' });

    const result = await service.importQuestions([item] as any, 'preview', String(new Types.ObjectId()));

    expect(result).toMatchObject({ mode: 'preview', total: 1, ready: 1, duplicates: 0, inserted: 0 });
    expect(questionModel.insertMany).not.toHaveBeenCalled();
  });

  it('applies question imports as pending and unverified with platform provenance', async () => {
    const categoryId = new Types.ObjectId();
    const userId = new Types.ObjectId();
    const item = {
      text: 'Which city is known as the tourism capital of Nepal?',
      type: 'short_answer', correctAnswer: 'Pokhara', categoryId: String(categoryId),
      explanation: 'Pokhara is identified by the cited reference as a major tourism centre.',
      difficulty: 'medium', language: 'english', questionFormat: 'TEXT', presentationType: 'text',
      sourceName: 'Reviewed reference source', seedSource: 'nepal-gk-batch-01',
    };
    questionModel.find.mockReturnValue({
      select: vi.fn().mockReturnValue({ lean: vi.fn().mockResolvedValue([]) }),
    });
    questionModel.insertMany.mockImplementation(async (documents: any[]) => documents);
    categoryModel.findOne.mockResolvedValue({ _id: categoryId, parentId: null, scope: 'global' });

    const result = await service.importQuestions([item] as any, 'apply', String(userId));

    expect(result).toMatchObject({ mode: 'apply', total: 1, ready: 1, duplicates: 0, inserted: 1 });
    expect(questionModel.insertMany.mock.calls[0][0][0]).toMatchObject({
      scope: 'global', categoryId, status: 'pending', verificationStatus: 'unverified',
      createdBy: userId, seedSource: 'nepal-gk-batch-01',
    });
  });

  it('rejects bilingual question imports without reviewed Nepali content', async () => {
    const item = {
      text: 'What is the capital of Nepal?', type: 'short_answer', correctAnswer: 'Kathmandu',
      categoryId: new Types.ObjectId().toString(), sourceName: 'Reviewed reference source',
      explanation: 'The cited source identifies Kathmandu as the capital.',
      difficulty: 'easy', language: 'bilingual', questionFormat: 'TEXT', presentationType: 'text',
    };
    await expect(service.importQuestions([item] as any, 'preview', String(new Types.ObjectId())))
      .rejects.toThrow(/needs reviewed Nepali question, answer and explanation text/);
    expect(questionModel.find).not.toHaveBeenCalled();
  });

  it('rejects question import rows without factual provenance', async () => {
    const item = {
      text: 'What is the answer?', type: 'short_answer', correctAnswer: 'Answer',
      categoryId: new Types.ObjectId().toString(),
    };
    await expect(service.importQuestions([item] as any, 'preview', String(new Types.ObjectId())))
      .rejects.toThrow(/needs knowledge-record provenance or a named source reference/);
    expect(questionModel.find).not.toHaveBeenCalled();
  });

  it('accepts a valid category → topic → subtopic hierarchy', async () => {
    const categoryId = new Types.ObjectId();
    const topicId = new Types.ObjectId();
    const subtopicId = new Types.ObjectId();
    categoryModel.findOne
      .mockResolvedValueOnce({ _id: categoryId, parentId: null })
      .mockResolvedValueOnce({ _id: topicId, parentId: categoryId })
      .mockResolvedValueOnce({ _id: subtopicId, parentId: topicId });

    await expect(
      (service as unknown as { assertCategory: (category: string, topic: string, subtopic: string) => Promise<void> })
        .assertCategory(String(categoryId), String(topicId), String(subtopicId)),
    ).resolves.toBeUndefined();
  });

  it('rejects a subtopic that does not belong to the selected topic', async () => {
    const categoryId = new Types.ObjectId();
    const topicId = new Types.ObjectId();
    const subtopicId = new Types.ObjectId();
    categoryModel.findOne
      .mockResolvedValueOnce({ _id: categoryId, parentId: null })
      .mockResolvedValueOnce({ _id: topicId, parentId: categoryId })
      .mockResolvedValueOnce(null);

    await expect(
      (service as unknown as { assertCategory: (category: string, topic: string, subtopic: string) => Promise<void> })
        .assertCategory(String(categoryId), String(topicId), String(subtopicId)),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects duplicate Nepali choice labels even when English labels differ', () => {
    const validate = (service as unknown as {
      assertQuestionAnswerConfiguration: (type: string, options: Array<{ text: string; textNepali?: string; isCorrect?: boolean }>) => void;
    }).assertQuestionAnswerConfiguration.bind(service);
    expect(() => validate('mcq', [
      { text: 'Kathmandu', textNepali: 'काठमाडौं', isCorrect: true },
      { text: 'Capital A', textNepali: ' काठमाडौं ', isCorrect: false },
    ])).toThrow(/Nepali choice options must not contain duplicates/);
  });

  it('does not approve a GK question until its source is verified', async () => {
    const questionId = new Types.ObjectId();
    questionModel.findOne.mockResolvedValue({
      _id: questionId,
      scope: 'global',
      verificationStatus: 'unverified',
      status: 'draft',
      save: vi.fn(),
    });

    await expect(
      service.review(String(questionId), { status: 'approved' }, new Types.ObjectId().toString()),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
