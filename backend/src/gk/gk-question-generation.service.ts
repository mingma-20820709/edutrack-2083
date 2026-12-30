import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { GkCategory } from './schemas/gk-category.schema.js';
import { GkQuestion } from './schemas/gk-question.schema.js';
import { GkKnowledgeRecord } from './schemas/gk-knowledge-record.schema.js';
import { GkGeographicProfile } from './schemas/gk-geographic-profile.schema.js';
import { GkSource } from './schemas/gk-source.schema.js';
import { GkEntity } from './schemas/gk-entity.schema.js';
import { GkComparisonDefinition, GkComparisonSnapshot } from './schemas/gk-comparison.schema.js';
import { GkQuestionTemplate } from './schemas/gk-question-template.schema.js';
import { GkQuestionGenerationJob } from './schemas/gk-question-generation-job.schema.js';
import { GenerateQuestionsFromComparisonDto } from './dto/gk-question-generation.dto.js';
import { CreateGkQuestionTemplateDto } from './dto/gk-question-template.dto.js';

@Injectable()
export class GkQuestionGenerationService {
  constructor(
    @InjectModel(GkComparisonSnapshot.name) private readonly snapshotModel: Model<GkComparisonSnapshot>,
    @InjectModel(GkComparisonDefinition.name) private readonly definitionModel: Model<GkComparisonDefinition>,
    @InjectModel(GkQuestionTemplate.name) private readonly templateModel: Model<GkQuestionTemplate>,
    @InjectModel(GkQuestionGenerationJob.name) private readonly jobModel: Model<GkQuestionGenerationJob>,
    @InjectModel(GkQuestion.name) private readonly questionModel: Model<GkQuestion>,
    @InjectModel(GkKnowledgeRecord.name) private readonly knowledgeModel: Model<GkKnowledgeRecord>,
    @InjectModel(GkEntity.name) private readonly entityModel: Model<GkEntity>,
    @InjectModel(GkCategory.name) private readonly categoryModel: Model<GkCategory>,
    @InjectModel(GkGeographicProfile.name) private readonly geographicProfileModel: Model<GkGeographicProfile>,
    @InjectModel(GkSource.name) private readonly sourceModel: Model<GkSource>,
  ) {}

  async listTemplates(knowledgeScope?: string, entityType?: string) {
    const filter: Record<string, unknown> = { isActive: true };
    if (knowledgeScope) filter.knowledgeScopes = knowledgeScope;
    if (entityType) filter.applicableEntityTypes = entityType;
    return this.templateModel.find(filter).sort({ name: 1 }).lean();
  }

  async createTemplate(dto: CreateGkQuestionTemplateDto, userId: string) {
    if (!/\{(?:rank|value)\}/.test(dto.questionPattern.english)) {
      throw new BadRequestException('The English question pattern must include a {rank} or {value} placeholder');
    }
    if (!dto.knowledgeScopes.length || !dto.applicableEntityTypes.length || !dto.allowedDifficulties.length) {
      throw new BadRequestException('A template needs at least one scope, entity type and difficulty');
    }
    if (dto.comparisonDefinitionId) {
      const definitionExists = await this.definitionModel.exists({ _id: new Types.ObjectId(dto.comparisonDefinitionId), isActive: true });
      if (!definitionExists) throw new NotFoundException('Active comparison definition not found');
    }
    return new this.templateModel({
      ...dto,
      templateCode: dto.templateCode.trim().toUpperCase(),
      answerPredicate: 'ENTITY_NAME',
      isActive: true,
      requiresReview: true,
      requireVerifiedSources: true,
      minimumDistractors: 3,
      createdBy: new Types.ObjectId(userId),
    }).save();
  }

  async listJobs(page = 1, limit = 20) {
    const safePage = Math.max(1, Number(page) || 1);
    const safeLimit = Math.min(100, Math.max(1, Number(limit) || 20));
    const [items, total] = await Promise.all([
      this.jobModel.find().sort({ createdAt: -1 }).skip((safePage - 1) * safeLimit).limit(safeLimit).lean(),
      this.jobModel.countDocuments(),
    ]);
    return { items, page: safePage, limit: safeLimit, total, pages: Math.ceil(total / safeLimit) };
  }

