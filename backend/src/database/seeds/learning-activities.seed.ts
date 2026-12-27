import mongoose, { Types } from 'mongoose';

type SourceSeed = {
  sourceCode: string; title: string; titleNe?: string; documentType: string;
  curriculumVersion?: string; publishedYearBs?: number; officialUrl: string;
  verificationStatus: 'document_verified' | 'official_listing_only' | 'pending_full_text';
  verificationNote?: string;
};

const sources: SourceSeed[] = [
  {
    sourceCode: 'CDC-ECED-CURRICULUM-2077-R2082',
    title: 'Curriculum of Early Childhood Development and Education 2077 (Revised 2082)',
    titleNe: 'प्रारम्भिक बालविकास र शिक्षाको पाठ्यक्रम, २०७७ (परिमार्जन, २०८२)',
    documentType: 'curriculum', curriculumVersion: '2077-revised-2082', publishedYearBs: 2082,
    officialUrl: 'https://moecdc.gov.np/content/671/curriculum-of-early-childhood-development-and-education-/',
    verificationStatus: 'official_listing_only',
    verificationNote: 'Official CDC publication listing located; full document text and activity pages must be extracted before activity records are imported.',
  },
  {
    sourceCode: 'CDC-GRADE-1-3-CURRICULUM-2076-R2082',
    title: 'Basic Level Curriculum Grades 1-3, 2076 (Revised 2082)',
    titleNe: 'आधारभूत तह (कक्षा १-३) को पाठ्यक्रम, २०७६ (परिमार्जन, २०८२)',
    documentType: 'curriculum', curriculumVersion: '2076-revised-2082', publishedYearBs: 2082,
    officialUrl: 'https://moecdc.gov.np/category/course--g-/?page=3',
    verificationStatus: 'official_listing_only',
    verificationNote: 'Official CDC curriculum listing located; individual activity and assessment pages have not yet been extracted.',
  },
  {
    sourceCode: 'CDC-BASIC-CURRICULUM-G4-5-2078',
    title: 'Basic Education Curriculum 2078: Grades 4-5 Compulsory Subjects',
    titleNe: 'आधारभूत शिक्षा पाठ्यक्रम, २०७८ (कक्षा ४-५) अनिवार्य विषयहरु',
    documentType: 'curriculum', curriculumVersion: '2078', publishedYearBs: 2078,
    officialUrl: 'https://moecdc.gov.np/content/203/basic-education-curriculum-2078-grade-4-5-compulsory/',
    verificationStatus: 'official_listing_only',
    verificationNote: 'Official CDC curriculum listing located; activity details are not seeded until the subject documents are extracted.',
  },
  {
    sourceCode: 'CDC-BASIC-CURRICULUM-G6-8-2079',
    title: 'Basic Education Curriculum 2079: Grades 6-8 Compulsory Subjects',
    titleNe: 'आधारभूत शिक्षा पाठ्यक्रम, २०७९ (कक्षा ६-८) अनिवार्य विषयहरु',
    documentType: 'curriculum', curriculumVersion: '2079', publishedYearBs: 2079,
    officialUrl: 'https://moecdc.gov.np/category/course--g-/?page=4',
    verificationStatus: 'official_listing_only',
    verificationNote: 'Official CDC curriculum listing located; subject activity and assessment detail extraction is pending.',
  },
  {
    sourceCode: 'CDC-SECONDARY-CURRICULUM-G9-10-2078',
    title: 'Secondary Education Curriculum 2078: Grades 9-10 Compulsory Subjects',
    titleNe: 'माध्यमिक शिक्षा पाठ्यक्रम, २०७८ कक्षा ९-१० अनिवार्य विषयहरु',
    documentType: 'curriculum', curriculumVersion: '2078', publishedYearBs: 2078,
    officialUrl: 'https://moecdc.gov.np/category/course--g-/?page=5',
    verificationStatus: 'official_listing_only',
    verificationNote: 'Official CDC curriculum listing located; subject activity and assessment detail extraction is pending.',
  },
  {
    sourceCode: 'CDC-SECONDARY-CURRICULUM-G11-12-2077',
    title: 'Secondary Education Curriculum 2077: Grades 11-12 Compulsory Subjects (Updated)',
    titleNe: 'माध्यमिक शिक्षा पाठ्यक्रम, २०७७ कक्षा ११-१२ भाग १ (अनिवार्य विषय) अध्यावधिक',
    documentType: 'curriculum', curriculumVersion: '2077-updated', publishedYearBs: 2077,
    officialUrl: 'https://moecdc.gov.np/content/160/secondary-education-curriculum--2077-grade-11-12-part/',
    verificationStatus: 'official_listing_only',
    verificationNote: 'Official CDC curriculum listing located; activity and assessment sections require extraction.',
  },
  {
    sourceCode: 'CDC-INTERNAL-ASSESSMENT-BASIC-4-8-2080',
    title: 'Internal Assessment Standards for Student Learning 2080: Basic Level Grades 4-8, Compulsory Subjects',
    titleNe: 'विद्यार्थी सिकाइका लागि आन्तरिक मूल्याङ्कन मापदण्ड २०८० (आधारभूत तह कक्षा ४-८)',
    documentType: 'internal_assessment_standard', curriculumVersion: '2080', publishedYearBs: 2080,
    officialUrl: 'https://giwmscdnone.gov.np/media/pdf_upload/Internal%20Evaluation%20Standards%20for%20Student%20Learning%202080%20Basic%20Level%20Grades%20%284-8%29%20Compulsory%20Subjects_pnfx5o7.pdf',
    verificationStatus: 'document_verified',
    verificationNote: 'Official CDC publication; full PDF text checked. The seeded rubric examples below are specifically limited to the Grade 4-5 Science section.',
  },
  {
    sourceCode: 'CDC-PROJECT-PRACTICAL-FACILITATION-4-8-2082',
    title: 'Facilitation Manual for Conducting Project and Practical Work in Internal Assessment 2082: Basic Level Grades 4-8',
    titleNe: 'आन्तरिक मूल्याङ्कनमा परियोजना तथा प्रयोगात्मक कार्य सञ्चालन सहजीकरण पुस्तिका, २०८२ (आधारभूत तह, कक्षा ४-८)',
    documentType: 'facilitation_manual', curriculumVersion: '2082', publishedYearBs: 2082,
    officialUrl: 'https://moecdc.gov.np/content/608/',
    verificationStatus: 'official_listing_only',
    verificationNote: 'Official CDC listing verified; attachment could not be retrieved from the CDC page during this implementation pass. No activities have been attributed to this manual yet.',
  },
  {
    sourceCode: 'CDC-SECONDARY-INTERNAL-ASSESSMENT-2080',
    title: 'Internal Assessment Standards for Student Learning 2080: Secondary Grades 9-12, Compulsory Subjects',
    titleNe: 'विद्यार्थी सिकाइका लागि आन्तरिक मूल्याङ्कन मापदण्ड, २०८० (कक्षा ९-१२) अनिवार्य विषयहरु',
    documentType: 'internal_assessment_standard', curriculumVersion: '2080', publishedYearBs: 2080,
    officialUrl: 'https://moecdc.gov.np/content/21/internal-assessment-standards-for-student-legacy--2080/',
    verificationStatus: 'official_listing_only',
    verificationNote: 'Official CDC listing verified; detailed scheme extraction is pending.',
  },
  {
    sourceCode: 'CDC-OPTIONAL-ASSESSMENT-SECONDARY-2082',
    title: 'Assessment Criteria for Optional Subjects at Secondary Level Grades 9-12',
    titleNe: 'माध्यमिक तह कक्षा (९-१२) का ऐच्छिक विषयको मूल्याङ्कन मापदण्ड',
    documentType: 'assessment_criteria', curriculumVersion: '2082', publishedYearBs: 2082,
    officialUrl: 'https://moecdc.gov.np/content/563/internal-assessment-criteria--optional-subject/',
    verificationStatus: 'official_listing_only',
    verificationNote: 'Official CDC listing located; subject-specific details must be extracted before seeding marks.',
  },
  {
    sourceCode: 'CDC-PRACTICAL-PRACTICE-GUIDELINE-2083',
    title: 'Practical Practice Implementation Guideline 2083',
    titleNe: 'व्यावहारिक अभ्यास कार्यान्वयन निर्देशिका, २०८३',
    documentType: 'implementation_guideline', curriculumVersion: '2083', publishedYearBs: 2083,
    officialUrl: 'https://moecdc.gov.np/content/678/practical-practice/',
    verificationStatus: 'official_listing_only',
    verificationNote: 'Official CDC listing located; full text extraction and applicability review are pending.',
  },
  {
    sourceCode: 'CDC-TVET-COMPUTER-ENGINEERING-2078',
    title: 'Secondary Level School Curriculum 2078: Computer Engineering (Technical and Vocational Stream), Grades 9-12',
    documentType: 'subject_curriculum', curriculumVersion: '2078', publishedYearBs: 2078,
    officialUrl: 'https://moecdc.gov.np/storage/gallery/1694337718.pdf',
    verificationStatus: 'document_verified',
    verificationNote: 'Official CDC curriculum PDF checked. Grade 11 suggested practical activities and assessment structure were extracted from the curriculum.',
  },
  {
    sourceCode: 'CDC-TVET-PLANT-SCIENCE-2078',
    title: 'Secondary Level School Curriculum 2078: Plant Science (Technical and Vocational Stream), Grades 9-12',
    documentType: 'subject_curriculum', curriculumVersion: '2078', publishedYearBs: 2078,
    officialUrl: 'https://moecdc.gov.np/storage/gallery/1694340251.pdf',
    verificationStatus: 'document_verified',
    verificationNote: 'Official CDC curriculum PDF checked. Grade 9 Agronomy practical activities and the internal/external evaluation scheme were extracted.',
  },
];

