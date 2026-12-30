import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import { UserRole } from '../users/schemas/user.schema.js';
import { GkCategory } from './schemas/gk-category.schema.js';
import { GkQuestion } from './schemas/gk-question.schema.js';
import { GkKnowledgeRecord } from './schemas/gk-knowledge-record.schema.js';
import { GkQuestionReport } from './schemas/gk-question-report.schema.js';
import { GkEntity } from './schemas/gk-entity.schema.js';
import { CreateGkKnowledgeRecordDto, GenerateGkQuestionFromKnowledgeDto, QueryGkKnowledgeRecordsDto, ReviewGkKnowledgeRecordDto, UpdateGkKnowledgeRecordDto } from './dto/gk-knowledge-record.dto.js';
import { CreateGkQuestionDto, QueryGkQuestionsDto, ReviewGkQuestionDto, UpdateGkQuestionDto } from './dto/gk-question.dto.js';
import { CreateGkQuestionReportDto, QueryGkQuestionReportsDto, ReviewGkQuestionReportDto } from './dto/gk-question-report.dto.js';

@Injectable()
export class GkService {
  constructor(
    @InjectModel(GkCategory.name) private readonly categoryModel: Model<GkCategory>,
    @InjectModel(GkQuestion.name) private readonly questionModel: Model<GkQuestion>,
    @InjectModel(GkKnowledgeRecord.name) private readonly knowledgeModel: Model<GkKnowledgeRecord>,
    @InjectModel(GkQuestionReport.name) private readonly questionReportModel: Model<GkQuestionReport>,
    @InjectModel(GkEntity.name) private readonly entityModel: Model<GkEntity>,
  ) {}

  async categories() {
    return this.categoryModel.find({ scope: 'global', isActive: true })
      .sort({ parentId: 1, sortOrder: 1, name: 1 }).lean();
  }

  async generateQuestionFromKnowledge(dto: GenerateGkQuestionFromKnowledgeDto, userId: string) {
    const source = await this.getKnowledgeRecord(dto.knowledgeRecordId);
    if (source.status !== 'approved' || source.verificationStatus !== 'verified') {
      throw new BadRequestException('Question generation requires an approved and verified knowledge record');
    }
    const now = new Date();
    if ((source.validFrom && new Date(source.validFrom).getTime() > now.getTime()) ||
        (source.validUntil && new Date(source.validUntil).getTime() < now.getTime())) {
      throw new BadRequestException('The selected knowledge record is outside its validity period');
    }
    const attribute = source.attributes?.find((item) => item.key.toUpperCase() === dto.attributeKey.trim().toUpperCase());
    if (!attribute) throw new BadRequestException('The selected attribute does not exist on this knowledge record');
    if (attribute.valueType === 'RECORD_REF' || attribute.valueType === 'DATE_RANGE') {
      throw new BadRequestException('This attribute type is not yet supported for single-answer MCQ generation');
    }
    const answerSemanticType = this.knowledgeAttributeSemanticType(attribute);
    if (!answerSemanticType) {
      throw new BadRequestException('Set a supported semantic answer type for this attribute before generating MCQs; the system will not guess the answer domain');
    }
    const correctAnswer = this.knowledgeAttributeAnswer(attribute, 'english');
    if (!correctAnswer) throw new BadRequestException('The selected attribute has no usable English answer value');
    const needsNepali = dto.language === 'nepali' || dto.language === 'bilingual';
    if (needsNepali && !source.titleNepali?.trim()) {
      throw new BadRequestException('Add a Nepali title to the source knowledge record before generating a Nepali or bilingual question');
    }
    const correctAnswerNepali = needsNepali ? this.knowledgeAttributeAnswer(attribute, 'nepali') : undefined;
    if (needsNepali && !correctAnswerNepali) {
      throw new BadRequestException('Add a verified Nepali display value for this fact before generating a Nepali or bilingual question');
    }

    const candidates = await this.knowledgeModel.find({
      _id: { $ne: source._id },
      scope: 'global',
      knowledgeScope: source.knowledgeScope,
      status: 'approved',
      verificationStatus: 'verified',
      attributes: { $elemMatch: { key: attribute.key, valueType: attribute.valueType, $or: [{ semanticType: answerSemanticType }, { semanticType: { $exists: false } }, { semanticType: null }] } },
      $and: [
        { $or: [{ validFrom: { $exists: false } }, { validFrom: null }, { validFrom: { $lte: now } }] },
        { $or: [{ validUntil: { $exists: false } }, { validUntil: null }, { validUntil: { $gte: now } }] },
      ],
    }).limit(200).lean();

    const answerKey = this.normalizeKnowledgeAnswer(correctAnswer);
    const seen = new Set([answerKey]);
    const seenNepali = new Set(correctAnswerNepali ? [this.normalizeKnowledgeAnswer(correctAnswerNepali)] : []);
    const distractors: Array<{ text: string; textNepali?: string; recordId: Types.ObjectId }> = [];
    for (const record of candidates) {
      const matching = record.attributes?.find((item) =>
        item.key.toUpperCase() === attribute.key.toUpperCase() && item.valueType === attribute.valueType);
      if (!matching || this.knowledgeAttributeSemanticType(matching) !== answerSemanticType) continue;
      const answer = this.knowledgeAttributeAnswer(matching, 'english');
      if (!answer) continue;
      const answerNepali = needsNepali ? this.knowledgeAttributeAnswer(matching, 'nepali') : undefined;
      if (needsNepali && !answerNepali) continue;
      const normalized = this.normalizeKnowledgeAnswer(answer);
      if (!normalized || seen.has(normalized)) continue;
      const normalizedNepali = answerNepali ? this.normalizeKnowledgeAnswer(answerNepali) : undefined;
      if (needsNepali && (!normalizedNepali || seenNepali.has(normalizedNepali))) continue;
      seen.add(normalized);
      if (normalizedNepali) seenNepali.add(normalizedNepali);
      distractors.push({ text: answer, textNepali: answerNepali, recordId: record._id as Types.ObjectId });
      if (distractors.length === 3) break;
    }
    if (distractors.length < 3) {
      throw new BadRequestException(
        `Not enough distinct verified facts for safe distractors: need 3, found ${distractors.length}. Add more approved records with the same record type and attribute.`,
      );
    }

    const attributeLabel = this.knowledgeAttributeLabel(attribute.key);
    const questionText = `What is the ${attributeLabel} of ${source.title}?`;
    const questionTextNepali = needsNepali
      ? `${source.titleNepali} को ${this.knowledgeAttributeLabelNepali(attribute.key)} के हो?`
      : undefined;
    const options = [
      { text: correctAnswer, ...(needsNepali ? { textNepali: correctAnswerNepali } : {}), knowledgeRecordId: source._id, isCorrect: true },
      ...distractors.map(({ text, textNepali, recordId }) => ({ text, ...(needsNepali ? { textNepali } : {}), knowledgeRecordId: recordId, isCorrect: false })),
    ];
    for (let index = options.length - 1; index > 0; index -= 1) {
      const swap = Math.floor(Math.random() * (index + 1));
      [options[index], options[swap]] = [options[swap], options[index]];
    }
    const firstSource = source.sources?.[0];
    return new this.questionModel({
      scope: 'global',
      text: questionText,
      ...(questionTextNepali ? { textNepali: questionTextNepali } : {}),
      type: 'mcq',
      options,
      knowledgeRecordIds: [source._id, ...distractors.map(({ recordId }) => recordId)],
      correctAnswer,
      ...(correctAnswerNepali ? { correctAnswerNepali } : {}),
      explanation: source.description || `Answer derived from the verified ${attribute.key.toLowerCase()} fact for ${source.title}.`,
      ...(needsNepali && source.descriptionNepali ? { explanationNepali: source.descriptionNepali } : {}),
      categoryId: source.categoryId,
      subcategoryId: source.subcategoryId,
      topicId: source.topicId,
      subtopicId: source.topicId,
      sourceName: firstSource?.name || 'Verified GK knowledge record',
      sourceUrl: firstSource?.url,
      sourcePublishedAt: firstSource?.publishedAt,
      // Source facts may be verified, but the generated wording, distractors,
      // and language presentation still require an independent human review.
      verificationStatus: 'needs_review',
      difficulty: dto.difficulty || 'medium',
      language: dto.language || 'english',
      presentationType: 'text',
      status: 'pending',
      createdBy: new Types.ObjectId(userId),
      tags: [source.recordType.toLowerCase(), attribute.key.toLowerCase(), source.knowledgeScope.toLowerCase()],
    }).save();
  }