  async generateFromComparison(dto: GenerateQuestionsFromComparisonDto, userId: string) {
    const [snapshot, template, category] = await Promise.all([
      this.snapshotModel.findById(dto.snapshotId).lean(),
      this.templateModel.findOne({ _id: new Types.ObjectId(dto.templateId), isActive: true }).lean(),
      this.categoryModel.findOne({ _id: new Types.ObjectId(dto.categoryId), scope: 'global', isActive: true }).lean(),
    ]);
    if (!snapshot || snapshot.verificationStatus !== 'verified' || snapshot.publicationStatus !== 'published') {
      throw new BadRequestException('Question generation requires a published and verified comparison snapshot');
    }
    if (!template) throw new NotFoundException('Active GK question template not found');
    if (!category || category.parentId) throw new BadRequestException('Choose an active top-level global GK category');
    if (dto.topicId && !dto.subcategoryId) {
      throw new BadRequestException('Choose a subcategory before assigning a generated question to a topic');
    }
    const subcategory: any = dto.subcategoryId
      ? await this.categoryModel.findOne({
          _id: new Types.ObjectId(dto.subcategoryId), scope: 'global', parentId: category._id,
          knowledgeScope: category.knowledgeScope, isActive: true,
        }).lean()
      : undefined;
    if (dto.subcategoryId && !subcategory) {
      throw new BadRequestException('The selected subcategory does not belong to the chosen GK category');
    }
    const topic: any = dto.topicId
      ? await this.categoryModel.findOne({
          _id: new Types.ObjectId(dto.topicId), scope: 'global', parentId: subcategory._id,
          knowledgeScope: category.knowledgeScope, isActive: true,
        }).lean()
      : undefined;
    if (dto.topicId && !topic) {
      throw new BadRequestException('The selected topic does not belong to the chosen GK subcategory');
    }
    if (!template.knowledgeScopes.includes(category.knowledgeScope as any)) {
      throw new BadRequestException('The selected question template and GK category use different knowledge scopes');
    }
    if (template.questionType !== 'mcq' || template.answerPredicate !== 'ENTITY_NAME') {
      throw new BadRequestException('Comparison generation currently supports single-answer MCQ templates with ENTITY_NAME answers');
    }
    if (!template.applicableEntityTypes.includes(snapshot.entityType as any)) {
      throw new BadRequestException('The question template does not support this comparison entity type');
    }
    if (template.comparisonDefinitionId && String(template.comparisonDefinitionId) !== String(snapshot.comparisonDefinitionId)) {
      throw new BadRequestException('The question template is linked to a different comparison definition');
    }
    if (!template.allowedDifficulties?.length) throw new BadRequestException('The question template has no enabled difficulty levels');
    if (dto.difficulty && !template.allowedDifficulties.includes(dto.difficulty)) {
      throw new BadRequestException('The requested difficulty is not enabled on this question template');
    }

    const ranked = [...(snapshot.rankedEntities || [])].sort((a: any, b: any) => a.rank - b.rank);
    if (ranked.length < 4) throw new BadRequestException('At least four ranked entities are required to generate a four-option MCQ');
    const entityIds = [...new Set(ranked.map((item: any) => String(item.entityId)))];
    const entities = await this.entityModel.find({
      _id: { $in: entityIds }, entityType: snapshot.entityType, lifecycleStatus: 'active',
      verificationStatus: 'verified', publicationStatus: 'published',
    }).select('_id names').lean();
    if (entities.length !== entityIds.length) {
      throw new BadRequestException('Every ranked entity must still be active, verified and published');
    }
    const entityById = new Map(entities.map((entity: any) => [String(entity._id), entity]));
    const recordIds = [...new Set(ranked.flatMap((item: any) => (item.knowledgeRecordIds || []).map(String)))];
    if (recordIds.length !== ranked.reduce((sum: number, item: any) => sum + (item.knowledgeRecordIds || []).length, 0)) {
      throw new BadRequestException('Comparison snapshot contains duplicate source fact references');
    }
    if (ranked.some((item: any) => !item.knowledgeRecordIds?.length && !item.geographicProfileIds?.length)) {
      throw new BadRequestException('Every ranked entity must reference a source knowledge record or geographic profile');
    }
    if (!/\{(?:rank|value)\}/.test(template.questionPattern.english)) {
      throw new BadRequestException('The English question pattern must include a {rank} or {value} placeholder to distinguish generated questions');
    }
    const profileIds = [...new Set(ranked.flatMap((item: any) => (item.geographicProfileIds || []).map(String)))];
    const [records, profiles] = await Promise.all([
      recordIds.length ? this.knowledgeModel.find({
        _id: { $in: recordIds }, scope: 'global', status: 'approved', verificationStatus: 'verified',
        'measurement.metric': snapshot.metric,
        $and: [
          { $or: [{ validFrom: { $exists: false } }, { validFrom: null }, { validFrom: { $lte: snapshot.referenceDate } }] },
          { $or: [{ validUntil: { $exists: false } }, { validUntil: null }, { validUntil: { $gte: snapshot.referenceDate } }] },
          { $or: [{ 'measurement.measuredAt': { $exists: false } }, { 'measurement.measuredAt': null }, { 'measurement.measuredAt': { $lte: snapshot.referenceDate } }] },
        ],
      }).select('_id sources').lean() : Promise.resolve([]),
      profileIds.length ? this.geographicProfileModel.find({
        _id: { $in: profileIds }, verificationStatus: 'verified', publicationStatus: 'published',
        'measurements.metric': snapshot.metric, sourceIds: { $exists: true, $not: { $size: 0 } },
      }).select('_id featureEntityId measurements sourceIds').lean() : Promise.resolve([]),
    ]);
    if (records.length !== recordIds.length || profiles.length !== profileIds.length) {
      throw new BadRequestException('Every ranked result must still have valid, published and verified source evidence');
    }
    const profileSourceIds = [...new Set(profiles.flatMap((profile: any) => (profile.sourceIds || []).map(String)))];
    const activeProfileSources = profileSourceIds.length ? await this.sourceModel.find({
      _id: { $in: profileSourceIds }, status: 'active', url: { $regex: '^https?://' },
    }).select('_id').lean() : [];
    const activeProfileSourceSet = new Set(activeProfileSources.map((source: any) => String(source._id)));
    if (profiles.some((profile: any) => !profile.sourceIds?.length || profile.sourceIds.some((sourceId: any) => !activeProfileSourceSet.has(String(sourceId))))) {
      throw new BadRequestException('Every geographic profile must retain active, traceable source records before question generation');
    }
    for (const item of ranked) {
      for (const profileId of item.geographicProfileIds || []) {
        const profile: any = profiles.find((candidate: any) => String(candidate._id) === String(profileId));
        if (!profile || String(profile.featureEntityId) !== String(item.entityId) ||
            !profile.measurements?.some((measurement: any) => measurement.metric === snapshot.metric &&
              Number.isFinite(measurement.normalizedValue ?? measurement.value) &&
              (!measurement.measuredAt || new Date(measurement.measuredAt) <= new Date(snapshot.referenceDate)))) {
          throw new BadRequestException('A geographic profile no longer supports its ranked entity and metric');
        }
      }
    }
    if (records.some((record: any) => !record.sources?.some((source: any) =>
      (source.url && /^https?:\/\//i.test(source.url)) || source.locator?.trim(),
    ))) {
      throw new BadRequestException('Every comparison fact must retain a traceable source before question generation');
    }

    const usesRankAsAnswerKey = template.questionPattern.english.includes('{rank}');
    const answerKeyCounts = new Map<string, number>();
    for (const item of ranked) {
      const answerKey = usesRankAsAnswerKey
        ? String(item.rank)
        : String(item.normalizedValue ?? item.measuredValue);
      answerKeyCounts.set(answerKey, (answerKeyCounts.get(answerKey) || 0) + 1);
    }
    const namedRows = ranked.filter((item: any) => {
      const entity: any = entityById.get(String(item.entityId));
      return Boolean(entity?.names?.english || entity?.names?.primary);
    });
    const eligibleTargets = namedRows.filter((item: any) => {
      const answerKey = usesRankAsAnswerKey
        ? String(item.rank)
        : String(item.normalizedValue ?? item.measuredValue);
      // A tied rank/value would make a single-answer MCQ ambiguous, so skip it as a target.
      return answerKeyCounts.get(answerKey) === 1;
    });
    const requestedTargets = eligibleTargets.slice(0, dto.requestedCount);
    if (!requestedTargets.length) throw new BadRequestException('No unambiguous ranked entity has a usable display name');
    const generationKeys = requestedTargets.map((item: any) =>
      `comparison:${snapshot._id}:template:${template._id}:category:${category._id}:subcategory:${dto.subcategoryId || 'none'}:topic:${dto.topicId || 'none'}:entity:${item.entityId}`,
    );
    const existingQuestions = await this.questionModel.find({ generationKey: { $in: generationKeys } })
      .select('generationKey').lean();
    const existingKeys = new Set(existingQuestions.map((item: any) => item.generationKey));
    const targetsToGenerate = requestedTargets.filter((_item: any, index: number) => !existingKeys.has(generationKeys[index]));
    const count = targetsToGenerate.length;
    if (!count) throw new BadRequestException('Questions for all requested entities have already been generated from this snapshot and template');
    const job = new this.jobModel({
      jobCode: `GK-CMP-${Date.now()}-${new Types.ObjectId().toString().slice(-6)}`,
      initiatedBy: new Types.ObjectId(userId),
      knowledgeScope: category.knowledgeScope,
      categoryIds: [category._id],
      topicIds: topic ? [topic._id] : [],
      comparisonCodes: [snapshot.comparisonCode],
      questionTypes: ['mcq'],
      difficulties: dto.difficulty ? [dto.difficulty] : template.allowedDifficulties,
      requestedCount: dto.requestedCount,
      generatedCount: 0,
      rejectedCount: dto.requestedCount - count,
      status: 'running',
    });
    await job.save();

    try {
      const generated: any[] = [];
      for (let index = 0; index < targetsToGenerate.length; index += 1) {
        const target = targetsToGenerate[index];
        const targetEntity: any = entityById.get(String(target.entityId));
        const targetName = targetEntity.names.english || targetEntity.names.primary;
        const targetNameNepali = targetEntity.names.nepali;
        const difficulty = dto.difficulty || template.allowedDifficulties[index % template.allowedDifficulties.length];
        const distractorRows = namedRows.filter((item: any) => String(item.entityId) !== String(target.entityId))
          .slice(0, 3);
        if (distractorRows.length < 3) continue;
        const replacements: Record<string, string> = {
          '{rank}': String(target.rank),
          '{metric}': snapshot.metric.toLowerCase().replace(/_/g, ' '),
          '{scope}': snapshot.scope.toLowerCase().replace(/_/g, ' '),
          '{entityType}': snapshot.entityType.toLowerCase().replace(/_/g, ' '),
          '{value}': String(target.normalizedValue ?? target.measuredValue),
          '{unit}': target.normalizedUnit || target.unit,
        };
        let questionText = template.questionPattern.english;
        for (const [token, value] of Object.entries(replacements)) questionText = questionText.split(token).join(value);
        if (!questionText.trim()) continue;
        const distractorEntities = distractorRows.map((item: any) => entityById.get(String(item.entityId)));
        const hasCompleteNepaliOptions = Boolean(targetNameNepali) && distractorEntities.every((entity: any) => Boolean(entity?.names?.nepali));
        let questionTextNepali: string | undefined;
        if (template.questionPattern.nepali?.trim() && hasCompleteNepaliOptions) {
          questionTextNepali = template.questionPattern.nepali;
          for (const [token, value] of Object.entries(replacements)) questionTextNepali = questionTextNepali.split(token).join(value);
        }
        const evidenceRows = [target, ...distractorRows];
        const questionRecordIds = [...new Set(evidenceRows.flatMap((item: any) => (item.knowledgeRecordIds || []).map(String)))];
        const questionProfileIds = [...new Set(evidenceRows.flatMap((item: any) => (item.geographicProfileIds || []).map(String)))];
        const options = [
          { text: targetName, ...(targetNameNepali ? { textNepali: targetNameNepali } : {}), ...(target.knowledgeRecordIds?.[0] ? { knowledgeRecordId: target.knowledgeRecordIds[0] } : {}), ...(target.geographicProfileIds?.[0] ? { geographicProfileId: target.geographicProfileIds[0] } : {}), isCorrect: true },
          ...distractorRows.map((item: any) => {
            const entity: any = entityById.get(String(item.entityId));
            return {
              text: entity.names.english || entity.names.primary,
              ...(entity.names.nepali ? { textNepali: entity.names.nepali } : {}),
              ...(item.knowledgeRecordIds?.[0] ? { knowledgeRecordId: item.knowledgeRecordIds[0] } : {}),
              ...(item.geographicProfileIds?.[0] ? { geographicProfileId: item.geographicProfileIds[0] } : {}),
              isCorrect: false,
            };
          }),
        ];
        for (let optionIndex = options.length - 1; optionIndex > 0; optionIndex -= 1) {
          const swap = Math.floor(Math.random() * (optionIndex + 1));
          [options[optionIndex], options[swap]] = [options[swap], options[optionIndex]];
        }
        const firstSource = records.find((record: any) => String(record._id) === String(target.knowledgeRecordIds?.[0] || ''))?.sources?.[0];
        generated.push({
          scope: 'global', text: questionText,
          ...(questionTextNepali ? { textNepali: questionTextNepali } : {}),
          type: 'mcq', options,
          knowledgeRecordIds: questionRecordIds.map((id) => new Types.ObjectId(id)),
          geographicProfileIds: questionProfileIds.map((id) => new Types.ObjectId(id)),
          correctAnswer: targetName, ...(targetNameNepali ? { correctAnswerNepali: targetNameNepali } : {}),
          explanation: `Based on the verified ${snapshot.metric.toLowerCase().replace(/_/g, ' ')} comparison snapshot dated ${new Date(snapshot.referenceDate).toISOString().slice(0, 10)}.`,
          categoryId: category._id,
          ...(subcategory ? { subcategoryId: subcategory._id } : {}),
          ...(topic ? { topicId: topic._id, subtopicId: topic._id } : {}),
          difficulty, language: questionTextNepali ? 'bilingual' : 'english',
          presentationType: 'text', verificationStatus: 'needs_review', status: 'pending',
          sourceName: firstSource?.name || 'Verified GK comparison sources',
          sourceUrl: firstSource?.url, sourcePublishedAt: firstSource?.publishedAt,
          createdBy: new Types.ObjectId(userId), seedSource: `comparison:${snapshot.comparisonCode}`,
          comparisonSnapshotId: snapshot._id,
          generationKey: `comparison:${snapshot._id}:template:${template._id}:category:${category._id}:subcategory:${dto.subcategoryId || 'none'}:topic:${dto.topicId || 'none'}:entity:${target.entityId}`,
          tags: ['comparison', snapshot.comparisonCode.toLowerCase(), snapshot.scope.toLowerCase()],
        });
      }
      if (!generated.length) throw new BadRequestException('No valid questions could be produced from this snapshot');
      const inserted = await this.questionModel.insertMany(generated, { ordered: true });
      job.generatedCount = inserted.length;
      job.status = inserted.length >= dto.requestedCount ? 'completed' : 'completed_with_warnings';
      job.resultQuestionIds = inserted.map((item: any) => item._id);
      if (job.status === 'completed_with_warnings') job.warnings = ['Some requested questions could not be generated from the available ranked entities.'];
      job.completedAt = new Date();
      await job.save();
      return { job, questions: inserted };
    } catch (error) {
      job.status = 'failed';
      job.warnings = [error instanceof Error ? error.message : 'Question generation failed'];
      job.completedAt = new Date();
      await job.save();
      throw error;
    }
  }
}