type ActivitySeed = {
  activityCode: string; sourceCode: string; sourceVersion: string; educationLevel: string;
  grades: number[]; subjectCode?: string; subjectName?: string; unitTitle?: string;
  activityType: string; authority: string; title: string; description?: string;
  suggestedDurationHours?: number; sourceLocation: { page: number; section: string };
  objectives?: string[]; materials?: string[]; safetyInstructions?: string[];
  expectedOutputs?: string[]; evidenceRequired?: string[];
};

const computerEngineeringRows: Array<[string, string, number]> = [
  ['IDE-FAMILIARIZATION','Familiarization with Programming IDE Tools (Visual Studio, DEV C++, Sublime Text, Atom)',2],
  ['C-HELLO-WORLD','Write a program to display “HELLO WORLD!”',3],
  ['C-CONTROL-FLOW','Write programs to implement sequential, conditional and iterative structures',15],
  ['C-FUNCTIONS','Write programs using functions and a simple program to familiarize recursive functions',15],
  ['C-ARRAYS-STRINGS','Write programs using arrays (sorting of list) and strings',15],
  ['C-STRUCTURE-UNION','Write programs using structure and union',7],
  ['C-POINTERS','Write programs using pointers (*, &)',7],
];

const plantScienceRows: Array<[string, string, number, string]> = [
  ['AGRONOMY-CROP-ID','Identify plants and seeds of common agronomic crops',3,'Plant and seed identification record'],
  ['FARM-EXPOSURE','Visit government and private farms to observe modern farming techniques',5,'Field observation notes and visit report'],
  ['SEED-GERMINATION-SAMPLING','Conduct seed sampling and test seeds for germination',3,'Seed sampling and germination record'],
  ['HEALTHY-DISEASED-SEEDS','Identify healthy and diseased seeds',3,'Classification record with observations'],
  ['CROP-INSECTS-DISEASES','Identify common insects and diseases of major crops',3,'Identification record'],
  ['CLIMATE-CROP-LIST','List agronomic crops cultivated in different climatic zones',2,'Crop and climatic-zone comparison'],
  ['TILLAGE-TOOLS','Identify various tillage tools and equipment',2,'Tool identification record'],
  ['TILLAGE-PRACTICE','Practise different tillage operations',3,'Supervised practical performance record'],
  ['MANURE-FERTILIZER','Become familiar with manure and fertilizers',5,'Material identification and use record'],
  ['COMPOST-PREPARATION','Prepare compost',6,'Compost preparation record'],
  ['FERTILIZER-CALCULATION','Calculate the amount of manure and fertilizer required for different crops',3,'Calculation sheet'],
  ['FIELD-FERTILIZER-APPLICATION','Apply manure and fertilizer in the field according to crop timing and methods',6,'Supervised field application record'],
  ['INTERCROPPING-OBSERVATION','Observe intercropping plots (maize and soybean)',3,'Intercropping observation record'],
  ['SURFACE-IRRIGATION','Practise surface irrigation',4,'Supervised irrigation practice record'],
  ['EROSION-CONTROL','Become familiar with soil erosion control methods',4,'Erosion-control method record'],
  ['WEED-IDENTIFICATION','Identify important weeds of agronomic crops',3,'Weed identification record'],
  ['WEEDICIDE-APPLICATION','Practise the application of weedicides',2,'Supervised application record'],
  ['SEED-SITE-VISIT','Visit a seed production site',1,'Field visit notes'],
  ['SEED-SAMPLING-TEST','Practise seed sampling for seed testing',1,'Seed sampling record'],
  ['SEED-QUALITY-TEST','Conduct seed testing including germination, vigour, processing, grading and cleaning',2,'Seed testing and quality record'],
];

