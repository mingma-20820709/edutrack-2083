import mongoose, { Types } from 'mongoose';

type SeedQuestion = {
  text: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
  topic: string;
  difficulty: 'easy' | 'medium' | 'hard';
};

const questions: SeedQuestion[] = [
  { text: 'What is 3,456 + 2,123? / ३,४५६ + २,१२३ कति हुन्छ?', options: ['5,579 / ५,५७९', '5,569 / ५,५६९', '5,679 / ५,६७९', '5,479 / ५,४७९'], correctAnswer: '5,579 / ५,५७९', explanation: 'Add ones, tens, hundreds and thousands: 3,456 + 2,123 = 5,579. / एकाइ, दश, सय र हजार जोड्दा ५,५७९ हुन्छ।', topic: 'Addition', difficulty: 'easy' },
  { text: 'What is 8,000 − 3,675? / ८,००० − ३,६७५ कति हुन्छ?', options: ['4,325 / ४,३२५', '4,425 / ४,४२५', '4,225 / ४,२२५', '5,325 / ५,३२५'], correctAnswer: '4,325 / ४,३२५', explanation: '8,000 − 3,675 = 4,325. / ८,००० बाट ३,६७५ घटाउँदा ४,३२५ हुन्छ।', topic: 'Subtraction', difficulty: 'easy' },
  { text: 'What is 24 × 6? / २४ × ६ कति हुन्छ?', options: ['124 / १२४', '134 / १३४', '144 / १४४', '154 / १५४'], correctAnswer: '144 / १४४', explanation: '24 groups of 6 make 144. / २४ लाई ६ ले गुणा गर्दा १४४ हुन्छ।', topic: 'Multiplication', difficulty: 'easy' },
  { text: 'What is 168 ÷ 7? / १६८ ÷ ७ कति हुन्छ?', options: ['22 / २२', '23 / २३', '24 / २४', '26 / २६'], correctAnswer: '24 / २४', explanation: '7 × 24 = 168. / ७ × २४ = १६८ भएकाले भागफल २४ हुन्छ।', topic: 'Division', difficulty: 'easy' },
  { text: 'Which fraction is equal to one half? / कुन भिन्न आधा बराबर हुन्छ?', options: ['2/3 / २/३', '3/6 / ३/६', '2/5 / २/५', '4/6 / ४/६'], correctAnswer: '3/6 / ३/६', explanation: '3/6 simplifies to 1/2 by dividing numerator and denominator by 3. / ३/६ लाई ३ ले भाग गर्दा १/२ हुन्छ।', topic: 'Fractions', difficulty: 'medium' },
  { text: 'What is 1/4 of 20? / २० को १/४ कति हो?', options: ['4 / ४', '5 / ५', '6 / ६', '8 / ८'], correctAnswer: '5 / ५', explanation: '20 ÷ 4 = 5. / २० लाई ४ ले भाग गर्दा ५ हुन्छ।', topic: 'Fractions', difficulty: 'easy' },
  { text: 'How many centimetres are in 3 metres? / ३ मिटरमा कति सेन्टिमिटर हुन्छन्?', options: ['30 / ३०', '100 / १००', '300 / ३००', '3,000 / ३,०००'], correctAnswer: '300 / ३००', explanation: '1 metre = 100 centimetres, so 3 metres = 300 centimetres. / १ मिटरमा १०० सेन्टिमिटर हुन्छन्, त्यसैले ३ मिटरमा ३०० हुन्छन्।', topic: 'Measurement', difficulty: 'easy' },
  { text: 'How many minutes are in 2 hours? / २ घण्टामा कति मिनेट हुन्छन्?', options: ['60 / ६०', '90 / ९०', '120 / १२०', '180 / १८०'], correctAnswer: '120 / १२०', explanation: '2 × 60 = 120 minutes. / २ × ६० = १२० मिनेट।', topic: 'Time', difficulty: 'easy' },
  { text: 'What is the perimeter of a square with side 5 cm? / ५ सेमी भुजा भएको वर्गको परिमिति कति हुन्छ?', options: ['10 cm / १० सेमी', '15 cm / १५ सेमी', '20 cm / २० सेमी', '25 cm / २५ सेमी'], correctAnswer: '20 cm / २० सेमी', explanation: 'Perimeter = 4 × side = 4 × 5 = 20 cm. / परिमिति = ४ × भुजा = २० सेमी।', topic: 'Perimeter', difficulty: 'easy' },
  { text: 'How many sides does a hexagon have? / षट्भुजका कति वटा भुजा हुन्छन्?', options: ['5 / ५', '6 / ६', '7 / ७', '8 / ८'], correctAnswer: '6 / ६', explanation: 'A hexagon has six sides. / षट्भुजका छ वटा भुजा हुन्छन्।', topic: 'Geometry', difficulty: 'easy' },
  { text: 'What is the place value of 7 in 4,735? / ४,७३५ मा ७ को स्थानीय मान कति हो?', options: ['7 / ७', '70 / ७०', '700 / ७००', '7,000 / ७,०००'], correctAnswer: '700 / ७००', explanation: '7 is in the hundreds place. / ७ सयको स्थानमा छ।', topic: 'Place Value', difficulty: 'easy' },
  { text: 'Which number is the greatest? / तलका मध्ये सबैभन्दा ठूलो संख्या कुन हो?', options: ['5,089 / ५,०८९', '5,908 / ५,९०८', '5,809 / ५,८०९', '5,890 / ५,८९०'], correctAnswer: '5,908 / ५,९०८', explanation: 'Compare digits from left to right; 9 in the hundreds place makes 5,908 greatest. / बायाँबाट तुलना गर्दा ५,९०८ ठूलो हुन्छ।', topic: 'Number Comparison', difficulty: 'easy' },
  { text: 'What is the next multiple of 8 after 40? / ४० पछि आउने ८ को अर्को गुणज कुन हो?', options: ['42 / ४२', '46 / ४६', '48 / ४८', '56 / ५६'], correctAnswer: '48 / ४८', explanation: '8 × 6 = 48. / ८ × ६ = ४८।', topic: 'Multiples', difficulty: 'easy' },
  { text: 'Which is an even number? / तलका मध्ये कुन सम संख्या हो?', options: ['35 / ३५', '47 / ४७', '52 / ५२', '69 / ६९'], correctAnswer: '52 / ५२', explanation: 'An even number is divisible by 2; 52 ÷ 2 = 26. / २ ले निःशेष भाग जाने संख्या सम हो।', topic: 'Even and Odd Numbers', difficulty: 'easy' },
  { text: 'A book costs Rs. 85. What is the cost of 4 books? / एउटा किताबको मूल्य रु. ८५ छ। ४ वटा किताबको मूल्य कति?', options: ['Rs. 320 / रु. ३२०', 'Rs. 330 / रु. ३३०', 'Rs. 340 / रु. ३४०', 'Rs. 350 / रु. ३५०'], correctAnswer: 'Rs. 340 / रु. ३४०', explanation: '85 × 4 = 340 rupees. / ८५ × ४ = ३४० रुपैयाँ।', topic: 'Word Problems', difficulty: 'medium' },
  { text: 'What is 3/8 + 2/8? / ३/८ + २/८ कति हुन्छ?', options: ['5/8 / ५/८', '5/16 / ५/१६', '1/8 / १/८', '6/8 / ६/८'], correctAnswer: '5/8 / ५/८', explanation: 'For like denominators, add numerators: 3 + 2 = 5. / समान हर भएका भिन्नमा अंश जोडिन्छ।', topic: 'Fractions', difficulty: 'medium' },
  { text: 'How many grams make 1 kilogram? / १ किलोग्राममा कति ग्राम हुन्छ?', options: ['100 / १००', '500 / ५००', '1,000 / १,०००', '10,000 / १०,०००'], correctAnswer: '1,000 / १,०००', explanation: '1 kilogram = 1,000 grams. / १ किलोग्राम = १,००० ग्राम।', topic: 'Measurement', difficulty: 'easy' },
  { text: 'What is the area of a rectangle 6 cm long and 4 cm wide? / ६ सेमी लम्बाइ र ४ सेमी चौडाइ भएको आयतको क्षेत्रफल कति?', options: ['10 sq cm / १० वर्ग सेमी', '20 sq cm / २० वर्ग सेमी', '24 sq cm / २४ वर्ग सेमी', '28 sq cm / २८ वर्ग सेमी'], correctAnswer: '24 sq cm / २४ वर्ग सेमी', explanation: 'Area = length × width = 6 × 4 = 24 square centimetres. / क्षेत्रफल = लम्बाइ × चौडाइ = २४ वर्ग सेमी।', topic: 'Area', difficulty: 'medium' },
  { text: 'What is the Roman numeral for 10? / १० को रोमन अंक कुन हो?', options: ['V', 'X', 'L', 'C'], correctAnswer: 'X', explanation: 'The Roman numeral X represents ten. / X ले दस जनाउँछ।', topic: 'Roman Numerals', difficulty: 'easy' },
  { text: 'A class has 18 boys and 17 girls. How many students are there? / कक्षामा १८ जना छात्र र १७ जना छात्रा छन्। जम्मा कति विद्यार्थी छन्?', options: ['33 / ३३', '34 / ३४', '35 / ३५', '36 / ३६'], correctAnswer: '35 / ३५', explanation: '18 + 17 = 35 students. / १८ + १७ = ३५ विद्यार्थी।', topic: 'Word Problems', difficulty: 'easy' },
];

