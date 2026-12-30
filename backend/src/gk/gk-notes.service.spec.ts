import { BadRequestException } from '@nestjs/common';
import { Types } from 'mongoose';
import { GkNotesService } from './gk-notes.service.js';

describe('GkNotesService', () => {
  const noteModel: any = vi.fn().mockImplementation(function (this: any, data: any) {
    Object.assign(this, data);
    this.save = vi.fn().mockResolvedValue(this);
  });
  noteModel.find = vi.fn();
  noteModel.countDocuments = vi.fn();
  noteModel.findById = vi.fn();
  noteModel.updateOne = vi.fn();
  const categoryModel: any = { countDocuments: vi.fn(), find: vi.fn() };
  const entityModel: any = { countDocuments: vi.fn() };
  const knowledgeModel: any = { countDocuments: vi.fn(), find: vi.fn() };
  const sourceModel: any = { countDocuments: vi.fn() };
  const geographicModel: any = { countDocuments: vi.fn() };
  const communityModel: any = { countDocuments: vi.fn() };
  const comparisonModel: any = { countDocuments: vi.fn() };
  const questionModel: any = { countDocuments: vi.fn() };
  const revisionModel: any = { create: vi.fn() };
  revisionModel.find = vi.fn();
  let service: GkNotesService;

  const chain = (value: any) => ({ select: vi.fn().mockReturnValue({ lean: vi.fn().mockResolvedValue(value) }) });

  beforeEach(() => {
    vi.clearAllMocks();
    service = new GkNotesService(
      noteModel, categoryModel, entityModel, knowledgeModel, sourceModel,
      geographicModel, communityModel, comparisonModel, questionModel, revisionModel,
    );
  });

  it('creates a draft note with links to canonical GK records and does not publish it automatically', async () => {
    const categoryId = new Types.ObjectId();
    const factId = new Types.ObjectId();
    categoryModel.countDocuments.mockResolvedValue(1);
    entityModel.countDocuments.mockResolvedValue(0);
    knowledgeModel.countDocuments.mockResolvedValue(1);
    sourceModel.countDocuments.mockResolvedValue(0);
    geographicModel.countDocuments.mockResolvedValue(0);
    communityModel.countDocuments.mockResolvedValue(0);
    comparisonModel.countDocuments.mockResolvedValue(0);
    questionModel.countDocuments.mockResolvedValue(0);
    categoryModel.find.mockReturnValue(chain([{ _id: categoryId }]));
    knowledgeModel.find.mockReturnValue(chain([{ _id: factId }]));

    const result = await service.create({
      title: 'Rivers of Nepal', slug: 'rivers-of-nepal', summary: 'A sourced learning note.',
      knowledgeScope: 'NEPAL', categoryIds: [String(categoryId)], knowledgeRecordIds: [String(factId)],
      sections: [
        { heading: 'Major rivers', headingNepali: 'प्रमुख नदीहरू', body: 'Nepal has major river systems.', bodyNepali: 'नेपालमा प्रमुख नदी प्रणालीहरू छन्।', order: 1 },
        { heading: 'River basins', body: 'River basins support ecosystems.', order: 0 },
      ],
    }, String(new Types.ObjectId()));

    expect(result.publicationStatus).toBe('draft');
    expect(result.verificationStatus).toBe('needs_review');
    expect(result.categoryIds).toHaveLength(1);
    expect(result.knowledgeRecordIds).toHaveLength(1);
    expect(result.contentVersion).toBe(1);
    expect(result.sections).toHaveLength(2);
    expect(result.sections[0]).toMatchObject({ heading: 'Major rivers', headingNepali: 'प्रमुख नदीहरू', bodyNepali: 'नेपालमा प्रमुख नदी प्रणालीहरू छन्।', order: 1 });
    expect(revisionModel.create).toHaveBeenCalledWith(expect.objectContaining({ noteId: result._id, contentVersion: 1, action: 'created', snapshot: expect.objectContaining({ title: 'Rivers of Nepal', summary: 'A sourced learning note.' }) }));
  });

  it('rejects taxonomy categories from another GK scope', async () => {
    const categoryId = new Types.ObjectId();
    categoryModel.countDocuments.mockResolvedValue(1);
    entityModel.countDocuments.mockResolvedValue(0);
    knowledgeModel.countDocuments.mockResolvedValue(0);
    sourceModel.countDocuments.mockResolvedValue(0);
    geographicModel.countDocuments.mockResolvedValue(0);
    communityModel.countDocuments.mockResolvedValue(0);
    comparisonModel.countDocuments.mockResolvedValue(0);
    questionModel.countDocuments.mockResolvedValue(0);
    categoryModel.find.mockReturnValue(chain([]));

    await expect(service.create({
      title: 'IQ Note', slug: 'iq-note', summary: 'Reasoning note.',
      knowledgeScope: 'IQ', categoryIds: [String(categoryId)],
    }, String(new Types.ObjectId()))).rejects.toBeInstanceOf(BadRequestException);
    expect(noteModel).not.toHaveBeenCalled();
  });

  it('automatically invalidates published notes whose linked facts are no longer approved', async () => {
    const factId = new Types.ObjectId();
    const noteId = new Types.ObjectId();
    noteModel.find.mockReturnValue({
      lean: vi.fn().mockResolvedValue([{
        _id: noteId, knowledgeScope: 'NEPAL', categoryIds: [], entityIds: [],
        knowledgeRecordIds: [factId], sourceIds: [], geographicProfileIds: [],
        communityProfileIds: [], comparisonSnapshotIds: [], questionIds: [],
      }]),
    });
    noteModel.updateOne.mockResolvedValue({ modifiedCount: 1 });
    for (const model of [categoryModel, entityModel, knowledgeModel, sourceModel, geographicModel, communityModel, comparisonModel, questionModel]) {
      model.countDocuments.mockResolvedValue(0);
    }
    knowledgeModel.countDocuments
      .mockResolvedValueOnce(1)
      .mockResolvedValueOnce(0);
    knowledgeModel.find.mockReturnValue(chain([{ _id: factId }]));

    const result = await service.auditPublishedDependencies();

    expect(result).toMatchObject({ checked: 1, invalidated: 1, unchanged: 0 });
    expect(noteModel.updateOne).toHaveBeenCalledWith(
      { _id: noteId, publicationStatus: 'published', verificationStatus: 'verified' },
      expect.objectContaining({
        $set: expect.objectContaining({
          publicationStatus: 'draft',
          verificationStatus: 'needs_review',
        }),
        $unset: { reviewedBy: 1, reviewedAt: 1 },
      }),
    );
  });

  it('refuses publication when a linked fact is no longer approved and verified', async () => {
    const factId = new Types.ObjectId();
    const note: any = {
      _id: new Types.ObjectId(), title: 'Old fact note', summary: 'Historical context.',
      knowledgeScope: 'NEPAL', categoryIds: [], entityIds: [], knowledgeRecordIds: [factId],
      sourceIds: [], geographicProfileIds: [], communityProfileIds: [],
      comparisonSnapshotIds: [], questionIds: [], sections: [],
      save: vi.fn(),
    };
    noteModel.findById.mockResolvedValue(note);
    knowledgeModel.countDocuments.mockResolvedValue(1);
    knowledgeModel.find.mockReturnValue(chain([{ _id: factId }]));
    categoryModel.countDocuments.mockResolvedValue(0);
    entityModel.countDocuments.mockResolvedValue(0);
    sourceModel.countDocuments.mockResolvedValue(0);
    geographicModel.countDocuments.mockResolvedValue(0);
    communityModel.countDocuments.mockResolvedValue(0);
    comparisonModel.countDocuments.mockResolvedValue(0);
    questionModel.countDocuments.mockResolvedValue(0);
    // The publishable query deliberately returns no matching record.
    knowledgeModel.countDocuments.mockImplementation(async (filter: any) =>
      filter.status === 'approved' && filter.verificationStatus === 'verified' ? 0 : 1,
    );

    await expect(service.review(String(note._id), { status: 'approved' }, String(new Types.ObjectId())))
      .rejects.toBeInstanceOf(BadRequestException);
    expect(note.save).not.toHaveBeenCalled();
  });
  it('stores a new immutable revision whenever note content is updated', async () => {
    const noteId = new Types.ObjectId();
    const editorId = new Types.ObjectId();
    const note: any = {
      _id: noteId, title: 'Old title', slug: 'old-title', summary: 'Old summary',
      knowledgeScope: 'NEPAL', contentVersion: 1, publicationStatus: 'published',
      verificationStatus: 'verified', sections: [], categoryIds: [], entityIds: [],
      knowledgeRecordIds: [], sourceIds: [], geographicProfileIds: [],
      communityProfileIds: [], comparisonSnapshotIds: [], questionIds: [],
      toObject() { return { ...this }; },
      save: vi.fn().mockImplementation(async function (this: any) { return this; }),
    };
    noteModel.findById.mockResolvedValue(note);
    revisionModel.create.mockResolvedValue({});

    const result = await service.update(String(noteId), { title: 'Updated title' }, String(editorId));

    expect(result.contentVersion).toBe(2);
    expect(result.publicationStatus).toBe('draft');
    expect(result.verificationStatus).toBe('needs_review');
    expect(revisionModel.create).toHaveBeenCalledWith(expect.objectContaining({
      noteId, contentVersion: 2, action: 'updated', editedBy: editorId,
      snapshot: expect.objectContaining({ title: 'Updated title', contentVersion: 2 }),
    }));
  });

  it('returns immutable revision snapshots in descending version order', async () => {
    const noteId = new Types.ObjectId();
    const revisions = [
      { _id: new Types.ObjectId(), contentVersion: 2, action: 'updated' },
      { _id: new Types.ObjectId(), contentVersion: 1, action: 'created' },
    ];
    noteModel.findById.mockReturnValue({
      select: vi.fn().mockReturnValue({ lean: vi.fn().mockResolvedValue({ _id: noteId, contentVersion: 2 }) }),
    });
    revisionModel.find.mockReturnValue({
      sort: vi.fn().mockReturnValue({ lean: vi.fn().mockResolvedValue(revisions) }),
    });

    const result = await service.listRevisions(String(noteId));

    expect(result).toMatchObject({ noteId: String(noteId), currentVersion: 2, revisions });
    expect(revisionModel.find).toHaveBeenCalledWith({ noteId });
  });

  it('filters notes by question and comparison backlinks for published readers', async () => {
    const questionId = new Types.ObjectId();
    const comparisonSnapshotId = new Types.ObjectId();
    const chain: any = {
      sort: vi.fn().mockReturnThis(),
      skip: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue([]),
    };
    noteModel.find.mockReturnValue(chain);
    noteModel.countDocuments.mockResolvedValue(0);

    await service.list({ questionId: String(questionId), comparisonSnapshotId: String(comparisonSnapshotId), page: 1, limit: 20 } as any, false);

    expect(noteModel.find).toHaveBeenCalledWith(expect.objectContaining({
      publicationStatus: 'published',
      verificationStatus: 'verified',
      questionIds: questionId,
      comparisonSnapshotIds: comparisonSnapshotId,
    }));
  });

});