const basicScienceRows: Array<[string, string, string]> = [
  ['FIELD-STUDY-REPORT','Conduct a field study or visit and prepare a report','field_study'],
  ['SURVEY-REPORT','Conduct a survey or inquiry and prepare a report','survey'],
  ['OBSERVATION-REPORT','Observe a phenomenon or object and prepare a report','research'],
  ['HERBARIUM','Prepare a herbarium','project'],
  ['DRAWING','Prepare a subject-related drawing','creative_work'],
  ['MODEL','Construct a subject-related model','model_construction'],
];

const activities: ActivitySeed[] = [
  ...computerEngineeringRows.map(([code, title, hours]) => ({
    activityCode: `CDC-CE-G11-${code}`,
    sourceCode: 'CDC-TVET-COMPUTER-ENGINEERING-2078',
    sourceVersion: '2078',
    educationLevel: 'SECONDARY',
    grades: [11],
    subjectCode: 'TVET-COMPUTER-ENGINEERING',
    subjectName: 'Computer Engineering',
    activityType: 'practical',
    authority: 'suggested',
    title,
    suggestedDurationHours: hours,
    description: 'Suggested practical activity stated in the CDC Computer Engineering curriculum. Teachers may adapt it to learner context and available facilities.',
    sourceLocation: { page: 5, section: 'Suggested Practical and Project Works; Grade 11' },
    expectedOutputs: ['Completed practical task or program'],
    evidenceRequired: ['Teacher-verified practical performance', 'Student practical record'],
  })),
  ...plantScienceRows.map(([code, title, hours, output]) => ({
    activityCode: `CDC-PS-G9-${code}`,
    sourceCode: 'CDC-TVET-PLANT-SCIENCE-2078',
    sourceVersion: '2078',
    educationLevel: 'SECONDARY',
    grades: [9],
    subjectCode: 'TVET-PLANT-SCIENCE',
    subjectName: 'Plant Science',
    activityType: 'practical',
    authority: 'suggested',
    title,
    suggestedDurationHours: hours,
    description: 'Suggested Grade 9 practical activity stated in the CDC Plant Science curriculum. Conduct under teacher supervision and follow applicable farm/laboratory safety procedures.',
    sourceLocation: { page: 16, section: 'Suggested Practical and Project Works; Grade 9' },
    expectedOutputs: [output],
    evidenceRequired: ['Student practical record', 'Teacher observation or verification'],
    safetyInstructions: code === 'WEEDICIDE-APPLICATION' || code === 'FIELD-FERTILIZER-APPLICATION'
      ? ['Teacher supervision is required.', 'Use appropriate protective equipment and follow product label and school safety procedures.']
      : [],
  })),
  ...basicScienceRows.map(([code, title, type]) => ({
    activityCode: `CDC-BASIC48-SCI-${code}`,
    sourceCode: 'CDC-INTERNAL-ASSESSMENT-BASIC-4-8-2080',
    sourceVersion: '2080',
    educationLevel: 'BASIC',
    grades: [4,5,6,7,8],
    subjectCode: 'SCIENCE-TECHNOLOGY',
    subjectName: 'Science and Technology',
    activityType: type,
    authority: 'guidance_example',
    title,
    description: 'An example of a project/practical procedure named in the CDC internal assessment standard for Science and Technology, Grades 4-8. This is not represented as a separately prescribed textbook activity; the teacher must map it to the applicable unit and learning outcome.',
    sourceLocation: { page: 36, section: 'Science and Technology Grades 4-8; practical/project rubric explanatory note' },
    expectedOutputs: ['Activity evidence and a student record or report'],
    evidenceRequired: ['Student work', 'Teacher rubric/checklist record'],
  })),
];