  private knowledgeAttributeSemanticType(attribute: any): string | undefined {
    if (attribute.semanticType) return attribute.semanticType;
    const key = String(attribute.key || '').toUpperCase();
    const keyTypes: Record<string, string> = {
      CAPITAL: 'CITY', CAPITAL_CITY: 'CITY', CITY: 'CITY', DISTRICT: 'DISTRICT', CONTINENT: 'CONTINENT', OCEAN: 'OCEAN', SEA: 'SEA', DESERT: 'DESERT', ISLAND: 'ISLAND', PENINSULA: 'PENINSULA',
      PROVINCE: 'PROVINCE', COUNTRY: 'COUNTRY', NATION: 'COUNTRY',
      RIVER: 'RIVER', LAKE: 'LAKE', MOUNTAIN: 'MOUNTAIN', PEAK: 'MOUNTAIN', NATIONAL_PARK: 'NATIONAL_PARK', SPECIES: 'SPECIES',
      LOCATION: 'PLACE', PLACE: 'PLACE', HEADQUARTERS: 'PLACE',
      RULER: 'PERSON', KING: 'PERSON', QUEEN: 'PERSON', PRIME_MINISTER: 'PERSON',
      PRESIDENT: 'PERSON', MAYOR: 'PERSON', FOUNDER: 'PERSON', AUTHOR: 'PERSON',
      INVENTOR: 'PERSON', SCIENTIST: 'PERSON', LEADER: 'PERSON',
      EVENT_DATE: 'DATE', DATE_OF_BIRTH: 'DATE', DATE_OF_DEATH: 'DATE',
      FOUNDING_YEAR: 'YEAR', ESTABLISHED_YEAR: 'YEAR', YEAR: 'YEAR',
      HEIGHT: 'NUMBER', LENGTH: 'NUMBER', AREA: 'NUMBER', POPULATION: 'NUMBER',
      NUMBER: 'NUMBER', DURATION: 'DURATION', CURRENCY: 'CURRENCY',
      LANGUAGE: 'LANGUAGE', BOOK: 'BOOK', ORGANISATION: 'ORGANISATION',
      EVENT: 'EVENT', TREATY: 'TREATY', AWARD: 'AWARD', INVENTION: 'INVENTION', DISCOVERY: 'DISCOVERY', SPORT: 'SPORT', TOURNAMENT: 'TOURNAMENT', INSTITUTION: 'INSTITUTION', IS_CAPITAL: 'BOOLEAN',
    };
    return keyTypes[key];
  }

  private knowledgeAttributeAnswer(attribute: any, language: 'english' | 'nepali' = 'english'): string | undefined {
    if (language === 'nepali' && attribute.displayValueNepali?.trim()) return attribute.displayValueNepali.trim();
    if (language === 'english' && attribute.displayValue?.trim()) return attribute.displayValue.trim();
    switch (attribute.valueType) {
      case 'TEXT': return language === 'english' ? attribute.textValue?.trim() || undefined : undefined;
      case 'NUMBER':
      case 'YEAR': return attribute.numberValue === undefined ? undefined : String(attribute.numberValue);
      case 'DATE': return attribute.dateValue ? new Date(attribute.dateValue).toISOString().slice(0, 10) : undefined;
      case 'BOOLEAN': return attribute.booleanValue === undefined ? undefined : (language === 'nepali' ? (attribute.booleanValue ? 'हो' : 'होइन') : (attribute.booleanValue ? 'Yes' : 'No'));
      case 'LOCATION': return language === 'english' ? attribute.locationName?.trim() || attribute.locationAddress?.trim() || undefined : undefined;
      default: return undefined;
    }
  }

  private knowledgeAttributeLabelNepali(key: string): string {
    const labels: Record<string, string> = {
      CAPITAL: 'राजधानी', CAPITAL_CITY: 'राजधानी', FOUNDING_YEAR: 'स्थापना वर्ष', ESTABLISHED_YEAR: 'स्थापना वर्ष',
      DATE_OF_BIRTH: 'जन्म मिति', DATE_OF_DEATH: 'मृत्यु मिति', EVENT_DATE: 'मिति', YEAR: 'वर्ष',
      RULER: 'शासक', KING: 'राजा', PRIME_MINISTER: 'प्रधानमन्त्री', PRESIDENT: 'राष्ट्रपति',
      HEADQUARTERS: 'मुख्यालय', LOCATION: 'स्थान', HEIGHT: 'उचाइ', LENGTH: 'लम्बाइ', AREA: 'क्षेत्रफल', POPULATION: 'जनसङ्ख्या',
    };
    return labels[key.toUpperCase()] || key.toLowerCase().replace(/_/g, ' ');
  }

  private normalizeKnowledgeAnswer(value: string): string {
    return value.normalize('NFKC').trim().replace(/\s+/g, ' ').toLocaleLowerCase();
  }

  private knowledgeAttributeLabel(key: string): string {
    const labels: Record<string, string> = {
      CAPITAL: 'capital city',
      CAPITAL_CITY: 'capital city',
      FOUNDING_YEAR: 'founding year',
      ESTABLISHED_YEAR: 'year of establishment',
      DATE_OF_BIRTH: 'date of birth',
      DATE_OF_DEATH: 'date of death',
      EVENT_DATE: 'date',
      YEAR: 'year',
      RULER: 'ruler',
      KING: 'king',
      PRIME_MINISTER: 'prime minister',
      PRESIDENT: 'president',
      HEADQUARTERS: 'headquarters',
      LOCATION: 'location',
      HEIGHT: 'height',
      LENGTH: 'length',
      AREA: 'area',
      POPULATION: 'population',
    };
    return labels[key.toUpperCase()] || key.toLowerCase().replace(/_/g, ' ');
  }

  private assertMediaConfiguration(
    questionFormat: 'TEXT' | 'IMAGE' | undefined,
    presentationType: string | undefined,
    mediaUrl: string | undefined,
    mediaType: string | undefined,
  ) {
    const visualPresentations = ['image', 'symbol', 'diagram', 'map', 'equation'];
    const expectedType = presentationType === 'text' || !presentationType
      ? undefined
      : visualPresentations.includes(presentationType) ? 'image' : presentationType;
    const requiresMedia = questionFormat === 'IMAGE' || Boolean(expectedType);
    if (requiresMedia && !mediaUrl?.trim()) {
      throw new BadRequestException('A media URL is required for non-text question presentation');
    }
    if (questionFormat === 'IMAGE' && mediaType !== 'image') {
      throw new BadRequestException('Image-based questions must use an image media asset');
    }
    if (expectedType && mediaType !== expectedType) {
      throw new BadRequestException(`The selected ${presentationType} presentation requires a ${expectedType} media asset`);
    }
  }

