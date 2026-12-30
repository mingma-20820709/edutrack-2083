import mongoose from 'mongoose';

function parseMode(): '--dry-run' | '--apply' {
  const args = process.argv.slice(2);
  if (args.length !== 1 || !['--dry-run', '--apply'].includes(args[0])) {
    throw new Error('Usage: npm run migrate:gk-question-topic -- --dry-run | --apply');
  }
  return args[0] as '--dry-run' | '--apply';
}

async function main() {
  const mode = parseMode();
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is not configured.');
  await mongoose.connect(process.env.MONGODB_URI);
  const db = mongoose.connection.db;
  if (!db) throw new Error('Database connection was not established.');

  const questionCollection = db.collection('gk_questions');
  const categoryCollection = db.collection('gk_categories');
  const filter = {
    scope: 'global',
    subtopicId: { $exists: true, $ne: null },
    $or: [{ topicId: { $exists: false } }, { topicId: null }],
  };
  const candidates = await questionCollection.find(filter, {
    projection: { _id: 1, categoryId: 1, subcategoryId: 1, subtopicId: 1, text: 1 },
  }).toArray();

  const referencedIds = [...new Set(candidates.flatMap((item) => [
    item.categoryId ? String(item.categoryId) : '',
    item.subcategoryId ? String(item.subcategoryId) : '',
    item.subtopicId ? String(item.subtopicId) : '',
  ]).filter(Boolean))].map((id) => new mongoose.Types.ObjectId(id));
  const taxonomyNodes = await categoryCollection.find({
    scope: 'global',
    _id: { $in: referencedIds },
  }, { projection: { _id: 1, parentId: 1, knowledgeScope: 1, isActive: 1, slug: 1 } }).toArray();
  const nodesById = new Map(taxonomyNodes.map((node) => [String(node._id), node]));

  const valid: any[] = [];
  const rejected: Array<{ id: string; reason: string; question: string }> = [];
  for (const item of candidates) {
    const category = nodesById.get(String(item.categoryId));
    const subcategory = item.subcategoryId ? nodesById.get(String(item.subcategoryId)) : undefined;
    const topic = nodesById.get(String(item.subtopicId));
    let reason = '';
    if (!category || category.parentId) reason = 'categoryId does not reference an active top-level taxonomy node';
    else if (category.isActive === false) reason = 'category is inactive';
    else if (!subcategory || String(subcategory.parentId) !== String(category._id)) reason = 'subcategoryId is not a child of categoryId';
    else if (subcategory.isActive === false) reason = 'subcategory is inactive';
    else if (!topic || String(topic.parentId) !== String(subcategory._id)) reason = 'legacy subtopicId is not a child topic of subcategoryId';
    else if (topic.isActive === false) reason = 'legacy topic is inactive';
    else if (category.knowledgeScope !== subcategory.knowledgeScope || category.knowledgeScope !== topic.knowledgeScope) reason = 'taxonomy nodes have mismatched knowledge scopes';
    if (reason) rejected.push({ id: String(item._id), reason, question: item.text });
    else valid.push(item);
  }

  console.log(JSON.stringify({
    mode,
    collection: 'gk_questions',
    migration: 'Copy legacy subtopicId into canonical topicId only when the full category/subcategory/topic chain is valid',
    candidates: candidates.length,
    valid: valid.length,
    rejected: rejected.length,
    sampleValid: valid.slice(0, 20).map((item) => ({
      id: String(item._id),
      categoryId: String(item.categoryId),
      subcategoryId: String(item.subcategoryId),
      topicIdFromLegacySubtopicId: String(item.subtopicId),
      question: item.text,
    })),
    rejectedRows: rejected.slice(0, 50),
    writes: mode === '--apply' ? valid.length : 0,
  }, null, 2));

  if (mode === '--apply' && valid.length > 0) {
    let matched = 0;
    let modified = 0;
    for (let offset = 0; offset < valid.length; offset += 500) {
      const batch = valid.slice(offset, offset + 500);
      const result = await questionCollection.updateMany({
        _id: { $in: batch.map((item) => item._id) },
        scope: 'global',
        $or: [{ topicId: { $exists: false } }, { topicId: null }],
      }, [{ $set: { topicId: '$subtopicId' } }]);
      matched += result.matchedCount;
      modified += result.modifiedCount;
    }
    console.log(JSON.stringify({ matched, modified }, null, 2));
  }
}

main().catch((error: unknown) => {
  console.error('GK question topic migration failed:', error instanceof Error ? error.message : error);
  process.exitCode = 1;
}).finally(async () => {
  await mongoose.disconnect();
});