const schemes = [
  {
    schemeCode: 'CDC-BASIC48-SCI-2080',
    sourceCode: 'CDC-INTERNAL-ASSESSMENT-BASIC-4-8-2080',
    title: 'Science and Technology Grades 4-8 internal and external assessment: activity components',
    grades: [4,5,6,7,8], subjectCode: 'SCIENCE-TECHNOLOGY', applicability: 'subject_specific',
    internalTotal: 50, externalTotal: 50,
    components: [
      { code: 'PARTICIPATION', title: 'Participation', marks: 4, category: 'internal' },
      { code: 'PRACTICAL_WORK', title: 'Practical work', marks: 20, category: 'practical', calculation: 'Assess each activity using the 10-point rubric and convert to 20; average activity results by unit/term as specified.' },
      { code: 'PROJECT_WORK', title: 'Project work', marks: 16, category: 'project', calculation: 'Assess each project using the 8-point rubric and convert to 16; average activity results by unit/term as specified.' },
      { code: 'TRIMESTER_EXAM', title: 'Trimester examinations', marks: 10, category: 'internal', calculation: 'Two trimester examinations are included in the internal assessment.' },
    ],
    calculationRule: 'This scheme is limited to the Science and Technology Grades 4-8 assessment table in the 2080 standard. Do not apply it to other subjects or grades without their own source mapping.',
    sourceLocation: { page: 34, section: 'Science and Technology Grades 4-8; Internal Assessment' },
  },
  ...['TVET-COMPUTER-ENGINEERING','TVET-PLANT-SCIENCE'].map((subjectCode) => ({
    schemeCode: `CDC-${subjectCode}-9-12-2078`,
    sourceCode: subjectCode === 'TVET-PLANT-SCIENCE' ? 'CDC-TVET-PLANT-SCIENCE-2078' : 'CDC-TVET-COMPUTER-ENGINEERING-2078',
    title: 'Technical and vocational stream internal/external assessment scheme',
    grades: [9,10,11,12], subjectCode, applicability: 'stream_specific',
    internalTotal: 50, externalTotal: 50,
    components: [
      { code: 'PARTICIPATION', title: 'Participation', marks: 5, category: 'internal' },
      { code: 'PRACTICAL_CONDUCT', title: 'Conducting practical work', marks: 15, category: 'practical' },
      { code: 'PRACTICAL_RECORDS', title: 'Practical work records', marks: 3, category: 'practical' },
      { code: 'PROJECT_CONDUCT', title: 'Conducting project work', marks: 10, category: 'project' },
      { code: 'PROJECT_RECORDS', title: 'Project work records', marks: 2, category: 'project' },
      { code: 'VIVA', title: 'Viva on practical and project work', marks: 5, category: 'viva' },
      { code: 'INTERNAL_EXAMS', title: 'Two internal/trimester examinations', marks: 10, category: 'internal' },
    ],
    calculationRule: 'Internal evaluation totals 50 marks; external written evaluation totals 50 marks. This scheme is scoped to the named technical/vocational curriculum and must not be generalized to all Grade 9-12 subjects.',
    sourceLocation: { page: subjectCode === 'TVET-PLANT-SCIENCE' ? 17 : 7, section: 'Student Evaluation; Internal Evaluation' },
  })),
];