  async create(dto: CreateGkQuestionDto, userId: string) {
    if (dto.verificationStatus === 'verified' || dto.verifiedAt) {
      throw new BadRequestException('New GK questions must pass a separate verification step before they can be marked verified');
    }
    if (dto.status === 'approved') {
      throw new BadRequestException('New GK questions must be created as draft or pending and published through the separate review workflow');
    }
    const topicId = dto.topicId ?? dto.subtopicId;
    if (dto.topicId && dto.subtopicId && dto.topicId !== dto.subtopicId) throw new BadRequestException('Use one topic reference; topicId and legacy subtopicId cannot differ');
    await this.assertCategory(dto.categoryId, dto.subcategoryId, topicId);
    const optionKnowledgeIds = (dto.options ?? []).flatMap((option) => option.knowledgeRecordId ? [option.knowledgeRecordId] : []);
    this.assertUniqueKnowledgeRecordIds(dto.knowledgeRecordIds ?? []);
    this.assertUniqueKnowledgeRecordIds(optionKnowledgeIds);
    await this.assertApprovedKnowledgeRecords([...new Set([...(dto.knowledgeRecordIds ?? []), ...optionKnowledgeIds])]);
    this.assertValidityWindow(dto.validFrom, dto.validUntil);
    this.assertVerificationSource(dto.verificationStatus, dto.sourceName, dto.sourceUrl);
    this.assertQuestionAnswerConfiguration(dto.type, dto.options ?? []);
    this.assertMediaConfiguration(dto.questionFormat, dto.presentationType, dto.mediaUrl, dto.mediaType);
    const options = dto.options ?? [];
    return new this.questionModel({
      ...dto,
      knowledgeRecordIds: (dto.knowledgeRecordIds ?? []).map((id) => new Types.ObjectId(id)),
      verifiedAt: undefined,
      scope: 'global',
      categoryId: new Types.ObjectId(dto.categoryId),
      subcategoryId: dto.subcategoryId ? new Types.ObjectId(dto.subcategoryId) : undefined,
      topicId: topicId ? new Types.ObjectId(topicId) : undefined,
      subtopicId: topicId ? new Types.ObjectId(topicId) : undefined,
      createdBy: new Types.ObjectId(userId),
      status: dto.status ?? 'draft',
    }).save();
  }

  async importQuestions(items: CreateGkQuestionDto[], mode: 'preview' | 'apply', userId: string) {
    if (!items.length) throw new BadRequestException('Provide at least one GK question to import');
    if (items.length > 100) throw new BadRequestException('Question import batches are limited to 100 items');

    const seen = new Set<string>();
    const normalizedItems = items.map((item, index) => {
      if (item.verificationStatus === 'verified' || item.verifiedAt || item.status === 'approved') {
        throw new BadRequestException(`Import row ${index + 1} cannot be pre-verified or pre-approved`);
      }
      if (!item.knowledgeRecordIds?.length && !item.options?.some((option) => option.knowledgeRecordId) &&
          !item.sourceName?.trim() && !item.sourceUrl?.trim()) {
        throw new BadRequestException(`Import row ${index + 1} needs knowledge-record provenance or a named source reference`);
      }
      if (!item.difficulty || !item.language || !item.questionFormat || !item.presentationType) {
        throw new BadRequestException(`Import row ${index + 1} must explicitly provide difficulty, language, questionFormat and presentationType`);
      }
      if (!item.explanation?.trim()) {
        throw new BadRequestException(`Import row ${index + 1} needs an evidence-based English explanation`);
      }
      if (item.language !== 'english') {
        if (!item.textNepali?.trim() || !item.correctAnswerNepali?.trim() || !item.explanationNepali?.trim()) {
          throw new BadRequestException(`Import row ${index + 1} needs reviewed Nepali question, answer and explanation text for its selected language`);
        }
        if ((item.options ?? []).some((option) => !option.textNepali?.trim())) {
          throw new BadRequestException(`Import row ${index + 1} needs reviewed Nepali text for every displayed option`);
        }
      }
      const topicId = item.topicId ?? item.subtopicId;
      if (item.topicId && item.subtopicId && item.topicId !== item.subtopicId) {
        throw new BadRequestException(`Import row ${index + 1} has conflicting topicId and legacy subtopicId values`);
      }
      const identity = [item.categoryId, this.normalizeKnowledgeAnswer(item.text)].join('|');
      if (seen.has(identity)) throw new BadRequestException(`Import contains duplicate question text/category at row ${index + 1}`);
      seen.add(identity);
      return { ...item, topicId, subtopicId: topicId, text: item.text.trim() };
    });

    const categoryIds = [...new Set(normalizedItems.map((item) => item.categoryId))].map((id) => new Types.ObjectId(id));
    const existing = await this.questionModel.find({
      scope: 'global',
      categoryId: { $in: categoryIds },
    }).select('_id categoryId text').lean();
    const existingKeys = new Set(existing.map((question: any) =>
      [String(question.categoryId), this.normalizeKnowledgeAnswer(question.text)].join('|')));

    const rows: Array<{ index: number; text: string; outcome: 'ready' | 'duplicate'; reason?: string }> = [];
    for (let index = 0; index < normalizedItems.length; index += 1) {
      const item = normalizedItems[index];
      const identity = [item.categoryId, this.normalizeKnowledgeAnswer(item.text)].join('|');
      if (existingKeys.has(identity)) {
        rows.push({ index: index + 1, text: item.text, outcome: 'duplicate', reason: 'Matching question text already exists in this category' });
        continue;
      }
      await this.assertCategory(item.categoryId, item.subcategoryId, item.topicId);
      const provenanceIds = [
        ...(item.knowledgeRecordIds ?? []),
        ...(item.options ?? []).flatMap((option) => option.knowledgeRecordId ? [option.knowledgeRecordId] : []),
      ];
      this.assertUniqueKnowledgeRecordIds(item.knowledgeRecordIds ?? []);
      this.assertUniqueKnowledgeRecordIds((item.options ?? []).flatMap((option) => option.knowledgeRecordId ? [option.knowledgeRecordId] : []));
      await this.assertApprovedKnowledgeRecords([...new Set(provenanceIds)]);
      this.assertValidityWindow(item.validFrom, item.validUntil);
      this.assertQuestionAnswerConfiguration(item.type, item.options ?? []);
      this.assertMediaConfiguration(item.questionFormat, item.presentationType, item.mediaUrl, item.mediaType);
      rows.push({ index: index + 1, text: item.text, outcome: 'ready' });
    }

    const readyItems = normalizedItems.filter((item) => !existingKeys.has(
      [item.categoryId, this.normalizeKnowledgeAnswer(item.text)].join('|')));
    if (mode === 'preview') {
      return { mode, total: items.length, ready: readyItems.length, duplicates: items.length - readyItems.length, inserted: 0, rows };
    }

    const documents = readyItems.map((item) => ({
      ...item,
      scope: 'global',
      categoryId: new Types.ObjectId(item.categoryId),
      subcategoryId: item.subcategoryId ? new Types.ObjectId(item.subcategoryId) : undefined,
      topicId: item.topicId ? new Types.ObjectId(item.topicId) : undefined,
      subtopicId: item.topicId ? new Types.ObjectId(item.topicId) : undefined,
      knowledgeRecordIds: (item.knowledgeRecordIds ?? []).map((id) => new Types.ObjectId(id)),
      options: (item.options ?? []).map((option) => ({
        ...option,
        knowledgeRecordId: option.knowledgeRecordId ? new Types.ObjectId(option.knowledgeRecordId) : undefined,
      })),
      createdBy: new Types.ObjectId(userId),
      verificationStatus: 'unverified',
      verifiedAt: undefined,
      status: 'pending',
      seedSource: item.seedSource?.trim() || 'gk-content-batch',
    }));
    const inserted = documents.length ? await this.questionModel.insertMany(documents, { ordered: true }) : [];
    return { mode, total: items.length, ready: readyItems.length, duplicates: items.length - readyItems.length, inserted: inserted.length, rows };
  }

