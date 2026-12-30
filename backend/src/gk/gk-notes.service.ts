import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { GkNote } from './schemas/gk-note.schema.js';
import { GkNoteRevision } from './schemas/gk-note-revision.schema.js';
import { GkCategory } from './schemas/gk-category.schema.js';
import { GkEntity } from './schemas/gk-entity.schema.js';
import { GkKnowledgeRecord } from './schemas/gk-knowledge-record.schema.js';
import { GkSource } from './schemas/gk-source.schema.js';
import { GkGeographicProfile } from './schemas/gk-geographic-profile.schema.js';
import { GkCommunityProfile } from './schemas/gk-community-profile.schema.js';
import { GkComparisonSnapshot } from './schemas/gk-comparison.schema.js';
import { GkQuestion } from './schemas/gk-question.schema.js';
import { CreateGkNoteDto, QueryGkNotesDto, ReviewGkNoteDto, UpdateGkNoteDto } from './dto/gk-note.dto.js';

@Injectable()
export class GkNotesService {
  constructor(
    @InjectModel(GkNote.name) private readonly noteModel: Model<GkNote>,
    @InjectModel(GkCategory.name) private readonly categoryModel: Model<GkCategory>,
    @InjectModel(GkEntity.name) private readonly entityModel: Model<GkEntity>,
    @InjectModel(GkKnowledgeRecord.name) private readonly knowledgeModel: Model<GkKnowledgeRecord>,
    @InjectModel(GkSource.name) private readonly sourceModel: Model<GkSource>,
    @InjectModel(GkGeographicProfile.name) private readonly geographicModel: Model<GkGeographicProfile>,
    @InjectModel(GkCommunityProfile.name) private readonly communityModel: Model<GkCommunityProfile>,
    @InjectModel(GkComparisonSnapshot.name) private readonly comparisonModel: Model<GkComparisonSnapshot>,
    @InjectModel(GkQuestion.name) private readonly questionModel: Model<GkQuestion>,
    @InjectModel(GkNoteRevision.name) private readonly revisionModel: Model<GkNoteRevision>,
  ) {}