const rubrics = [
  {
    rubricCode: 'CDC-BASIC48-SCI-PRACTICAL-2080',
    sourceCode: 'CDC-INTERNAL-ASSESSMENT-BASIC-4-8-2080',
    title: 'Grade 4-5 Science practical work rubric (raw 10, reported 20)',
    activityType: 'practical', grades: [4,5], subjectCode: 'SCIENCE-TECHNOLOGY',
    rawMaximum: 10, reportedMaximum: 20, conversionMultiplier: 2,
    criteria: [
      { code: 'EXECUTION', title: 'Conducting the practical activity', maximum: 4, descriptors: [
        { level: 4, description: 'Completes all practical steps and obtains the correct result.', marks: 4 },
        { level: 3, description: 'Completes most practical steps and obtains the correct result.', marks: 3 },
        { level: 2, description: 'Performs the activity but does not obtain the correct result.', marks: 2 },
        { level: 1, description: 'Only attempts the practical activity.', marks: 1 },
      ]},
      { code: 'PRESENTATION', title: 'Presentation and reasoning', maximum: 2, descriptors: [
        { level: 4, description: 'Presents all steps in sequence and reasons all answers.', marks: 2 },
        { level: 3, description: 'Presents most steps and reasons most answers.', marks: 1.5 },
        { level: 2, description: 'Makes a partial presentation and reasons some answers.', marks: 1 },
        { level: 1, description: 'Only attempts a presentation; reasoning is not adequate.', marks: 0.5 },
      ]},
      { code: 'RECORD_KEEPING', title: 'Practical records', maximum: 4, descriptors: [
        { level: 4, description: 'Keeps all records in correct order and required format.', marks: 4 },
        { level: 3, description: 'Keeps most records with attention to order or accuracy.', marks: 3 },
        { level: 2, description: 'Keeps records for about half of completed activities.', marks: 2 },
        { level: 1, description: 'Only attempts to record some activities.', marks: 1 },
      ]},
    ],
    sourceLocation: { page: 35, section: 'Grade 4-5 Science; Practical Work Evaluation Rubric' },
  },
  {
    rubricCode: 'CDC-BASIC48-SCI-PROJECT-2080',
    sourceCode: 'CDC-INTERNAL-ASSESSMENT-BASIC-4-8-2080',
    title: 'Grade 4-5 Science project work rubric (raw 8, reported 16)',
    activityType: 'project', grades: [4,5], subjectCode: 'SCIENCE-TECHNOLOGY',
    rawMaximum: 8, reportedMaximum: 16, conversionMultiplier: 2,
    criteria: [
      { code: 'PROJECT_EXECUTION', title: 'Project execution, objectives and presentation', maximum: 4, descriptors: [
        { level: 4, description: 'Completes the stated process, achieves the expected objectives, presents steps in sequence and reasons all questions.', marks: 4 },
        { level: 3, description: 'Completes most of the process, achieves most objectives and reasons most questions.', marks: 3 },
        { level: 2, description: 'Completes part of the process and gives a partial presentation with some reasoning.', marks: 2 },
        { level: 1, description: 'Only attempts the project and presentation; reasoning is inadequate.', marks: 1 },
      ]},
      { code: 'RECORDS_AND_DEADLINE', title: 'Records, format, sequence and deadline', maximum: 4, descriptors: [
        { level: 4, description: 'Completes on time and keeps accurate, clean, correctly formatted and sequential records.', marks: 4 },
        { level: 3, description: 'Completes one day late and meets three of the stated record-quality conditions.', marks: 3 },
        { level: 2, description: 'Completes two days late and meets two of the stated record-quality conditions.', marks: 2 },
        { level: 1, description: 'Completes more than two days late and meets one of the stated record-quality conditions.', marks: 1 },
      ]},
    ],
    sourceLocation: { page: 36, section: 'Grade 4-5 Science; Project Work Evaluation Rubric' },
  },
];