  async findAll(query: QueryGkQuestionsDto, role: UserRole) {
    const filter: Record<string, unknown> = { scope: 'global' };
    // School users can consume approved global questions only. Draft, pending,
    // rejected and review metadata remain visible only to platform administrators.
    if (role !== UserRole.PLATFORM_ADMIN) {
      filter.status = 'approved';
      filter.verificationStatus = 'verified';
    }
    else if (query.status) filter.status = query.status;
    if (query.knowledgeScope) {
      const scopedCategories = await this.categoryModel.find({
        scope: 'global',
        knowledgeScope: query.knowledgeScope,
        parentId: null,
        isActive: true,
      }).select('_id').lean();
      const scopedIds = scopedCategories.map((category) => String(category._id));
      if (query.categoryId) {
        filter.categoryId = scopedIds.includes(query.categoryId)
          ? new Types.ObjectId(query.categoryId)
          : { $in: [] };
      } else {
        filter.categoryId = { $in: scopedCategories.map((category) => category._id) };
      }
    } else if (query.categoryId) {
      filter.categoryId = new Types.ObjectId(query.categoryId);
    }
    if (query.subcategoryId) filter.subcategoryId = new Types.ObjectId(query.subcategoryId);
    const topicFilterId = query.topicId ?? query.subtopicId;
    if (query.topicId && query.subtopicId && query.topicId !== query.subtopicId) throw new BadRequestException('Use one topic filter; topicId and legacy subtopicId cannot differ');
    if (topicFilterId) { const topicObjectId = new Types.ObjectId(topicFilterId); filter.$and = [...(Array.isArray(filter.$and) ? filter.$and : []), { $or: [{ topicId: topicObjectId }, { topicId: { $exists: false }, subtopicId: topicObjectId }] }]; }
    if (role === UserRole.PLATFORM_ADMIN && query.verificationStatus) filter.verificationStatus = query.verificationStatus;
    if (role !== UserRole.PLATFORM_ADMIN) {
      const now = new Date();
      filter.$and = [...(Array.isArray(filter.$and) ? filter.$and : []),
        { $or: [{ validFrom: { $exists: false } }, { validFrom: null }, { validFrom: { $lte: now } }] },
        { $or: [{ validUntil: { $exists: false } }, { validUntil: null }, { validUntil: { $gte: now } }] },
      ];
    }
    if (query.difficulty) filter.difficulty = query.difficulty;
    if (query.language) filter.language = query.language;
    if (query.type) filter.type = query.type;
    if (query.questionFormat) filter.questionFormat = query.questionFormat;
    if (query.search?.trim()) {
      const escaped = query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [{ text: { $regex: escaped, $options: 'i' } }, { textNepali: { $regex: escaped, $options: 'i' } }];
    }
    const page = Math.max(query.page || 1, 1);
    const limit = Math.min(Math.max(query.limit || 20, 1), 100);
    const skip = (page - 1) * limit;
    const [data, total] = await Promise.all([
      this.questionModel.find(filter).sort({ createdAt: -1, _id: -1 }).skip(skip).limit(limit)
        .populate('categoryId', 'name nameNepali slug')
        .populate('subcategoryId', 'name nameNepali slug parentId')
        .populate('topicId', 'name nameNepali slug parentId')
        .populate('subtopicId', 'name nameNepali slug parentId')
        .populate('knowledgeRecordIds', 'title titleNepali recordType knowledgeScope sources')
        .populate('options.knowledgeRecordId', 'title titleNepali recordType knowledgeScope sources')
        .populate('createdBy', 'displayName username').lean(),
      this.questionModel.countDocuments(filter),
    ]);
    return { data, pagination: { total, page, limit, totalPages: Math.ceil(total / limit), hasNextPage: skip + data.length < total, hasPreviousPage: page > 1 } };
  }

  async update(id: string, dto: UpdateGkQuestionDto) {
    if (dto.status === 'approved') {
      throw new BadRequestException('GK questions must be published through the dedicated review action');
    }
    const question = await this.getQuestion(id);
    const categoryId = dto.categoryId ?? String(question.categoryId);
    const subcategoryId = dto.subcategoryId !== undefined
      ? dto.subcategoryId
      : (question.subcategoryId ? String(question.subcategoryId) : undefined);
    const legacyTopicId = question.topicId ? String(question.topicId) : (question.subtopicId ? String(question.subtopicId) : undefined);
    const topicId = dto.topicId !== undefined ? dto.topicId : dto.subtopicId !== undefined ? dto.subtopicId : legacyTopicId;
    if (dto.topicId && dto.subtopicId && dto.topicId !== dto.subtopicId) throw new BadRequestException('Use one topic reference; topicId and legacy subtopicId cannot differ');
    await this.assertCategory(categoryId, subcategoryId, topicId);
    const optionKnowledgeIds = (dto.options ?? question.options ?? []).flatMap((option: any) => option.knowledgeRecordId ? [String(option.knowledgeRecordId)] : []);
    const questionKnowledgeIds = dto.knowledgeRecordIds ?? question.knowledgeRecordIds?.map((id) => String(id)) ?? [];
    this.assertUniqueKnowledgeRecordIds(questionKnowledgeIds);
    this.assertUniqueKnowledgeRecordIds(optionKnowledgeIds);
    await this.assertApprovedKnowledgeRecords([...new Set([...questionKnowledgeIds, ...optionKnowledgeIds])]);
    this.assertValidityWindow(dto.validFrom ?? question.validFrom, dto.validUntil ?? question.validUntil);
    const nextVerificationStatus = dto.verificationStatus ?? question.verificationStatus;
    this.assertVerificationSource(
      nextVerificationStatus,
      dto.sourceName ?? question.sourceName,
      dto.sourceUrl ?? question.sourceUrl,
    );
    const reviewSensitiveFields = [
      'text', 'textNepali', 'type', 'options', 'knowledgeRecordIds',
      'correctAnswer', 'correctAnswerNepali', 'explanation', 'explanationNepali',
      'categoryId', 'subcategoryId', 'topicId', 'subtopicId', 'difficulty', 'language',
      'questionFormat', 'presentationType', 'mediaUrl', 'mediaType', 'sourceName', 'sourceUrl',
      'sourcePublishedAt', 'validFrom', 'validUntil', 'compatibleRoundFormats', 'seedSource',
    ] as const;
    const questionContentChanged = reviewSensitiveFields.some((field) =>
      Object.prototype.hasOwnProperty.call(dto, field),
    );
    if (questionContentChanged && dto.verificationStatus === 'verified') {
      throw new BadRequestException('Save question content or source changes first, then verify the question in a separate action');
    }
    Object.assign(question, dto);
    if (questionContentChanged) {
      question.verificationStatus = 'needs_review';
      question.verifiedAt = undefined;
      question.reviewedBy = undefined;
      question.reviewedAt = undefined;
      if (question.status === 'approved') question.status = 'pending';
    } else if (dto.verificationStatus === 'verified') {
      question.verifiedAt = new Date();
    }
    question.categoryId = new Types.ObjectId(categoryId);
    question.subcategoryId = subcategoryId ? new Types.ObjectId(subcategoryId) : undefined;
    question.topicId = topicId ? new Types.ObjectId(topicId) : undefined;
    question.subtopicId = topicId ? new Types.ObjectId(topicId) : undefined;
    if (dto.knowledgeRecordIds) question.knowledgeRecordIds = dto.knowledgeRecordIds.map((id) => new Types.ObjectId(id));
    this.assertQuestionAnswerConfiguration(question.type, question.options ?? []);
    this.assertMediaConfiguration(question.questionFormat, question.presentationType, question.mediaUrl, question.mediaType);
    return question.save();
  }