function parseArgs() {
  const args = process.argv.slice(2);
  const mode = args[0];
  const schoolId = args[1];
  if (!['--dry-run', '--apply'].includes(mode) || !schoolId || args.length !== 2 || !Types.ObjectId.isValid(schoolId)) {
    throw new Error('Usage: npm run seed:subject-questions -- --dry-run <school-id> | --apply <school-id>');
  }
  return { mode, schoolId: new Types.ObjectId(schoolId) };
}

async function main() {
  const { mode, schoolId } = parseArgs();
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is not configured.');
  await mongoose.connect(process.env.MONGODB_URI);
  const db = mongoose.connection.db;
  if (!db) throw new Error('Database connection was not established.');

  const [school, academicYears] = await Promise.all([
    db.collection('schools').findOne({ _id: schoolId, isActive: true }, { projection: { name: 1 } }),
    db.collection('academic_years').find({ schoolId, isCurrent: true }).toArray(),
  ]);
  if (!school) throw new Error('Active school not found.');
  if (academicYears.length !== 1) throw new Error('School must have exactly one current academic year.');
  const academicYear = academicYears[0];
  const classes = await db.collection('schoolclasses').find({
    schoolId, academicYear: academicYear.name, className: 'Class 4', isActive: true,
  }).sort({ section: 1 }).toArray();
  if (!classes.length) throw new Error('No active Class 4 sections found for the current academic year.');
  const classIds = classes.map((item) => item._id);
  const subject = await db.collection('subjects').findOne({
    schoolId, isActive: true, name: 'Mathematics', classIds: { $in: classIds },
  });
  if (!subject) throw new Error('Active Class 4 Mathematics subject not found.');

  const assignment = await db.collection('teacherassignments').findOne({
    schoolId, academicYearId: academicYear._id, classId: { $in: classIds },
    subjectId: subject._id, isActive: true,
  });
  if (!assignment) throw new Error('No active Class 4 Mathematics teacher assignment found.');
  const teacher = await db.collection('teachers').findOne({
    _id: assignment.teacherId, schoolId, isActive: true,
  });
  if (!teacher?.userId) throw new Error('Assigned teacher profile or user account is missing.');
  const user = await db.collection('users').findOne({
    _id: teacher.userId, schoolId, role: 'teacher', isActive: true,
  });
  if (!user) throw new Error('Assigned teacher account is not active.');

  const questionsCollection = db.collection('quiz_questions');
  const existing = await questionsCollection.find({
    schoolId, category: 'subject_wise', subject: 'Mathematics', classLevel: 'Class 4',
  }, { projection: { text: 1 } }).toArray();
  const existingTexts = new Set(existing.map((item) => item.text));
  const pending = questions.filter((item) => !existingTexts.has(item.text));
  console.log(JSON.stringify({
    mode: mode === '--apply' ? 'apply' : 'dry-run',
    school: school.name, class: 'Class 4', subject: 'Mathematics',
    assignedTeacherUserId: teacher.userId.toString(),
    questionCountInBatch: questions.length, alreadyPresent: questions.length - pending.length,
    toInsert: pending.length,
  }, null, 2));

  if (mode === '--apply' && pending.length) {
    const now = new Date();
    await questionsCollection.insertMany(pending.map((item) => ({
      schoolId, text: item.text, type: 'mcq',
      options: item.options.map((text) => ({ text, isCorrect: text === item.correctAnswer })),
      correctAnswer: item.correctAnswer, explanation: item.explanation,
      category: 'subject_wise', subject: 'Mathematics', classLevel: 'Class 4',
      topic: item.topic, difficulty: item.difficulty, language: 'bilingual',
      marks: 1, negativeMarks: 0, timeLimitSeconds: 30,
      visibility: 'school_wide', isApproved: true, approvalStatus: 'approved',
      createdBy: teacher.userId, seedSource: 'edutrack-question-bank-v1', createdAt: now, updatedAt: now,
    })));
    console.log(`Inserted ${pending.length} bilingual Class 4 Mathematics questions.`);
  }
}

main().catch((error: unknown) => {
  console.error('Subject question seed failed:', error instanceof Error ? error.message : error);
  process.exitCode = 1;
}).finally(async () => {
  await mongoose.disconnect();
});
