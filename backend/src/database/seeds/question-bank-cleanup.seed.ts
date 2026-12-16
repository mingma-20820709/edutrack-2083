import mongoose, { Types } from 'mongoose';

const SEED_SOURCE = 'edutrack-question-bank-v1';

// Exact legacy demo prompts from subject-questions.seed.ts. This deliberately
// avoids deleting every Class 4 Mathematics question in the school.
const LEGACY_CLASS_4_MATH_TEXTS = [
  'What is 3,456 + 2,123? / ३,४५६ + २,१२३ कति हुन्छ?',
  'What is 8,000 − 3,675? / ८,००० − ३,६७५ कति हुन्छ?',
  'What is 24 × 6? / २४ × ६ कति हुन्छ?',
  'What is 168 ÷ 7? / १६८ ÷ ७ कति हुन्छ?',
  'Which fraction is equal to one half? / कुन भिन्न आधा बराबर हुन्छ?',
  'What is 1/4 of 20? / २० को १/४ कति हो?',
  'How many centimetres are in 3 metres? / ३ मिटरमा कति सेन्टिमिटर हुन्छन्?',
  'How many minutes are in 2 hours? / २ घण्टामा कति मिनेट हुन्छन्?',
  'What is the perimeter of a square with side 5 cm? / ५ सेमी भुजा भएको वर्गको परिमिति कति हुन्छ?',
  'How many sides does a hexagon have? / षट्भुजका कति वटा भुजा हुन्छन्?',
  'What is the place value of 7 in 4,735? / ४,७३५ मा ७ को स्थानीय मान कति हो?',
  'Which number is the greatest? / तलका मध्ये सबैभन्दा ठूलो संख्या कुन हो?',
  'What is the next multiple of 8 after 40? / ४० पछि आउने ८ को अर्को गुणज कुन हो?',
  'Which is an even number? / तलका मध्ये कुन सम संख्या हो?',
  'A book costs Rs. 85. What is the cost of 4 books? / एउटा किताबको मूल्य रु. ८५ छ। ४ वटा किताबको मूल्य कति?',
  'What is 3/8 + 2/8? / ३/८ + २/८ कति हुन्छ?',
  'How many grams make 1 kilogram? / १ किलोग्राममा कति ग्राम हुन्छ?',
  'What is the area of a rectangle 6 cm long and 4 cm wide? / ६ सेमी लम्बाइ र ४ सेमी चौडाइ भएको आयतको क्षेत्रफल कति?',
  'What is the Roman numeral for 10? / १० को रोमन अंक कुन हो?',
  'A class has 18 boys and 17 girls. How many students are there? / कक्षामा १८ जना छात्र र १७ जना छात्रा छन्। जम्मा कति विद्यार्थी छन्?',
] as const;

function parseArgs() {
  const args = process.argv.slice(2);
  const mode = args[0];
  const schoolId = args[1];
  const confirmation = args[2];
  if (!['--dry-run', '--apply'].includes(mode) ||
      !schoolId || !Types.ObjectId.isValid(schoolId) ||
      (mode === '--dry-run' && args.length !== 2) ||
      (mode === '--apply' && (args.length !== 3 || confirmation !== '--confirm-delete-seeded'))) {
    throw new Error(
      'Usage: npm run cleanup:question-bank -- --dry-run <school-id> OR --apply <school-id> --confirm-delete-seeded',
    );
  }
  return { mode, schoolId: new Types.ObjectId(schoolId) };
}

async function main() {
  const { mode, schoolId } = parseArgs();
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is not configured.');
  await mongoose.connect(process.env.MONGODB_URI);
  const db = mongoose.connection.db;
  if (!db) throw new Error('Database connection was not established.');

  const school = await db.collection('schools').findOne(
    { _id: schoolId, isActive: true }, { projection: { name: 1 } },
  );
  if (!school) throw new Error('Active school not found; refusing cleanup.');

  const academicFilter = {
    schoolId,
    $or: [
      { seedSource: SEED_SOURCE },
      { text: { $in: LEGACY_CLASS_4_MATH_TEXTS }, category: 'subject_wise', subject: 'Mathematics', classLevel: 'Class 4' },
    ],
  };
  // Global GK questions are platform-owned, not school-owned. This cleanup
  // command must never count or delete records from the global GK collection.
  const academicCount = await db.collection('quiz_questions').countDocuments(academicFilter);
  console.log(JSON.stringify({
    mode: mode === '--apply' ? 'apply' : 'dry-run',
    school: school.name,
    willDelete: { schoolAcademicQuestions: academicCount },
    globalGkQuestions: 'UNTOUCHED — global GK is owned and managed by the platform administrator.',
    safety: 'Only school academic questions marked with the dedicated seedSource or exact legacy demo prompts are eligible. Unmarked user-created questions and all global GK questions are preserved.',
  }, null, 2));

  if (mode === '--apply') {
    const academicResult = await db.collection('quiz_questions').deleteMany(academicFilter);
    console.log(JSON.stringify({
      deleted: {
        schoolAcademicQuestions: academicResult.deletedCount,
        globalGkQuestions: 0,
      },
    }, null, 2));
  }
}

main()
  .catch((error: unknown) => {
    console.error('Question bank cleanup failed:', error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