  async review(id: string, dto: ReviewGkQuestionDto, reviewerId: string) {
    const question = await this.getQuestion(id);
    if (dto.status === 'approved' && (question.verificationStatus !== 'verified' || (!question.sourceName?.trim() && !question.sourceUrl?.trim()))) {
      throw new BadRequestException('Verify the question and attach a source reference before approving it');
    }
    question.status = dto.status;
    question.reviewedBy = new Types.ObjectId(reviewerId);
    question.reviewedAt = new Date();
    return question.save();
  }

  async remove(id: string) {
    const question = await this.getQuestion(id);
    return question.deleteOne();
  }

  async knowledgeRecords(query: QueryGkKnowledgeRecordsDto, role: UserRole) {
    const filter: Record<string, unknown> = { scope: 'global' };
    if (role !== UserRole.PLATFORM_ADMIN) {
      filter.status = 'approved';
      filter.verificationStatus = 'verified';
    } else {
      if (query.status) filter.status = query.status;
      if (query.verificationStatus) filter.verificationStatus = query.verificationStatus;
    }
    // An explicit asOf date supports historically accurate study and quiz
    // preparation. Without it, all consumers see facts valid today.
    const asOf = query.asOf ? new Date(query.asOf) : new Date();
    filter.$and = [
      { $or: [{ validFrom: { $exists: false } }, { validFrom: null }, { validFrom: { $lte: asOf } }] },
      { $or: [{ validUntil: { $exists: false } }, { validUntil: null }, { validUntil: { $gte: asOf } }] },
    ];
    if (query.knowledgeScope) filter.knowledgeScope = query.knowledgeScope;
    if (query.recordType) filter.recordType = query.recordType.toUpperCase();
    if (query.categoryId) filter.categoryId = new Types.ObjectId(query.categoryId);
    if (query.subcategoryId) filter.subcategoryId = new Types.ObjectId(query.subcategoryId);
    if (query.topicId) filter.topicId = new Types.ObjectId(query.topicId);
    if (query.search?.trim()) {
      const escaped = query.search.trim().replace(/[.*+?^\${}()|[\]\\]/g, '\\$&');
      filter.$or = [{ title: { $regex: escaped, $options: 'i' } }, { titleNepali: { $regex: escaped, $options: 'i' } }, { aliases: { $regex: escaped, $options: 'i' } }];
    }
    const page = Math.max(Number(query.page) || 1, 1);
    const limit = Math.min(Math.max(Number(query.limit) || 20, 1), 100);
    const skip = (page - 1) * limit;
    const [data, total] = await Promise.all([
      this.knowledgeModel.find(filter).sort({ updatedAt: -1 }).skip(skip).limit(limit)
        .populate('categoryId', 'name nameNepali slug')
        .populate('subcategoryId', 'name nameNepali slug')
        .populate('topicId', 'name nameNepali slug').lean(),
      this.knowledgeModel.countDocuments(filter),
    ]);
    return { data, pagination: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  }

  async createKnowledgeRecord(dto: CreateGkKnowledgeRecordDto, userId: string) {
    if (dto.verificationStatus === 'verified') {
      throw new BadRequestException('New knowledge records must pass a separate verification step before they can be marked verified');
    }
    await this.assertCategory(dto.categoryId, dto.subcategoryId, dto.topicId);
    await this.assertKnowledgeCategoryScope(dto.categoryId, dto.knowledgeScope);
    this.assertKnowledgeValidity(dto.validFrom, dto.validUntil);
    this.assertKnowledgeAttributes(dto.attributes ?? []);
    this.assertKnowledgeMeasurement(dto.measurement);
    if (dto.status === 'approved') {
      throw new BadRequestException('New knowledge records must be created as draft or pending and published through the separate review workflow');
    }
    await this.assertKnowledgeRelationships(dto.relationships ?? []);
    await this.assertGkEntityReferences([dto.subjectEntityId, dto.objectEntityId, ...Object.values(dto.geographicScope ?? {})]);
    return new this.knowledgeModel({
      ...dto,
      scope: 'global',
      categoryId: new Types.ObjectId(dto.categoryId),
      subcategoryId: dto.subcategoryId ? new Types.ObjectId(dto.subcategoryId) : undefined,
      topicId: dto.topicId ? new Types.ObjectId(dto.topicId) : undefined,
      subjectEntityId: dto.subjectEntityId ? new Types.ObjectId(dto.subjectEntityId) : undefined,
      predicate: dto.predicate?.trim().toUpperCase(),
      objectEntityId: dto.objectEntityId ? new Types.ObjectId(dto.objectEntityId) : undefined,
      geographicScope: dto.geographicScope ? Object.fromEntries(Object.entries(dto.geographicScope).map(([key, value]) => [key, value ? new Types.ObjectId(value) : undefined])) : undefined,
      relationships: (dto.relationships ?? []).map((item) => ({ ...item, targetRecordId: new Types.ObjectId(item.targetRecordId) })),
      attributes: (dto.attributes ?? []).map((item) => ({ ...item, recordValue: item.recordValue ? new Types.ObjectId(item.recordValue) : undefined })),
      createdBy: new Types.ObjectId(userId),
      recordType: dto.recordType.toUpperCase(),
      status: dto.status ?? 'draft',
    }).save();
  }

  async importKnowledgeRecords(items: CreateGkKnowledgeRecordDto[], mode: 'preview' | 'apply', userId: string) {
    if (!items.length) throw new BadRequestException('Provide at least one knowledge record to import');
    if (items.length > 100) throw new BadRequestException('Import batches are limited to 100 records');

    const seen = new Set<string>();
    const normalizedItems = items.map((item, index) => {
      if (item.verificationStatus === 'verified' || item.status === 'approved') {
        throw new BadRequestException(`Import row ${index + 1} cannot be pre-verified or pre-approved`);
      }
      if (!item.sources?.length) {
        throw new BadRequestException(`Import row ${index + 1} needs at least one source reference`);
      }
      if (!item.sources.some((source) => source.url?.trim() || source.locator?.trim())) {
        throw new BadRequestException(`Import row ${index + 1} needs a source URL or precise source locator`);
      }
      const identity = [item.knowledgeScope, item.categoryId, item.recordType.trim().toUpperCase(), this.normalizeKnowledgeAnswer(item.title)].join('|');
      if (seen.has(identity)) throw new BadRequestException(`Import contains duplicate title/type/scope at row ${index + 1}`);
      seen.add(identity);
      return { ...item, recordType: item.recordType.trim().toUpperCase(), title: item.title.trim() };
    });

    const categoryIds = [...new Set(normalizedItems.map((item) => item.categoryId))].map((id) => new Types.ObjectId(id));
    const existing = await this.knowledgeModel.find({
      scope: 'global',
      categoryId: { $in: categoryIds },
      knowledgeScope: { $in: [...new Set(normalizedItems.map((item) => item.knowledgeScope))] },
    }).select('_id categoryId knowledgeScope recordType title').lean();
    const existingKeys = new Set(existing.map((record: any) =>
      [record.knowledgeScope, String(record.categoryId), String(record.recordType).toUpperCase(), this.normalizeKnowledgeAnswer(record.title)].join('|')));

    const rows: Array<{ index: number; title: string; outcome: 'ready' | 'duplicate'; reason?: string }> = [];
    for (let index = 0; index < normalizedItems.length; index += 1) {
      const item = normalizedItems[index];
      const identity = [item.knowledgeScope, item.categoryId, item.recordType, this.normalizeKnowledgeAnswer(item.title)].join('|');
      if (existingKeys.has(identity)) {
        rows.push({ index: index + 1, title: item.title, outcome: 'duplicate', reason: 'Matching knowledge record already exists' });
        continue;
      }
      await this.assertCategory(item.categoryId, item.subcategoryId, item.topicId);
      await this.assertKnowledgeCategoryScope(item.categoryId, item.knowledgeScope);
      this.assertKnowledgeValidity(item.validFrom, item.validUntil);
      this.assertKnowledgeAttributes(item.attributes ?? []);
      this.assertKnowledgeMeasurement(item.measurement);
      await this.assertKnowledgeRelationships(item.relationships ?? []);
      await this.assertGkEntityReferences([item.subjectEntityId, item.objectEntityId, ...Object.values(item.geographicScope ?? {})]);
      rows.push({ index: index + 1, title: item.title, outcome: 'ready' });
    }

    const readyItems = normalizedItems.filter((item) => !existingKeys.has(
      [item.knowledgeScope, item.categoryId, item.recordType, this.normalizeKnowledgeAnswer(item.title)].join('|')));
    if (mode === 'preview') {
      return { mode, total: items.length, ready: readyItems.length, duplicates: items.length - readyItems.length, inserted: 0, rows };
    }

    const documents = readyItems.map((dto) => ({
      ...dto,
      scope: 'global',
      categoryId: new Types.ObjectId(dto.categoryId),
      subcategoryId: dto.subcategoryId ? new Types.ObjectId(dto.subcategoryId) : undefined,
      topicId: dto.topicId ? new Types.ObjectId(dto.topicId) : undefined,
      subjectEntityId: dto.subjectEntityId ? new Types.ObjectId(dto.subjectEntityId) : undefined,
      predicate: dto.predicate?.trim().toUpperCase(),
      objectEntityId: dto.objectEntityId ? new Types.ObjectId(dto.objectEntityId) : undefined,
      geographicScope: dto.geographicScope ? Object.fromEntries(Object.entries(dto.geographicScope).map(([key, value]) => [key, value ? new Types.ObjectId(value) : undefined])) : undefined,
      relationships: (dto.relationships ?? []).map((item) => ({ ...item, targetRecordId: new Types.ObjectId(item.targetRecordId) })),
      attributes: (dto.attributes ?? []).map((item) => ({ ...item, recordValue: item.recordValue ? new Types.ObjectId(item.recordValue) : undefined })),
      createdBy: new Types.ObjectId(userId),
      verificationStatus: 'unverified',
      status: 'pending',
      seedSource: dto.seedSource?.trim() || 'gk-content-batch',
    }));
    const inserted = documents.length ? await this.knowledgeModel.insertMany(documents, { ordered: true }) : [];
    return { mode, total: items.length, ready: readyItems.length, duplicates: items.length - readyItems.length, inserted: inserted.length, rows };
  }

  async updateKnowledgeRecord(id: string, dto: UpdateGkKnowledgeRecordDto) {
    const record = await this.getKnowledgeRecord(id);
    if (dto.status !== undefined && dto.status !== record.status) {
      throw new BadRequestException('Use the dedicated review action to approve or reject a knowledge record');
    }
    const categoryId = dto.categoryId ?? String(record.categoryId);
    const subcategoryId = dto.subcategoryId !== undefined ? dto.subcategoryId : (record.subcategoryId ? String(record.subcategoryId) : undefined);
    const topicId = dto.topicId !== undefined ? dto.topicId : (record.topicId ? String(record.topicId) : undefined);
    await this.assertCategory(categoryId, subcategoryId, topicId);
    await this.assertKnowledgeCategoryScope(categoryId, dto.knowledgeScope ?? record.knowledgeScope);
    this.assertKnowledgeValidity(dto.validFrom ?? record.validFrom, dto.validUntil ?? record.validUntil);
    this.assertKnowledgeAttributes(dto.attributes ?? record.attributes ?? []);
    this.assertKnowledgeMeasurement(dto.measurement ?? record.measurement);
    await this.assertKnowledgeRelationships(dto.relationships ?? []);
    await this.assertGkEntityReferences([dto.subjectEntityId ?? (record.subjectEntityId ? String(record.subjectEntityId) : undefined), dto.objectEntityId ?? (record.objectEntityId ? String(record.objectEntityId) : undefined), ...Object.values(dto.geographicScope ?? record.geographicScope ?? {})]);
    const nextVerificationStatus = dto.verificationStatus ?? record.verificationStatus;
    const nextSources = dto.sources ?? record.sources;
    if (nextVerificationStatus === 'verified' && !nextSources?.length) {
      throw new BadRequestException('Attach at least one source before a knowledge record can remain verified');
    }

    // Any edit to factual content or its evidence invalidates the previous
    // verification. The editor must save the change, then verify it separately.
    const verificationSensitiveFields = [
      'knowledgeScope', 'recordType', 'title', 'titleNepali', 'description',
      'descriptionNepali', 'aliases', 'attributes', 'relationships', 'sources', 'subjectEntityId', 'predicate', 'objectEntityId', 'measurement', 'geographicScope',
      'validFrom', 'validUntil', 'categoryId', 'subcategoryId', 'topicId',
    ] as const;
    const factualContentChanged = verificationSensitiveFields.some((field) =>
      Object.prototype.hasOwnProperty.call(dto, field),
    );
    if (factualContentChanged && dto.verificationStatus === 'verified') {
      throw new BadRequestException('Save factual or source changes first, then verify the knowledge record in a separate action');
    }
    if (dto.status === 'approved' && (nextVerificationStatus !== 'verified' || !nextSources?.length)) {
      throw new BadRequestException('A knowledge record needs verified status and at least one source before approval');
    }
    Object.assign(record, dto);
    if (factualContentChanged) {
      record.verificationStatus = 'needs_review';
      record.verifiedAt = undefined;
      record.reviewedBy = undefined;
      record.reviewedAt = undefined;
      if (record.status === 'approved') record.status = 'pending';
    }
    record.categoryId = new Types.ObjectId(categoryId);
    record.subcategoryId = subcategoryId ? new Types.ObjectId(subcategoryId) : undefined;
    record.topicId = topicId ? new Types.ObjectId(topicId) : undefined;
    if (dto.relationships) record.relationships = dto.relationships.map((item) => ({ ...item, targetRecordId: new Types.ObjectId(item.targetRecordId) })) as any;
    if (dto.attributes) record.attributes = dto.attributes.map((item) => ({ ...item, recordValue: item.recordValue ? new Types.ObjectId(item.recordValue) : undefined })) as any;
    if (dto.verificationStatus === 'verified') record.verifiedAt = new Date();
    if (dto.recordType) record.recordType = dto.recordType.toUpperCase();
    return record.save();
  }

  async reviewKnowledgeRecord(id: string, dto: ReviewGkKnowledgeRecordDto, reviewerId: string) {
    const record = await this.getKnowledgeRecord(id);
    if (dto.status === 'approved' && (record.verificationStatus !== 'verified' || !record.sources?.length)) {
      throw new BadRequestException('Verify the knowledge record and attach at least one source before approval');
    }
    record.status = dto.status;
    record.reviewedBy = new Types.ObjectId(reviewerId);
    record.reviewedAt = new Date();
    return record.save();
  }

  private assertUniqueKnowledgeRecordIds(ids: string[]) {
    if (new Set(ids).size !== ids.length) {
      throw new BadRequestException('A question cannot reference the same knowledge record more than once within its provenance list');
    }
  }

  private async assertApprovedKnowledgeRecords(ids: string[]) {
    const uniqueIds = [...new Set(ids)];
    if (uniqueIds.length !== ids.length) {
      throw new BadRequestException('A question cannot reference the same knowledge record more than once');
    }
    if (!ids.length) return;
    if (ids.some((id) => !isValidObjectId(id))) {
      throw new BadRequestException('One or more knowledge record references are invalid');
    }
    const records = await this.knowledgeModel.find({
      _id: { $in: ids.map((id) => new Types.ObjectId(id)) },
      scope: 'global',
      status: 'approved',
      verificationStatus: 'verified',
    }).select('_id').lean();
    if (records.length !== ids.length) {
      throw new BadRequestException('Questions may reference only approved and verified global knowledge records');
    }
  }

  private async getKnowledgeRecord(id: string) {
    if (!isValidObjectId(id)) throw new BadRequestException('Invalid GK knowledge record ID');
    const record = await this.knowledgeModel.findOne({ _id: new Types.ObjectId(id), scope: 'global' });
    if (!record) throw new NotFoundException('GK knowledge record not found');
    return record;
  }

  private async assertKnowledgeCategoryScope(categoryId: string, knowledgeScope: 'NEPAL' | 'WORLD' | 'IQ') {
    const category = await this.categoryModel.findOne({
      _id: new Types.ObjectId(categoryId),
      scope: 'global',
      parentId: null,
      isActive: true,
    }).select('knowledgeScope');
    if (!category || category.knowledgeScope !== knowledgeScope) {
      throw new BadRequestException('Knowledge scope must match the selected top-level GK category');
    }
  }

  private assertKnowledgeValidity(from?: Date, until?: Date) {
    if (from && until && new Date(until).getTime() < new Date(from).getTime()) {
      throw new BadRequestException('Knowledge record validity end date must be after its start date');
    }
  }

  private assertKnowledgeAttributes(attributes: any[]) {
    for (const item of attributes) {
      const key = String(item.key || 'Unknown');
      if (item.semanticType) {
        const entityTypes = ['PERSON', 'COUNTRY', 'PROVINCE', 'DISTRICT', 'CITY', 'PLACE', 'CONTINENT', 'OCEAN', 'SEA', 'RIVER', 'LAKE', 'MOUNTAIN', 'DESERT', 'ISLAND', 'PENINSULA', 'NATIONAL_PARK', 'SPECIES', 'ORGANISATION', 'INSTITUTION', 'EVENT', 'TREATY', 'AWARD', 'BOOK', 'LANGUAGE', 'INVENTION', 'DISCOVERY', 'SPORT', 'TOURNAMENT', 'TEXT'];
        const compatible = item.semanticType === 'DATE' ? item.valueType === 'DATE'
          : item.semanticType === 'YEAR' ? item.valueType === 'YEAR'
            : item.semanticType === 'BOOLEAN' ? item.valueType === 'BOOLEAN'
              : ['NUMBER', 'CURRENCY', 'DURATION'].includes(item.semanticType) ? ['NUMBER', 'YEAR'].includes(item.valueType)
                : entityTypes.includes(item.semanticType) ? ['TEXT', 'LOCATION'].includes(item.valueType)
                  : false;
        if (!compatible) {
          throw new BadRequestException(`Attribute ${key} semantic type ${item.semanticType} is incompatible with value type ${item.valueType}`);
        }
      }
      const scalarFields = ['textValue', 'numberValue', 'dateValue', 'booleanValue', 'recordValue'];
      const scalarCount = scalarFields.filter((field) => item[field] !== undefined && item[field] !== null).length;
      const hasScalar = scalarCount > 0;
      if (hasScalar && scalarCount !== 1) {
        throw new BadRequestException(`Attribute ${key} must contain exactly one scalar value`);
      }
      const hasDateRange = item.dateRangeStart !== undefined || item.dateRangeEnd !== undefined;
      const hasLocation = [item.locationName, item.locationAddress, item.locationCountry, item.latitude, item.longitude]
        .some((value) => value !== undefined && value !== null && value !== '');
      const groups = [hasScalar, hasDateRange, hasLocation].filter(Boolean).length;
      if (groups !== 1) {
        throw new BadRequestException(`Attribute ${key} must contain exactly one value matching its declared type`);
      }

      const expected: Record<string, string> = {
        TEXT: 'textValue', NUMBER: 'numberValue', DATE: 'dateValue',
        YEAR: 'numberValue', BOOLEAN: 'booleanValue', RECORD_REF: 'recordValue',
      };
      if (expected[item.valueType] && (item[expected[item.valueType]] === undefined || hasDateRange || hasLocation)) {
        throw new BadRequestException(`Attribute ${key} has a value that does not match ${item.valueType}`);
      }
      if (item.valueType === 'DATE_RANGE') {
        if (!item.dateRangeStart || !item.dateRangeEnd || hasScalar || hasLocation) {
          throw new BadRequestException(`Attribute ${key} needs both start and end dates`);
        }
        if (new Date(item.dateRangeEnd).getTime() < new Date(item.dateRangeStart).getTime()) {
          throw new BadRequestException(`Attribute ${key} end date must not precede its start date`);
        }
      } else if (item.valueType === 'LOCATION') {
        if (!item.locationName?.trim() || hasScalar || hasDateRange) {
          throw new BadRequestException(`Attribute ${key} needs a location name`);
        }
        if ((item.latitude === undefined) !== (item.longitude === undefined)) {
          throw new BadRequestException(`Attribute ${key} must provide both latitude and longitude`);
        }
        if (item.latitude !== undefined && (item.latitude < -90 || item.latitude > 90)) {
          throw new BadRequestException(`Attribute ${key} latitude must be between -90 and 90`);
        }
        if (item.longitude !== undefined && (item.longitude < -180 || item.longitude > 180)) {
          throw new BadRequestException(`Attribute ${key} longitude must be between -180 and 180`);
        }
      } else if (hasDateRange || hasLocation) {
        throw new BadRequestException(`Attribute ${key} has structured fields that do not match ${item.valueType}`);
      }
      if (item.valueType === 'YEAR' && (!Number.isInteger(item.numberValue) || item.numberValue < -5000 || item.numberValue > 5000)) {
        throw new BadRequestException(`Attribute ${key} must contain a valid year`);
      }
    }
  }

  private assertKnowledgeMeasurement(measurement?: { metric?: string; value?: number; unit?: string; normalizedValue?: number; normalizedUnit?: string }) {
    if (!measurement) return;
    if (!measurement.metric?.trim() || !measurement.unit?.trim() || !Number.isFinite(measurement.value)) {
      throw new BadRequestException('A measurement requires a metric, finite numeric value and unit');
    }
    if ((measurement.normalizedValue === undefined) !== (measurement.normalizedUnit === undefined)) {
      throw new BadRequestException('Normalized measurements must provide both normalizedValue and normalizedUnit');
    }
    if (measurement.normalizedValue !== undefined && !Number.isFinite(measurement.normalizedValue)) {
      throw new BadRequestException('Normalized measurement value must be finite');
    }
  }

  private async assertGkEntityReferences(values: Array<string | Types.ObjectId | undefined>) {
    const ids = [...new Set(values.filter(Boolean).map(String))];
    if (!ids.length) return;
    if (ids.some((id) => !isValidObjectId(id))) throw new BadRequestException('Knowledge entity references must be valid entity IDs');
    const entities = await this.entityModel.find({ _id: { $in: ids }, lifecycleStatus: 'active' }).select('_id').lean();
    if (entities.length !== ids.length) throw new BadRequestException('One or more linked GK entities do not exist or are inactive');
  }

  private async assertKnowledgeRelationships(relationships: any[]) {
    for (const item of relationships) {
      if (!isValidObjectId(String(item.targetRecordId))) throw new BadRequestException('Invalid related knowledge record ID');
      const exists = await this.knowledgeModel.exists({ _id: new Types.ObjectId(item.targetRecordId), scope: 'global' });
      if (!exists) throw new BadRequestException('A related knowledge record does not exist');
      if (item.validFrom && item.validUntil && new Date(item.validUntil).getTime() < new Date(item.validFrom).getTime()) {
        throw new BadRequestException('Relationship validity end date must be after its start date');
      }
    }
  }

  async createQuestionReport(dto: CreateGkQuestionReportDto, reporterId: string, schoolId: string, reporterRole: UserRole) {
    if (!isValidObjectId(dto.questionId) || !isValidObjectId(reporterId) || !isValidObjectId(schoolId)) {
      throw new BadRequestException('A valid question, user, and school are required to submit a GK report');
    }
    const now = new Date();
    const question = await this.questionModel.findOne({
      _id: new Types.ObjectId(dto.questionId),
      scope: 'global',
      status: 'approved',
      verificationStatus: 'verified',
      $and: [
        { $or: [{ validFrom: { $exists: false } }, { validFrom: null }, { validFrom: { $lte: now } }] },
        { $or: [{ validUntil: { $exists: false } }, { validUntil: null }, { validUntil: { $gte: now } }] },
      ],
    }).select('_id');
    if (!question) throw new NotFoundException('Published GK question not found');
    const existing = await this.questionReportModel.findOne({
      questionId: question._id,
      schoolId: new Types.ObjectId(schoolId),
      reporterId: new Types.ObjectId(reporterId),
      status: { $in: ['open', 'under_review'] },
    });
    if (existing) throw new BadRequestException('You already have an open report for this question');
    return new this.questionReportModel({
      questionId: question._id,
      schoolId: new Types.ObjectId(schoolId),
      reporterId: new Types.ObjectId(reporterId),
      reporterRole,
      reason: dto.reason,
      details: dto.details.trim(),
      status: 'open',
    }).save();
  }

  async questionReports(query: QueryGkQuestionReportsDto) {
    const filter: Record<string, unknown> = {};
    if (query.status) filter.status = query.status;
    if (query.reason) filter.reason = query.reason;
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;
    const [items, total] = await Promise.all([
      this.questionReportModel.find(filter)
        .populate('questionId', 'text textNepali categoryId sourceName sourceUrl')
        .populate('schoolId', 'name code')
        .populate('reporterId', 'displayName email role')
        .sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      this.questionReportModel.countDocuments(filter),
    ]);
    return { items, total, page, limit, pages: Math.ceil(total / limit) };
  }

  async reviewQuestionReport(id: string, dto: ReviewGkQuestionReportDto, reviewerId: string) {
    if (!isValidObjectId(id) || !isValidObjectId(reviewerId)) throw new BadRequestException('Invalid report or reviewer ID');
    const report = await this.questionReportModel.findById(id);
    if (!report) throw new NotFoundException('GK question report not found');
    if (report.status === 'resolved' || report.status === 'rejected' || report.status === 'duplicate') {
      throw new BadRequestException('This GK report has already been closed');
    }
    report.status = dto.status;
    report.reviewNotes = dto.reviewNotes?.trim();
    report.reviewedBy = new Types.ObjectId(reviewerId);
    report.reviewedAt = new Date();
    return report.save();
  }

  private async getQuestion(id: string) {
    if (!isValidObjectId(id)) throw new BadRequestException('Invalid GK question ID');
    const question = await this.questionModel.findOne({ _id: new Types.ObjectId(id), scope: 'global' });
    if (!question) throw new NotFoundException('Global GK question not found');
    return question;
  }

  private assertQuestionAnswerConfiguration(type: string, options: Array<{ text?: string; textNepali?: string; isCorrect?: boolean }>) {
    const choiceTypes = ['mcq', 'multiple_choice', 'true_false'];
    if (!choiceTypes.includes(type)) return;
    if (options.length < 2 || options.some((option) => !option.text?.trim())) {
      throw new BadRequestException('Choice questions need at least two non-empty options');
    }
    const normalizeOption = (value: string) => value.normalize('NFKC').trim().replace(/\\s+/g, ' ').toLocaleLowerCase();
    const normalized = options.map((option) => normalizeOption(option.text!));
    if (new Set(normalized).size !== normalized.length) {
      throw new BadRequestException('Choice options must not contain duplicates');
    }
    const nepaliOptions = options.map((option) => option.textNepali?.trim()).filter((value): value is string => Boolean(value));
    const normalizedNepali = nepaliOptions.map(normalizeOption);
    if (new Set(normalizedNepali).size !== normalizedNepali.length) {
      throw new BadRequestException('Nepali choice options must not contain duplicates');
    }
    const correctCount = options.filter((option) => option.isCorrect).length;
    if (type === 'multiple_choice' ? correctCount < 1 : correctCount !== 1) {
      throw new BadRequestException(type === 'multiple_choice'
        ? 'Multiple-choice questions need at least one correct option'
        : 'Single-answer and true/false questions must have exactly one correct option');
    }
    if (type === 'true_false' && options.length !== 2) {
      throw new BadRequestException('True/false questions must have exactly two options');
    }
  }

  private async assertCategory(categoryId: string, topicId?: string, subtopicId?: string) {
    if (!isValidObjectId(categoryId)) throw new BadRequestException('Invalid GK category');
    const category = await this.categoryModel.findOne({
      _id: new Types.ObjectId(categoryId), scope: 'global', isActive: true,
    });
    if (!category || category.parentId) throw new BadRequestException('Select an active top-level global GK category');

    let topic: GkCategory | null = null;
    if (topicId) {
      if (!isValidObjectId(topicId)) throw new BadRequestException('Invalid GK topic');
      topic = await this.categoryModel.findOne({
        _id: new Types.ObjectId(topicId), scope: 'global', parentId: category._id, isActive: true,
      });
      if (!topic) throw new BadRequestException('Topic does not belong to the selected global GK category');
    }
    if (subtopicId) {
      if (!topic) throw new BadRequestException('Choose a topic before choosing a subtopic');
      if (!isValidObjectId(subtopicId)) throw new BadRequestException('Invalid GK subtopic');
      const subtopic = await this.categoryModel.findOne({
        _id: new Types.ObjectId(subtopicId), scope: 'global', parentId: new Types.ObjectId(topicId), isActive: true,
      });
      if (!subtopic) throw new BadRequestException('Subtopic does not belong to the selected global GK topic');
    }
  }

  private assertVerificationSource(status?: string, sourceName?: string, sourceUrl?: string) {
    if (status === 'verified' && !sourceName?.trim() && !sourceUrl?.trim()) {
      throw new BadRequestException('Add a source name or reference URL before marking a GK question verified');
    }
  }

  private assertValidityWindow(validFrom?: Date, validUntil?: Date) {
    if (validFrom && validUntil && new Date(validUntil).getTime() < new Date(validFrom).getTime()) {
      throw new BadRequestException('Question validity end date must be after its start date');
    }
  }
}
