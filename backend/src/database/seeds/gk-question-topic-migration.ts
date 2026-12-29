import mongoose from 'mongoose';

function isApplyMode() {
  return process.argv.includes('--apply');
}

async function main() {
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is not configured.');
  await mongoose.connect(process.env.MONGODB_URI);
  const db = mongoose.connection.db;
  if (!db) throw new Error('Database connection was not established.');

  const collection = db.collection('gk_questions');
  const filter = {
    scope: 'global',
    subtopicId: { $exists: true, $ne: null },
    $or: [{ topicId: { $exists: false } }, { topicId: null }],
  };
  const candidates = await collection.find(filter, {
    projection: { _id: 1, categoryId: 1, subcategoryId: 1, subtopicId: 1, text: 1 },
  }).limit(20).toArray();
  const total = await collection.countDocuments(filter);
  const mode = isApplyMode() ? 'apply' : 'dry-run';

  console.log(JSON.stringify({
    mode,
    collection: 'gk_questions',
    migration: 'Copy legacy subtopicId into canonical topicId where topicId is absent',
    candidates: total,
    sample: candidates.map((item) => ({
      id: String(item._id),
      categoryId: String(item.categoryId),
      subcategoryId: item.subcategoryId ? String(item.subcategoryId) : null,
      topicIdFromLegacySubtopicId: String(item.subtopicId),
      question: item.text,
    })),
    writes: mode === 'apply' ? 'Only the candidate documents above the sample limit are eligible; no other fields are changed.' : 0,
  }, null, 2));

  if (mode === 'apply' && total > 0) {
    const result = await collection.updateMany(filter, [{ $set: { topicId: '$subtopicId' } }]);
    console.log(JSON.stringify({ matched: result.matchedCount, modified: result.modifiedCount }, null, 2));
  }
}

main().catch((error: unknown) => {
  console.error('GK question topic migration failed:', error instanceof Error ? error.message : error);
  process.exitCode = 1;
}).finally(async () => {
  await mongoose.disconnect();
});