async function main() {
  const mode = process.argv.includes('--apply') ? 'apply' : process.argv.includes('--dry-run') ? 'dry-run' : undefined;
  if (!mode || process.argv.filter((arg) => arg === '--apply' || arg === '--dry-run').length !== 1) {
    throw new Error('Usage: npm run seed:learning-activities -- --dry-run | --apply');
  }
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is not configured.');
  await mongoose.connect(process.env.MONGODB_URI);
  const db = mongoose.connection.db;
  if (!db) throw new Error('MongoDB connection was not established.');

  const sourceCollection = db.collection('cdc_curriculum_sources');
  const activityCollection = db.collection('cdc_learning_activities');
  const schemeCollection = db.collection('cdc_assessment_schemes');
  const rubricCollection = db.collection('cdc_assessment_rubrics');

  const sourceIds = new Map<string, Types.ObjectId>();
  for (const source of sources) {
    const existing = await sourceCollection.findOne({ sourceCode: source.sourceCode });
    sourceIds.set(source.sourceCode, existing?._id ?? new Types.ObjectId());
  }
  const activityDocs = activities.map((item) => ({
    ...item, sourceId: sourceIds.get(item.sourceCode), isActive: true,
  }));
  const schemeDocs = schemes.map((item) => ({
    ...item, sourceId: sourceIds.get(item.sourceCode), isActive: true,
  }));
  const rubricDocs = rubrics.map((item) => ({
    ...item, sourceId: sourceIds.get(item.sourceCode), isActive: true,
  }));

  const preview = {
    mode, sources: sources.length, activities: activityDocs.length,
    assessmentSchemes: schemeDocs.length, rubrics: rubricDocs.length,
    byGrade: [4,5,9,11].map((grade) => ({ grade, activities: activityDocs.filter((item) => item.grades.includes(grade)).length })),
    note: 'Listing-only sources are registered but no activity or assessment details are inferred from them.',
  };
  console.log(JSON.stringify(preview, null, 2));
  if (mode === 'dry-run') return;

  for (const source of sources) {
    await sourceCollection.updateOne({ sourceCode: source.sourceCode }, { $setOnInsert: { _id: sourceIds.get(source.sourceCode), ...source, isActive: true, createdAt: new Date(), updatedAt: new Date() } }, { upsert: true });
  }
  for (const item of activityDocs) {
    await activityCollection.updateOne({ activityCode: item.activityCode }, { $setOnInsert: { ...item, createdAt: new Date(), updatedAt: new Date() } }, { upsert: true });
  }
  for (const item of schemeDocs) {
    await schemeCollection.updateOne({ schemeCode: item.schemeCode }, { $setOnInsert: { ...item, createdAt: new Date(), updatedAt: new Date() } }, { upsert: true });
  }
  for (const item of rubricDocs) {
    await rubricCollection.updateOne({ rubricCode: item.rubricCode }, { $setOnInsert: { ...item, createdAt: new Date(), updatedAt: new Date() } }, { upsert: true });
  }
  console.log('CDC learning activity master seed completed. Existing records were preserved.');
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
}).finally(async () => {
  await mongoose.disconnect();
});