  async list(query: QueryGkNotesDto, includeUnpublished = false) {
    const filter: Record<string, any> = includeUnpublished
      ? {}
      : { publicationStatus: 'published', verificationStatus: 'verified' };
    if (query.knowledgeScope) filter.knowledgeScope = query.knowledgeScope;
    if (query.categoryId) filter.categoryIds = new Types.ObjectId(query.categoryId);
    if (query.entityId) filter.entityIds = new Types.ObjectId(query.entityId);
    if (query.knowledgeRecordId) filter.knowledgeRecordIds = new Types.ObjectId(query.knowledgeRecordId);
    if (query.sourceId) filter.sourceIds = new Types.ObjectId(query.sourceId);
    if (query.geographicProfileId) filter.geographicProfileIds = new Types.ObjectId(query.geographicProfileId);
    if (query.communityProfileId) filter.communityProfileIds = new Types.ObjectId(query.communityProfileId);
    if (query.comparisonSnapshotId) filter.comparisonSnapshotIds = new Types.ObjectId(query.comparisonSnapshotId);
    if (query.questionId) filter.questionIds = new Types.ObjectId(query.questionId);
    if (query.search?.trim()) {
      const term = this.escapeRegex(query.search.trim());
      filter.$or = [
        { title: { $regex: term, $options: 'i' } },
        { titleNepali: { $regex: term, $options: 'i' } },
        { summary: { $regex: term, $options: 'i' } },
        { summaryNepali: { $regex: term, $options: 'i' } },
      ];
    }
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
    const [items, total] = await Promise.all([
      this.noteModel.find(filter).sort({ updatedAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      this.noteModel.countDocuments(filter),
    ]);
    return { items, page, limit, total, pages: Math.ceil(total / limit) };
  }

  async create(dto: CreateGkNoteDto, userId: string) {
    const refs = this.normalizeReferences(dto);
    await this.assertReferencesExist(refs);
    await this.assertTaxonomyAndFactScope(refs, dto.knowledgeScope);
    const note = new this.noteModel({
      ...dto,
      slug: dto.slug.trim().toLowerCase().replace(/\s+/g, '-'),
      ...refs,
      publicationStatus: 'draft',
      verificationStatus: 'needs_review',
      contentVersion: 1,
      reviewWarnings: [],
      createdBy: new Types.ObjectId(userId),
    });
    const saved = await note.save();
    await this.createRevision(saved, userId, 'created');
    return saved;
  }

  async update(id: string, dto: UpdateGkNoteDto, userId: string) {
    const note = await this.noteModel.findById(id);
    if (!note) throw new NotFoundException('GK Note not found');
    const candidate: any = { ...note.toObject(), ...dto };
    const refs = this.normalizeReferences(candidate);
    await this.assertReferencesExist(refs);
    await this.assertTaxonomyAndFactScope(refs, candidate.knowledgeScope);
    Object.assign(note, dto, refs);
    note.contentVersion = (note.contentVersion || 1) + 1;
    note.publicationStatus = 'draft';
    note.verificationStatus = 'needs_review';
    note.reviewWarnings = ['Content or linked references changed; editorial review is required again.'];
    note.reviewedBy = undefined;
    note.reviewedAt = undefined;
    const saved = await note.save();
    await this.createRevision(saved, userId, 'updated');
    return saved;
  }

  async listRevisions(id: string) {
    const note = await this.noteModel.findById(id).select('_id contentVersion title').lean();
    if (!note) throw new NotFoundException('GK Note not found');
    const revisions = await this.revisionModel.find({ noteId: new Types.ObjectId(id) })
      .sort({ contentVersion: -1 }).lean();
    return { noteId: id, currentVersion: note.contentVersion || 1, revisions };
  }

  private async createRevision(note: any, userId: string, action: 'created' | 'updated') {
    const snapshot = {
      title: note.title, titleNepali: note.titleNepali, slug: note.slug,
      summary: note.summary, summaryNepali: note.summaryNepali,
      sections: note.sections || [], knowledgeScope: note.knowledgeScope,
      categoryIds: note.categoryIds || [], entityIds: note.entityIds || [],
      knowledgeRecordIds: note.knowledgeRecordIds || [], sourceIds: note.sourceIds || [],
      geographicProfileIds: note.geographicProfileIds || [], communityProfileIds: note.communityProfileIds || [],
      comparisonSnapshotIds: note.comparisonSnapshotIds || [], questionIds: note.questionIds || [],
      contentVersion: note.contentVersion || 1,
    };
    await this.revisionModel.create({
      noteId: note._id, contentVersion: note.contentVersion || 1, action,
      editedBy: new Types.ObjectId(userId), snapshot,
    });
  }

  async review(id: string, dto: ReviewGkNoteDto, reviewerId: string) {
    const note = await this.noteModel.findById(id);
    if (!note) throw new NotFoundException('GK Note not found');
    if (dto.status === 'rejected') {
      note.publicationStatus = 'rejected';
      note.verificationStatus = 'needs_review';
      note.reviewWarnings = ['Rejected during editorial review.'];
    } else {
      const refs = this.normalizeReferences(note as any);
      await this.assertReferencesExist(refs);
      await this.assertTaxonomyAndFactScope(refs, note.knowledgeScope);
      await this.assertPublishableReferences(refs);
      if (!note.summary?.trim() || (!note.sections?.length && !note.summary?.trim())) {
        throw new BadRequestException('A GK Note needs educational content before publication');
      }
      note.publicationStatus = 'published';
      note.verificationStatus = 'verified';
      note.reviewWarnings = [];
    }
    note.reviewedBy = new Types.ObjectId(reviewerId);
    note.reviewedAt = new Date();
    return note.save();
  }

  /** Revalidates published notes against their live linked records. Safe to run repeatedly. */
  async auditPublishedDependencies() {
    const notes = await this.noteModel.find({
      publicationStatus: 'published',
      verificationStatus: 'verified',
    }).lean();
    let checked = 0;
    let invalidated = 0;
    const issues: Array<{ noteId: string; reason: string }> = [];

    for (const note of notes as any[]) {
      checked += 1;
      try {
        const refs = this.normalizeReferences(note);
        await this.assertReferencesExist(refs);
        await this.assertTaxonomyAndFactScope(refs, note.knowledgeScope);
        await this.assertPublishableReferences(refs);
      } catch (error) {
        const reason = error instanceof Error ? error.message : 'A linked GK reference is no longer publishable';
        await this.noteModel.updateOne(
          { _id: note._id, publicationStatus: 'published', verificationStatus: 'verified' },
          {
            $set: {
              publicationStatus: 'draft',
              verificationStatus: 'needs_review',
              reviewWarnings: [`Dependency review required: ${reason}`],
            },
            $unset: { reviewedBy: 1, reviewedAt: 1 },
          },
        );
        invalidated += 1;
        issues.push({ noteId: String(note._id), reason });
      }
    }

    return { checked, invalidated, unchanged: checked - invalidated, issues };
  }

  private normalizeReferences(input: any) {
    const fields = ['categoryIds', 'entityIds', 'knowledgeRecordIds', 'sourceIds', 'geographicProfileIds', 'communityProfileIds', 'comparisonSnapshotIds', 'questionIds'];
    const result: Record<string, Types.ObjectId[]> = {};
    for (const field of fields) {
      const values: string[] = (input[field] || []).map(String);
      if (new Set(values).size !== values.length) throw new BadRequestException(`Duplicate ${field} references are not allowed`);
      result[field] = values.map((value) => new Types.ObjectId(value));
    }
    return result;
  }

  private async assertReferencesExist(refs: Record<string, Types.ObjectId[]>) {
    const checks: Array<{ model: Model<any>; ids: Types.ObjectId[] }> = [
      { model: this.categoryModel, ids: refs.categoryIds },
      { model: this.entityModel, ids: refs.entityIds },
      { model: this.knowledgeModel, ids: refs.knowledgeRecordIds },
      { model: this.sourceModel, ids: refs.sourceIds },
      { model: this.geographicModel, ids: refs.geographicProfileIds },
      { model: this.communityModel, ids: refs.communityProfileIds },
      { model: this.comparisonModel, ids: refs.comparisonSnapshotIds },
      { model: this.questionModel, ids: refs.questionIds },
    ];
    for (const { model, ids } of checks) {
      if (!ids.length) continue;
      const count = await (model as any).countDocuments({ _id: { $in: ids } });
      if (count !== ids.length) throw new BadRequestException('One or more linked GK knowledge references do not exist');
    }
  }

  private async assertTaxonomyAndFactScope(
    refs: Record<string, Types.ObjectId[]>,
    knowledgeScope: 'NEPAL' | 'WORLD' | 'IQ',
  ) {
    if (refs.categoryIds.length) {
      const categories = await this.categoryModel.find({
        _id: { $in: refs.categoryIds }, scope: 'global', knowledgeScope, isActive: true,
      }).select('_id').lean();
      if (categories.length !== refs.categoryIds.length) {
        throw new BadRequestException('Every linked taxonomy category must be active and belong to the note knowledge scope');
      }
    }
    if (refs.knowledgeRecordIds.length) {
      const records = await this.knowledgeModel.find({
        _id: { $in: refs.knowledgeRecordIds }, scope: 'global', knowledgeScope,
      }).select('_id').lean();
      if (records.length !== refs.knowledgeRecordIds.length) {
        throw new BadRequestException('Every linked knowledge record must belong to the note knowledge scope');
      }
    }
  }

  private async assertPublishableReferences(refs: Record<string, Types.ObjectId[]>) {
    const checks: Array<{ model: Model<any>; ids: Types.ObjectId[]; state: Record<string, string> }> = [
      { model: this.entityModel, ids: refs.entityIds, state: { lifecycleStatus: 'active', verificationStatus: 'verified', publicationStatus: 'published' } },
      { model: this.knowledgeModel, ids: refs.knowledgeRecordIds, state: { status: 'approved', verificationStatus: 'verified' } },
      { model: this.sourceModel, ids: refs.sourceIds, state: { status: 'active' } },
      { model: this.geographicModel, ids: refs.geographicProfileIds, state: { verificationStatus: 'verified', publicationStatus: 'published' } },
      { model: this.communityModel, ids: refs.communityProfileIds, state: { verificationStatus: 'verified', publicationStatus: 'published' } },
      { model: this.comparisonModel, ids: refs.comparisonSnapshotIds, state: { verificationStatus: 'verified', publicationStatus: 'published' } },
      { model: this.questionModel, ids: refs.questionIds, state: { verificationStatus: 'verified', status: 'approved' } },
    ];
    for (const { model, ids, state } of checks) {
      if (!ids.length) continue;
      const count = await (model as any).countDocuments({ _id: { $in: ids }, ...state });
      if (count !== ids.length) throw new BadRequestException('Every linked GK item must be published/verified (or approved) before the note can be published');
    }
  }

  private escapeRegex(value: string) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
}
