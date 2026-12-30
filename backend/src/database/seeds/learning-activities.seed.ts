import mongoose, { Types } from 'mongoose';

type SourceSeed = {
  sourceCode: string; title: string; titleNe?: string; documentType: string;
  curriculumVersion?: string; publishedYearBs?: number; officialUrl: string;
  verificationStatus: 'document_verified' | 'official_listing_only' | 'pending_full_text';
  verificationNote?: string; sourceDocumentReference?: string;
};

const sources: SourceSeed[] = [
  {
    sourceCode: 'CDC-ECED-CURRICULUM-2077-R2082',
    title: 'Curriculum of Early Childhood Development and Education 2077 (Revised 2082)',
    titleNe: 'प्रारम्भिक बालविकास र शिक्षाको पाठ्यक्रम, २०७७ (परिमार्जन, २०८२)',
    documentType: 'curriculum', curriculumVersion: '2077-revised-2082', publishedYearBs: 2082,
    officialUrl: 'https://moecdc.gov.np/content/671/curriculum-of-early-childhood-development-and-education-/',
    verificationStatus: 'document_verified',
    verificationNote: 'Full 41-page CDC curriculum PDF inspected. First-pass extraction recorded in CDC-ECED-2082-EXTRACTION.md: six programme competencies; foundational and subject-specific skill domains; 13 integrated themes; daily schedule; and developmental progress assessment. Dense theme-matrix cells and every row-level trimester descriptor still require second-pass normalization before database outcome/indicator import.',
  },
  {
    sourceCode: 'CDC-GRADE-1-3-CURRICULUM-2076-R2082',
    title: 'Basic Level Curriculum Grades 1-3, 2076 (Revised 2082)',
    titleNe: 'आधारभूत तह (कक्षा १-३) को पाठ्यक्रम, २०७६ (परिमार्जन, २०८२)',
    documentType: 'curriculum', curriculumVersion: '2076-revised-2082', publishedYearBs: 2082,
    officialUrl: 'https://moecdc.gov.np/category/course--g-/?page=3',
    verificationStatus: 'official_listing_only',
    verificationNote: 'Official CDC category listing identifies the 2076 Grades 1-3 curriculum as revised 2082 (listing dated 8 Sawan 2083). The CDC syllabus page also exposes the Grades 1-3 curriculum entry. Full attachment and individual activity/assessment pages have not yet been retrieved; keep this source listing-only. CDC currently displays a notice that download/upload work is blocked, so retry attachment retrieval when service is restored.',
  },
  {
    sourceCode: 'CDC-BASIC-CURRICULUM-G4-5-2078',
    title: 'Basic Education Curriculum 2078: Grades 4-5 Compulsory Subjects',
    titleNe: 'आधारभूत शिक्षा पाठ्यक्रम, २०७८ (कक्षा ४-५) अनिवार्य विषयहरु',
    documentType: 'curriculum', curriculumVersion: '2078', publishedYearBs: 2078,
    officialUrl: 'https://moecdc.gov.np/storage/gallery/1674024521.pdf',
    verificationStatus: 'document_verified',
    verificationNote: 'Official CDC Basic Level Curriculum 2078 Grades 4-5 PDF inspected. The document includes the compulsory subject curriculum, grade-level competencies, learning outcomes, scope and sequence, facilitation guidance and assessment. Subject hierarchy records are being imported separately; no subject/unit/topic data is inferred from the listing alone.',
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
    verificationNote: 'Official CDC publication; full PDF text checked. Seeded assessment schemes and rubrics are subject- and grade-scoped to the specific sections cited in each record; they are not generalized across subjects.',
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
  {
    sourceCode: 'CDC-STUDENT-ASSESSMENT-GUIDE-G4-5-2083',
    title: 'Student Assessment Guidelines 2083: Basic Level Grades 4-5',
    titleNe: 'आधारभूत तह कक्षा ४-५ मा विद्यार्थी मूल्याङ्कन मार्गदर्शन २०८३',
    documentType: 'student_assessment_guideline', curriculumVersion: '2083', publishedYearBs: 2083,
    officialUrl: 'https://moecdc.gov.np/',
    sourceDocumentReference: 'User-supplied official PDF: विद्यार्थी मूल्याङ्कन मार्गदर्शन २०८३_eorih3h.pdf (149 pages).',
    verificationStatus: 'document_verified',
    verificationNote: 'Official Government of Nepal / Curriculum Development Centre PDF supplied and inspected (149 pages). This guide is specifically for Grades 4-5; assessment methods are extracted from printed pages 4-8 and the achievement scale from printed page 15. Subject learning-outcome forms appear in the annexes.',
  },


  {
    sourceCode: 'CDC-NEPALI-TEACHER-GUIDE-G4-2080',
    title: 'Nepali Teacher Guide Grade 4, 2080',
    titleNe: 'शिक्षक निर्देशिका नेपाली कक्षा ४, २०८०',
    documentType: 'teacher_guide', curriculumVersion: '2080', publishedYearBs: 2080,
    officialUrl: 'https://giwmscdnone.gov.np/media/pdf_upload/%E0%A4%A8%E0%A5%87%E0%A4%AA%E0%A4%BE%E0%A4%B2%E0%A5%80%20%E0%A4%95%E0%A4%95%E0%A5%8D%E0%A4%B7%E0%A4%BE%20%E0%A5%AA%20%E0%A5%A8%E0%A5%A6%E0%A5%AE%E0%A5%A6_vyjkxhb.pdf',
    verificationStatus: 'document_verified',
    verificationNote: 'Official CDC-published Grade 4 Nepali teacher guide, first edition 2080, inspected. It contains lesson-wise learning outcomes, facilitation activities and assessment prompts across 15 units. Use it to source Grade 4 Nepali lesson/theme outcomes; do not treat suggested lesson activities as curriculum-mandated outcomes. The first-edition 2080 guide is a 271-page PDF. All 15 units have completed a first-pass learning-outcome-column and source-page audit. The seed contains 426 normalized English learning outcomes across 159 daily records, with day-level and physical PDF/printed-page provenance. A preflight validator enforces unit coverage, consecutive days, ordered source pages, non-empty outcomes and unique indicators before preview or database writes. Counts describe seed-file records only, not database imports.',
  },
  {
    sourceCode: 'CDC-STUDENT-ASSESSMENT-GUIDE-G1-3-2076',
    title: 'Student Assessment Guidelines 2076: Basic Education Grades 1-3',
    titleNe: 'विद्यार्थी मूल्याङ्कन मार्गदर्शन २०७६',
    documentType: 'student_assessment_guideline', curriculumVersion: '2076', publishedYearBs: 2076,
    officialUrl: 'https://moecdc.gov.np/',
    sourceDocumentReference: 'User-supplied official PDF: STUDENTS-EVALUATION-GRADE-1-3.pdf (149 pages).',
    verificationStatus: 'document_verified',
    verificationNote: 'Official Government of Nepal / Curriculum Development Centre assessment guide supplied and inspected. It is specifically scoped to Basic Education Grades 1-3. General assessment procedures are extracted from the introductory sections (printed pages 6-10); subject/theme learning-outcome forms are included in the annexes and require separate structured extraction.',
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
    schemeCode: 'CDC-BASIC48-HPE-CREATIVE-ARTS-2080',
    sourceCode: 'CDC-INTERNAL-ASSESSMENT-BASIC-4-8-2080',
    title: 'Health, Physical Education and Creative Arts Grades 4-8 internal and external assessment',
    grades: [4,5,6,7,8], subjectCode: 'HPE', applicability: 'subject_specific',
    internalTotal: 50, externalTotal: 50,
    components: [
      { code: 'PARTICIPATION', title: 'Attendance and learning participation', marks: 4, category: 'internal', calculation: 'Attendance 2 marks and participation in learning activities 2 marks.' },
      { code: 'HEALTH_PROJECT', title: 'Health education project work', marks: 8, category: 'project_practical', calculation: 'Assess preparation, completion, presentation and record keeping of health-related projects using the 8-mark project rubric.' },
      { code: 'PHYSICAL_EDUCATION_PRACTICAL', title: 'Physical education practical work', marks: 14, category: 'project_practical', calculation: 'Assess skill demonstration, time/rule compliance, creativity and records using the 14-mark practical rubric.' },
      { code: 'CREATIVE_ARTS_PRACTICAL', title: 'Creative arts practical and project work', marks: 14, category: 'project_practical', calculation: 'Assess skill demonstration, artwork/model production, rule compliance, creativity and records using the 14-mark rubric.' },
      { code: 'QUARTERLY_EXAM', title: 'Quarterly examinations', marks: 10, category: 'internal', calculation: 'Conduct quarterly assessment of cognitive learning outcomes and convert the specified result to 10 marks.' },
    ],
    calculationRule: 'The Grades 4-8 Health, Physical Education and Creative Arts internal allocation is 4 + 8 + 14 + 14 + 10 = 50; the remaining 50 marks are external. Keep health, physical education and creative arts practical components distinct because their rubrics and unit-wise records differ.',
    sourceLocation: { page: 54, section: 'Health, Physical Education and Creative Arts Grades 4-8; internal assessment allocation' },
  },
  {
    schemeCode: 'CDC-BASIC48-NEPALI-G4-5-2080',
    sourceCode: 'CDC-INTERNAL-ASSESSMENT-BASIC-4-8-2080',
    title: 'Nepali Grades 4-5 internal and external assessment',
    grades: [4,5], subjectCode: 'NEP', applicability: 'subject_specific',
    internalTotal: 50, externalTotal: 50,
    components: [
      { code: 'PARTICIPATION', title: 'Attendance and classroom participation', marks: 4, category: 'internal', calculation: 'Attendance and classroom participation are each assessed for 2 marks using the participation rubric.' },
      { code: 'LANGUAGE_SKILLS', title: 'Listening, speaking, reading and writing skills', marks: 36, category: 'internal', calculation: 'Assess listening/speaking for 20 marks and reading/writing for 16 marks using the specified skill tasks and rubrics.' },
      { code: 'TRIMESTER_EXAM', title: 'Trimester examinations', marks: 10, category: 'internal', calculation: 'Each trimester examination is converted to 10 marks; use the prescribed specification table.' },
    ],
    calculationRule: 'The Grades 4-5 Nepali internal allocation is 4 + 36 + 10 = 50, with the remaining 50 marks assigned to external assessment. Preserve the language-skill rubric and trimester conversion; this scheme is specific to Nepali Grades 4-5.',
    sourceLocation: { page: 4, section: 'Nepali Grades 4-5; internal assessment allocation' },
  },
  {
    schemeCode: 'CDC-BASIC48-MATHEMATICS-2080',
    sourceCode: 'CDC-INTERNAL-ASSESSMENT-BASIC-4-8-2080',
    title: 'Mathematics Grades 4-8 internal and external assessment',
    grades: [4,5,6,7,8], subjectCode: 'MATH', applicability: 'subject_specific',
    internalTotal: 50, externalTotal: 50,
    components: [
      { code: 'PARTICIPATION', title: 'Attendance and classroom participation', marks: 4, category: 'internal', calculation: 'Assess attendance for 2 marks and learning participation for 2 marks.' },
      { code: 'QUARTERLY_EXAM', title: 'Quarterly examinations', marks: 10, category: 'internal', calculation: 'Conduct at least two quarterly examinations and convert the result to 10 marks.' },
      { code: 'PRACTICAL_PROJECT', title: 'Practical and project work', marks: 36, category: 'project_practical', calculation: 'Assess practical work for 20 marks and project work for 16 marks using the mathematics-specific rubrics. Record work by curriculum unit and average the assessed tasks as specified.' },
    ],
    calculationRule: 'The Grades 4-8 Mathematics internal allocation is 4 + 10 + 36 = 50, with the remaining 50 marks assigned to external assessment. The 36-mark practical/project component is split 20/16; do not substitute the general scheme for another subject.',
    sourceLocation: { page: 32, section: 'Mathematics Grades 4-8; internal assessment allocation' },
  },
  {
    schemeCode: 'CDC-BASIC48-NEPALI-2080',
    sourceCode: 'CDC-INTERNAL-ASSESSMENT-BASIC-4-8-2080',
    title: 'Nepali Grades 6-8 internal and external assessment',
    grades: [6,7,8], subjectCode: 'NEP', applicability: 'subject_specific',
    internalTotal: 50, externalTotal: 50,
    components: [
      { code: 'PARTICIPATION', title: 'Attendance and classroom participation', marks: 4, category: 'internal', calculation: 'Attendance and participation in classroom learning activities are assessed using the stated rubric.' },
      { code: 'LISTENING_SPEAKING', title: 'Listening and speaking skills', marks: 20, category: 'internal', calculation: 'Assess specified-word dictation, dictation based on specified content, oral response/description, storytelling and language-function presentation using the subject rubric.' },
      { code: 'READING_WRITING', title: 'Reading and writing skills', marks: 16, category: 'internal', calculation: 'Assess recitation, reading comprehension, dictation, guided writing, response writing and independent writing using the stated indicators.' },
      { code: 'TRIMESTER_EXAM', title: 'Trimester examination', marks: 10, category: 'internal', calculation: 'Convert the specified trimester examination result to the 10-mark internal component.' },
    ],
    calculationRule: 'The Grades 6-8 Nepali internal assessment allocation is 4 + 20 + 16 + 10 = 50; external assessment contributes the remaining 50. This scheme is subject- and grade-band-specific.',
    sourceLocation: { page: 13, section: 'Nepali Grades 6-8; Internal Assessment allocation and skill rubrics' },
  },
  {
    schemeCode: 'CDC-BASIC48-ENGLISH-2080',
    sourceCode: 'CDC-INTERNAL-ASSESSMENT-BASIC-4-8-2080',
    title: 'English Grades 4-8 internal and external assessment',
    grades: [4,5,6,7,8], subjectCode: 'ENG', applicability: 'subject_specific',
    internalTotal: 50, externalTotal: 50,
    components: [
      { code: 'PARTICIPATION', title: 'Attendance and learning participation', marks: 4, category: 'internal', calculation: 'Attendance (2) and performance in teaching-learning activities (2) are assessed using the participation indicators.' },
      { code: 'READING_WRITING', title: 'Reading and writing skills', marks: 16, category: 'internal', calculation: 'Assess reading and writing with equal skill weighting; use the prescribed task types and rubrics.' },
      { code: 'LISTENING_SPEAKING', title: 'Listening and speaking skills', marks: 20, category: 'internal', calculation: 'Record five tasks per terminal: two listening, two speaking and one integrated task; each task carries 4 marks.' },
      { code: 'TERMINAL_TEST', title: 'Terminal test', marks: 10, category: 'internal', calculation: 'At least two terminal tests are administered; convert the specified terminal-test result to 10 marks and retain evidence in the learner portfolio.' },
    ],
    calculationRule: 'The Grades 4-8 English internal assessment allocation is 4 + 16 + 20 + 10 = 50; external assessment contributes the remaining 50. Maintain a student portfolio with task evidence. Do not generalize this allocation to other subjects.',
    sourceLocation: { page: 21, section: 'English Grades 4-8; Internal Assessment allocation and skill rubrics' },
  },
  {
    schemeCode: 'CDC-BASIC48-SOCIAL-STUDIES-2080',
    sourceCode: 'CDC-INTERNAL-ASSESSMENT-BASIC-4-8-2080',
    title: 'Social Studies and Human Value Education Grades 4-8 internal and external assessment',
    grades: [4,5,6,7,8], subjectCode: 'SOCIAL-STUDIES-HUMAN-VALUE-EDUCATION', applicability: 'subject_specific',
    internalTotal: 50, externalTotal: 50,
    components: [
      { code: 'PARTICIPATION', title: 'Attendance and learning participation', marks: 4, category: 'internal', calculation: 'Attendance and active participation in learning activities are assessed using the stated indicators.' },
      { code: 'PROJECT_PRACTICAL_WORK', title: 'Project and practical work', marks: 36, category: 'project_practical', calculation: 'Assess completion, creativity, presentation, collaboration/responsibility/time management and record keeping using the subject-specific rubric.' },
      { code: 'TRIMESTER_EXAM', title: 'Trimester examinations', marks: 10, category: 'internal', calculation: 'Use the specified table of specifications; each 50-mark trimester paper is converted to 10 marks.' },
    ],
    calculationRule: 'This 50 internal / 50 external scheme is specifically grounded in the Social Studies and Human Value Education section of the 2080 Grades 4-8 internal assessment standard. Keep the subject-specific rubric and trimester conversion rules; do not generalize this scheme to unrelated subjects.',
    sourceLocation: { page: 42, section: 'Social Studies and Human Value Education Grades 4-8; Internal Assessment' },
  },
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
    calculationRule: 'This scheme applies to Science and Technology Grades 4-8 as explicitly covered by the subject section in the 2080 standard. It must not be generalized to other subjects or grade bands without their own source mapping.',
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

type RubricSeed = {
  rubricCode: string; sourceCode: string; title: string; activityType: string;
  grades: number[]; subjectCode: string; rawMaximum: number; reportedMaximum: number;
  conversionMultiplier: number;
  criteria: Array<{
    code: string; title: string; maximum: number; reportedMaximum?: number;
    descriptors: Array<{ level: number; description: string; marks: number }>;
  }>;
  sourceLocation: { page: number; section: string };
};

const rubrics: RubricSeed[] = [
  {
    rubricCode: 'CDC-BASIC48-SCI-PRACTICAL-2080',
    sourceCode: 'CDC-INTERNAL-ASSESSMENT-BASIC-4-8-2080',
    title: 'Science and Technology Grades 4-8 practical work rubric (raw 10, reported 20)',
    activityType: 'practical', grades: [4,5,6,7,8], subjectCode: 'SCIENCE-TECHNOLOGY',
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
    sourceLocation: { page: 36, section: 'Science and Technology Grades 4-8; Practical Work Evaluation Rubric' },
  },
  {
    rubricCode: 'CDC-BASIC48-SCI-PROJECT-2080',
    sourceCode: 'CDC-INTERNAL-ASSESSMENT-BASIC-4-8-2080',
    title: 'Science and Technology Grades 4-8 project work rubric (raw 8, reported 16)',
    activityType: 'project', grades: [4,5,6,7,8], subjectCode: 'SCIENCE-TECHNOLOGY',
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
    sourceLocation: { page: 37, section: 'Science and Technology Grades 4-8; Project Work Evaluation Rubric' },
  },
  {
    rubricCode: 'CDC-BASIC48-HPE-HEALTH-PROJECT-2080',
    sourceCode: 'CDC-INTERNAL-ASSESSMENT-BASIC-4-8-2080',
    title: 'Health education project work rubric (8 marks)',
    activityType: 'project', grades: [4,5,6,7,8], subjectCode: 'HPE',
    rawMaximum: 8, reportedMaximum: 8, conversionMultiplier: 1,
    criteria: [
      { code: 'PROJECT_COMPLETION_PRESENTATION', title: 'Project completion and presentation', maximum: 4, descriptors: [
        { level: 4, description: 'Completes the project using the prescribed process, achieves the expected objective and presents the work in sequence with reasoned answers.', marks: 4 },
        { level: 3, description: 'Completes most of the project process, achieves most objectives and presents most steps with relevant reasoning.', marks: 3 },
        { level: 2, description: 'Completes part of the project and gives a partial presentation with some reasoning.', marks: 2 },
        { level: 1, description: 'Only attempts the project or its presentation; the expected process or reasoning is largely missing.', marks: 1 },
      ]},
      { code: 'RECORDS_AND_DEADLINE', title: 'Project records and time management', maximum: 4, descriptors: [
        { level: 4, description: 'Completes on time and keeps accurate, clean, correctly formatted and sequential records.', marks: 4 },
        { level: 3, description: 'Completes one day late and meets most of the stated record-quality requirements.', marks: 3 },
        { level: 2, description: 'Completes two days late and meets some of the stated record-quality requirements.', marks: 2 },
        { level: 1, description: 'Completes more than two days late and meets only a limited record-quality requirement.', marks: 1 },
      ]},
    ],
    sourceLocation: { page: 51, section: 'Health, Physical Education and Creative Arts; health project rubric' },
  },
  {
    rubricCode: 'CDC-BASIC48-HPE-PHYSICAL-PRACTICAL-2080',
    sourceCode: 'CDC-INTERNAL-ASSESSMENT-BASIC-4-8-2080',
    title: 'Physical education practical work rubric (14 marks)',
    activityType: 'practical', grades: [4,5,6,7,8], subjectCode: 'HPE',
    rawMaximum: 14, reportedMaximum: 14, conversionMultiplier: 1,
    criteria: [
      { code: 'SKILL_DEMONSTRATION', title: 'Physical skill demonstration', maximum: 4, descriptors: [
        { level: 4, description: 'Demonstrates the specified physical skill confidently and accurately, individually or as part of a group.', marks: 4 },
        { level: 3, description: 'Demonstrates the specified skill well with minor errors.', marks: 3 },
        { level: 2, description: 'Demonstrates the skill at a basic level with noticeable errors.', marks: 2 },
        { level: 1, description: 'Makes an attempt but cannot yet demonstrate the specified skill adequately.', marks: 1 },
      ]},
      { code: 'RULES_AND_TIME', title: 'Compliance with rules, procedure and time', maximum: 2, descriptors: [
        { level: 4, description: 'Follows the specified rules, procedures and time requirements accurately.', marks: 2 },
        { level: 3, description: 'Follows most rules and procedures with a minor lapse.', marks: 1.5 },
        { level: 2, description: 'Follows some rules or procedures but needs reminders.', marks: 1 },
        { level: 1, description: 'Has substantial difficulty following the rules or procedure.', marks: 0.5 },
      ]},
      { code: 'SUBJECT_KNOWLEDGE', title: 'Knowledge and explanation of the activity', maximum: 4, descriptors: [
        { level: 4, description: 'Explains the activity and responds correctly and confidently to questions.', marks: 4 },
        { level: 3, description: 'Explains the main points and answers most questions correctly.', marks: 3 },
        { level: 2, description: 'Shows partial understanding and answers some questions correctly.', marks: 2 },
        { level: 1, description: 'Shows limited understanding and needs substantial support to respond.', marks: 1 },
      ]},
      { code: 'RECORD_KEEPING', title: 'Practical record keeping', maximum: 4, descriptors: [
        { level: 4, description: 'Keeps all required activity records accurately and in the prescribed format.', marks: 4 },
        { level: 3, description: 'Keeps most required records with minor omissions.', marks: 3 },
        { level: 2, description: 'Keeps some records but important information is missing.', marks: 2 },
        { level: 1, description: 'Keeps only limited records or records are not organized.', marks: 1 },
      ]},
    ],
    sourceLocation: { page: 52, section: 'Health, Physical Education and Creative Arts; physical education practical rubric' },
  },
  {
    rubricCode: 'CDC-BASIC48-HPE-CREATIVE-ARTS-PRACTICAL-2080',
    sourceCode: 'CDC-INTERNAL-ASSESSMENT-BASIC-4-8-2080',
    title: 'Creative arts practical and project work rubric (14 marks)',
    activityType: 'practical', grades: [4,5,6,7,8], subjectCode: 'HPE',
    rawMaximum: 14, reportedMaximum: 14, conversionMultiplier: 1,
    criteria: [
      { code: 'ARTISTIC_SKILL_DEMONSTRATION', title: 'Creative skill and product demonstration', maximum: 4, descriptors: [
        { level: 4, description: 'Demonstrates the specified creative skill confidently and produces the work to a high standard.', marks: 4 },
        { level: 3, description: 'Demonstrates the skill well and completes most of the expected work.', marks: 3 },
        { level: 2, description: 'Demonstrates basic skill and completes part of the expected work.', marks: 2 },
        { level: 1, description: 'Makes an attempt but needs substantial support to demonstrate the skill.', marks: 1 },
      ]},
      { code: 'RULES_AND_PROCESS', title: 'Compliance with process, rules and time', maximum: 2, descriptors: [
        { level: 4, description: 'Follows the specified process, rules and time requirements accurately.', marks: 2 },
        { level: 3, description: 'Follows most requirements with a minor lapse.', marks: 1.5 },
        { level: 2, description: 'Follows some requirements but needs reminders.', marks: 1 },
        { level: 1, description: 'Has substantial difficulty following the process or rules.', marks: 0.5 },
      ]},
      { code: 'ARTS_KNOWLEDGE', title: 'Knowledge and explanation of the creative work', maximum: 4, descriptors: [
        { level: 4, description: 'Explains the work and responds correctly and confidently to questions.', marks: 4 },
        { level: 3, description: 'Explains the main features and answers most questions correctly.', marks: 3 },
        { level: 2, description: 'Shows partial understanding and answers some questions correctly.', marks: 2 },
        { level: 1, description: 'Shows limited understanding and needs substantial support to respond.', marks: 1 },
      ]},
      { code: 'ARTWORK_RECORDS', title: 'Creative work records', maximum: 4, descriptors: [
        { level: 4, description: 'Keeps all required records or work evidence accurately and in the prescribed format.', marks: 4 },
        { level: 3, description: 'Keeps most required evidence with minor omissions.', marks: 3 },
        { level: 2, description: 'Keeps some evidence but important information is missing.', marks: 2 },
        { level: 1, description: 'Keeps only limited evidence or records are not organized.', marks: 1 },
      ]},
    ],
    sourceLocation: { page: 53, section: 'Health, Physical Education and Creative Arts; creative arts practical rubric' },
  },
  {
    rubricCode: 'CDC-BASIC48-SOCIAL-PROJECT-PRACTICAL-2080',
    sourceCode: 'CDC-INTERNAL-ASSESSMENT-BASIC-4-8-2080',
    title: 'Social Studies and Human Value Education project/practical work rubric (raw 18, reported 36)',
    activityType: 'project', grades: [4,5,6,7,8], subjectCode: 'SOCIAL-STUDIES-HUMAN-VALUE-EDUCATION',
    rawMaximum: 18, reportedMaximum: 36, conversionMultiplier: 2,
    criteria: [
      { code: 'PREPARATION', title: 'Project/practical preparation', maximum: 4, descriptors: [
        { level: 4, description: 'Preparation is complete, clear, organized and follows the required format and process.', marks: 4 },
        { level: 3, description: 'Most preparation requirements are complete and organized.', marks: 3 },
        { level: 2, description: 'Some preparation is complete but important parts are unclear or missing.', marks: 2 },
        { level: 1, description: 'Preparation is limited and most required steps or materials are missing.', marks: 1 },
      ]},
      { code: 'CREATIVITY', title: 'Creativity and initiative', maximum: 4, descriptors: [
        { level: 4, description: 'Shows strong creativity, initiative and thoughtful independent work.', marks: 4 },
        { level: 3, description: 'Shows good creativity and initiative in most parts.', marks: 3 },
        { level: 2, description: 'Shows some creativity but relies on substantial guidance.', marks: 2 },
        { level: 1, description: 'Shows little initiative or creative contribution.', marks: 1 },
      ]},
      { code: 'CONTENT_PRESENTATION', title: 'Accuracy and presentation of subject content', maximum: 4, descriptors: [
        { level: 4, description: 'Presents accurate, relevant and clear subject content and demonstrates strong learning.', marks: 4 },
        { level: 3, description: 'Presents mostly accurate and relevant content.', marks: 3 },
        { level: 2, description: 'Presents some relevant content but includes gaps or inaccuracies.', marks: 2 },
        { level: 1, description: 'Presents limited or mostly inaccurate content.', marks: 1 },
      ]},
      { code: 'COLLABORATION_RESPONSIBILITY_TIME', title: 'Collaboration, responsibility and time management', maximum: 2, descriptors: [
        { level: 4, description: 'Collaborates actively, fulfils responsibilities and completes the work on time.', marks: 2 },
        { level: 3, description: 'Meets most collaboration and responsibility expectations with a minor delay or lapse.', marks: 1.5 },
        { level: 2, description: 'Participates inconsistently and needs reminders to fulfil responsibilities.', marks: 1 },
        { level: 1, description: 'Shows limited collaboration or responsibility and does not manage time effectively.', marks: 0.5 },
      ]},
      { code: 'CLASS_PRESENTATION', title: 'Classroom presentation and explanation', maximum: 2, descriptors: [
        { level: 4, description: 'Presents clearly and logically and responds appropriately to questions.', marks: 2 },
        { level: 3, description: 'Presents most key points clearly and responds to most questions.', marks: 1.5 },
        { level: 2, description: 'Presents some points but explanation or responses need support.', marks: 1 },
        { level: 1, description: 'Has difficulty presenting or explaining the work.', marks: 0.5 },
      ]},
      { code: 'RECORD_KEEPING', title: 'Record keeping', maximum: 2, descriptors: [
        { level: 4, description: 'Maintains complete, accurate and well-organized records.', marks: 2 },
        { level: 3, description: 'Maintains most required records with minor omissions.', marks: 1.5 },
        { level: 2, description: 'Maintains partial records with notable omissions.', marks: 1 },
        { level: 1, description: 'Maintains very limited or disorganized records.', marks: 0.5 },
      ]},
    ],
    sourceLocation: { page: 44, section: 'Social Studies and Human Value Education Grades 4-8; project/practical work rubric' },
  },
  {
    rubricCode: 'CDC-BASIC48-MATH-PRACTICAL-PROJECT-2080',
    sourceCode: 'CDC-INTERNAL-ASSESSMENT-BASIC-4-8-2080',
    title: 'Mathematics Grades 4-8 practical/project work rubric (32 raw, 36 reported marks)',
    activityType: 'project', grades: [4,5,6,7,8], subjectCode: 'MATH',
    rawMaximum: 32, reportedMaximum: 36, conversionMultiplier: 1,
    criteria: [
      { code: 'MATHEMATICAL_ACCURACY', title: 'Accuracy of mathematical knowledge and working', maximum: 4, reportedMaximum: 4, descriptors: [
        { level: 4, description: 'Uses mathematical facts, concepts, symbols and procedures correctly and clearly.', marks: 4 },
        { level: 3, description: 'Uses the correct method with a minor error in a mathematical statement, symbol or calculation.', marks: 3 },
        { level: 2, description: 'Shows partial understanding; the method or calculation contains an error but some work is correct.', marks: 2 },
        { level: 1, description: 'Shows major errors in mathematical concepts, symbols or working and cannot complete the task correctly.', marks: 1 },
      ]},
      { code: 'MATERIAL_QUALITY', title: 'Quality and suitability of prepared materials', maximum: 4, reportedMaximum: 4, descriptors: [
        { level: 4, description: 'Prepared material is excellent, attractive, suitable and clearly communicates the mathematical idea.', marks: 4 },
        { level: 3, description: 'Prepared material is attractive, suitable and clear, with minor shortcomings.', marks: 3 },
        { level: 2, description: 'Prepared material communicates the idea but has noticeable shortcomings in suitability or clarity.', marks: 2 },
        { level: 1, description: 'Prepared material has substantial errors or is unsuitable for explaining the mathematical idea.', marks: 1 },
      ]},
      { code: 'DISCUSSION_PARTICIPATION', title: 'Participation in peer discussion and group responsibility', maximum: 4, reportedMaximum: 4, descriptors: [
        { level: 4, description: 'Participates actively in discussion and interaction and fulfils all assigned group responsibilities.', marks: 4 },
        { level: 3, description: 'Participates actively and fulfils most assigned group responsibilities.', marks: 3 },
        { level: 2, description: 'Participates inconsistently and fulfils responsibilities only sometimes.', marks: 2 },
        { level: 1, description: 'Participates very little and does not fulfil assigned group responsibilities.', marks: 1 },
      ]},
      { code: 'TASK_COMPLETION', title: 'Completion of work according to instructions', maximum: 4, reportedMaximum: 4, descriptors: [
        { level: 4, description: 'Completes the assigned work correctly and appropriately according to all instructions.', marks: 4 },
        { level: 3, description: 'Completes the assigned work correctly according to most instructions.', marks: 3 },
        { level: 2, description: 'Completes the work with some errors or only partly follows the instructions.', marks: 2 },
        { level: 1, description: 'Attempts the work but does not complete it according to the instructions.', marks: 1 },
      ]},
      { code: 'TIME_MANAGEMENT', title: 'Completion within the prescribed time', maximum: 4, reportedMaximum: 4, descriptors: [
        { level: 4, description: 'Completes the work in the prescribed stages and within the specified time.', marks: 4 },
        { level: 3, description: 'Completes the work with a small delay beyond the specified time.', marks: 3 },
        { level: 2, description: 'Takes longer than specified and has difficulty following the planned stages.', marks: 2 },
        { level: 1, description: 'Needs substantial teacher assistance and takes considerably longer than the specified time.', marks: 1 },
      ]},
      { code: 'PRESENTATION', title: 'Presentation of completed work', maximum: 4, reportedMaximum: 8, descriptors: [
        { level: 4, description: 'Presents the completed work independently with clear explanation and reasoning.', marks: 4 },
        { level: 3, description: 'Presents the completed work independently with a satisfactory explanation.', marks: 3 },
        { level: 2, description: 'Presents the completed work but the explanation needs support.', marks: 2 },
        { level: 1, description: 'Only displays the completed work with little or no explanation.', marks: 1 },
      ]},
      { code: 'QUESTION_ANSWER_PARTICIPATION', title: 'Participation in question-and-answer', maximum: 4, reportedMaximum: 4, descriptors: [
        { level: 4, description: 'Answers questions from the teacher and all peers correctly.', marks: 4 },
        { level: 3, description: 'Answers questions from the teacher and some peers correctly.', marks: 3 },
        { level: 2, description: 'Gives partly correct answers to questions from the teacher or peers.', marks: 2 },
        { level: 1, description: 'Gives incorrect answers to most questions or cannot respond adequately.', marks: 1 },
      ]},
      { code: 'DOCUMENTATION', title: 'Documentation of process and results', maximum: 4, reportedMaximum: 4, descriptors: [
        { level: 4, description: 'Documents the process and results clearly, sequentially and accurately.', marks: 4 },
        { level: 3, description: 'Documents the process and results clearly with minor omissions.', marks: 3 },
        { level: 2, description: 'Documents parts of the process and results but leaves important gaps.', marks: 2 },
        { level: 1, description: 'Documentation is difficult to understand or does not adequately record the process and results.', marks: 1 },
      ]},
    ],
    sourceLocation: { page: 29, section: 'Mathematics Grades 4-8; practical/project work evaluation criteria and sample rubric (printed pages 29-31)' },
  },
  {
    rubricCode: 'CDC-BASIC48-NEPALI-PARTICIPATION-2080',
    sourceCode: 'CDC-INTERNAL-ASSESSMENT-BASIC-4-8-2080',
    title: 'Nepali Grades 4-8 participation rubric (4 marks)',
    activityType: 'participation', grades: [4,5,6,7,8], subjectCode: 'NEP',
    rawMaximum: 4, reportedMaximum: 4, conversionMultiplier: 1,
    criteria: [
      { code: 'ATTENDANCE', title: 'Attendance percentage', maximum: 2, descriptors: [
        { level: 4, description: 'Attendance is 90% or above.', marks: 2 },
        { level: 3, description: 'Attendance is 85% or above but below 90%.', marks: 1.5 },
        { level: 2, description: 'Attendance is 80% or above but below 85%.', marks: 1 },
        { level: 1, description: 'Attendance is 75% or above but below 80%.', marks: 0.5 },
      ]},
      { code: 'LEARNING_ACTIVITY_PERFORMANCE', title: 'Participation and activeness in learning activities', maximum: 2, descriptors: [
        { level: 4, description: 'Shows curiosity, actively participates in group discussion and interaction, presents own ideas freely and independently completes all assigned work.', marks: 2 },
        { level: 3, description: 'Shows curiosity, participates in discussion and interaction, presents own ideas and independently completes most assigned work.', marks: 1.5 },
        { level: 2, description: 'Shows some curiosity, participates partly in discussion and interaction, presents ideas partially and completes only part of assigned work.', marks: 1 },
        { level: 1, description: 'Shows little interest, does not participate actively, needs help to present ideas and complete assigned work.', marks: 0.5 },
      ]},
    ],
    sourceLocation: { page: 4, section: 'Nepali Grades 4-5 participation rubric; corroborated by the same participation allocation and descriptors in Nepali Grades 6-8, printed page 13' },
  },
  {
    rubricCode: 'CDC-BASIC48-ENGLISH-PARTICIPATION-2080',
    sourceCode: 'CDC-INTERNAL-ASSESSMENT-BASIC-4-8-2080',
    title: 'English Grades 4-8 participation rubric (4 marks)',
    activityType: 'participation', grades: [4,5,6,7,8], subjectCode: 'ENG',
    rawMaximum: 4, reportedMaximum: 4, conversionMultiplier: 1,
    criteria: [
      { code: 'ATTENDANCE', title: 'Attendance percentage', maximum: 2, descriptors: [
        { level: 4, description: 'Attendance is 90% or above.', marks: 2 },
        { level: 3, description: 'Attendance is 85% or above but below 90%.', marks: 1.5 },
        { level: 2, description: 'Attendance is 80% or above but below 85%.', marks: 1 },
        { level: 1, description: 'Attendance is 75% or above but below 80%.', marks: 0.5 },
      ]},
      { code: 'LEARNING_ACTIVITY_PERFORMANCE', title: 'Performance in teaching-learning activities', maximum: 2, descriptors: [
        { level: 4, description: 'Shows strong curiosity, frequent interaction, presents creative ideas in all activities and completes the entire task independently.', marks: 2 },
        { level: 3, description: 'Shows curiosity, frequent interaction, presents creative ideas in most activities and completes most tasks independently.', marks: 1.5 },
        { level: 2, description: 'Shows some curiosity and interaction, presents ideas in some activities and completes part of the task independently or with help.', marks: 1 },
        { level: 1, description: 'Shows limited curiosity and interaction, contributes partial ideas and cannot complete even part of the task independently or with help.', marks: 0.5 },
      ]},
    ],
    sourceLocation: { page: 21, section: 'English Grades 4-8; participation (PAR) rubric, attendance and student performance in teaching-learning activities' },
  },
  {
    rubricCode: 'CDC-BASIC45-NEPALI-LISTENING-SPEAKING-2080',
    sourceCode: 'CDC-INTERNAL-ASSESSMENT-BASIC-4-8-2080',
    title: 'Nepali Grades 4-5 listening and speaking skills rubric (20 marks)',
    activityType: 'language_skill', grades: [4,5], subjectCode: 'NEP',
    rawMaximum: 20, reportedMaximum: 20, conversionMultiplier: 1,
    criteria: [
      { code: 'WORD_BASED_LISTENING_DICTATION', title: 'Listening and dictation based on specified words', maximum: 2, descriptors: [
        { level: 4, description: 'Accurately writes the specified words, including the taught spelling and orthographic forms.', marks: 2 },
        { level: 3, description: 'Writes most specified words accurately with minor spelling or orthographic errors.', marks: 1.5 },
        { level: 2, description: 'Writes some specified words accurately; several spelling or orthographic errors remain.', marks: 1 },
        { level: 1, description: 'Writes few specified words accurately and needs substantial support.', marks: 0.5 },
      ]},
      { code: 'CONTENT_BASED_LISTENING_DICTATION', title: 'Listening and dictation based on specified subject content', maximum: 4, descriptors: [
        { level: 4, description: 'Accurately records the dictated subject content with correct spelling and legible writing.', marks: 4 },
        { level: 3, description: 'Records most of the dictated content accurately with limited errors.', marks: 3 },
        { level: 2, description: 'Records part of the dictated content; errors affect completeness or accuracy.', marks: 2 },
        { level: 1, description: 'Records only a small part of the dictated content and needs substantial support.', marks: 1 },
      ]},
      { code: 'LISTENING_COMPREHENSION', title: 'Responses to questions based on a textbook listening passage', maximum: 4, descriptors: [
        { level: 4, description: 'Understands the passage and answers all questions independently, accurately and originally.', marks: 4 },
        { level: 3, description: 'Understands most of the passage and answers most questions accurately.', marks: 3 },
        { level: 2, description: 'Understands part of the passage and answers some questions correctly.', marks: 2 },
        { level: 1, description: 'Understands little of the passage and answers only a few parts with support.', marks: 1 },
      ]},
      { code: 'ORAL_RESPONSE_AND_DESCRIPTION', title: 'Oral response and description of a relevant topic or picture', maximum: 2, descriptors: [
        { level: 4, description: 'Gives a clear, original and appropriately organized oral response or description.', marks: 2 },
        { level: 3, description: 'Gives a mostly clear and relevant oral response with minor gaps.', marks: 1.5 },
        { level: 2, description: 'Gives a partly relevant response with limited clarity or organization.', marks: 1 },
        { level: 1, description: 'Has difficulty giving a relevant oral response without substantial support.', marks: 0.5 },
      ]},
      { code: 'STORYTELLING', title: 'Storytelling: events, characters, setting and message', maximum: 4, descriptors: [
        { level: 4, description: 'Retells a heard or read story with clear sequence, appropriate style and expression.', marks: 4 },
        { level: 3, description: 'Retells the story with mostly clear sequence, style and expression.', marks: 3 },
        { level: 2, description: 'Retells parts of the story; sequence or expression is only partly clear.', marks: 2 },
        { level: 1, description: 'Has difficulty retelling the story in a clear sequence, even with prompts.', marks: 1 },
      ]},
      { code: 'LANGUAGE_FUNCTION_PRESENTATION', title: 'Presentation based on a specified language function', maximum: 4, descriptors: [
        { level: 4, description: 'Presents the language function clearly, correctly, sequentially and independently.', marks: 4 },
        { level: 3, description: 'Presents the language function mostly clearly and correctly with minor errors.', marks: 3 },
        { level: 2, description: 'Presents the language function partially; clarity or correctness is inconsistent.', marks: 2 },
        { level: 1, description: 'Has difficulty presenting the language function clearly or correctly.', marks: 1 },
      ]},
    ],
    sourceLocation: { page: 6, section: 'Nepali Grades 4-5; listening and speaking skill assessment, task allocation and marking scales (printed pages 5-7)' },
  },
  {
    rubricCode: 'CDC-BASIC45-NEPALI-READING-WRITING-2080',
    sourceCode: 'CDC-INTERNAL-ASSESSMENT-BASIC-4-8-2080',
    title: 'Nepali Grades 4-5 reading and writing skills rubric (16 marks)',
    activityType: 'language_skill', grades: [4,5], subjectCode: 'NEP',
    rawMaximum: 16, reportedMaximum: 16, conversionMultiplier: 1,
    criteria: [
      { code: 'READING_ALOUD', title: 'Reading aloud', maximum: 2, descriptors: [
        { level: 4, description: 'Reads the passage accurately with appropriate pace, fluency, rhythm and expression.', marks: 2 },
        { level: 3, description: 'Reads mostly accurately with minor interruptions in pace or expression.', marks: 1.5 },
        { level: 2, description: 'Reads with noticeable errors or interruptions in fluency and expression.', marks: 1 },
        { level: 1, description: 'Has substantial difficulty reading the passage accurately and fluently.', marks: 0.5 },
      ]},
      { code: 'READING_COMPREHENSION', title: 'Reading comprehension', maximum: 4, descriptors: [
        { level: 4, description: 'Understands the passage and answers all questions accurately and independently.', marks: 4 },
        { level: 3, description: 'Understands most of the passage and answers most questions accurately.', marks: 3 },
        { level: 2, description: 'Understands part of the passage and answers some questions correctly.', marks: 2 },
        { level: 1, description: 'Shows limited understanding and has difficulty answering the questions.', marks: 1 },
      ]},
      { code: 'ANNOTATION', title: 'Annotation of a passage', maximum: 2, descriptors: [
        { level: 4, description: 'Identifies and records the relevant information accurately and appropriately.', marks: 2 },
        { level: 3, description: 'Identifies most relevant information with minor omissions.', marks: 1.5 },
        { level: 2, description: 'Identifies some relevant information but misses important points.', marks: 1 },
        { level: 1, description: 'Has difficulty identifying or recording relevant information.', marks: 0.5 },
      ]},
      { code: 'DIRECTED_WRITING', title: 'Directed writing', maximum: 2, descriptors: [
        { level: 4, description: 'Follows the instructions and writes a coherent, accurate and well-organized response.', marks: 2 },
        { level: 3, description: 'Follows most instructions and writes a mostly coherent response.', marks: 1.5 },
        { level: 2, description: 'Follows some instructions; organization or language accuracy is inconsistent.', marks: 1 },
        { level: 1, description: 'Has difficulty following the instructions and completing the writing task.', marks: 0.5 },
      ]},
      { code: 'RESPONSE_WRITING', title: 'Written response to a given passage', maximum: 3, descriptors: [
        { level: 4, description: 'Writes an accurate, logical and independent response to the given passage.', marks: 3 },
        { level: 3, description: 'Writes a mostly accurate and logical response with minor omissions.', marks: 2.25 },
        { level: 2, description: 'Writes a partly relevant response with gaps in accuracy or logical sequence.', marks: 1.5 },
        { level: 1, description: 'Writes a limited response and needs substantial support.', marks: 0.75 },
      ]},
      { code: 'INDEPENDENT_WRITING', title: 'Independent writing', maximum: 3, descriptors: [
        { level: 4, description: 'Creates an original, coherent and well-sequenced text with appropriate language and expression.', marks: 3 },
        { level: 3, description: 'Creates a mostly coherent original text with minor language or sequencing errors.', marks: 2.25 },
        { level: 2, description: 'Creates a partly coherent text with limited originality or language accuracy.', marks: 1.5 },
        { level: 1, description: 'Has difficulty creating an organized text independently.', marks: 0.75 },
      ]},
    ],
    sourceLocation: { page: 8, section: 'Nepali Grades 4-5; reading and writing skill assessment, task allocation and marking scales (printed pages 8-9)' },
  },
];

const assessmentMethods = [
  {
    methodCode: 'CDC-G45-CLASS-PARTICIPATION-2083',
    sourceCode: 'CDC-STUDENT-ASSESSMENT-GUIDE-G4-5-2083',
    title: 'Class participation and attendance observation',
    titleNe: 'कक्षा सहभागिता तथा उपस्थिति अवलोकन',
    assessmentPurpose: 'formative', methodType: 'class_participation', grades: [4,5],
    description: 'Observe regular attendance, participation and engagement in classroom learning activities. Use evidence to identify support needs, not as a substitute for assessing learning outcomes.',
    implementationSteps: ['Observe participation during normal classroom activities.', 'Use outcome-aligned indicators or a checklist.', 'Record evidence and provide timely feedback.'],
    evidenceTypes: ['Attendance record', 'Class participation checklist', 'Teacher observation notes'],
    sourceLocation: { page: 6, section: 'Assessment methods and tools; class participation' },
  },
  {
    methodCode: 'CDC-G45-WRITTEN-ORAL-2083',
    sourceCode: 'CDC-STUDENT-ASSESSMENT-GUIDE-G4-5-2083',
    title: 'Short written and oral work',
    titleNe: 'छोटो लिखित तथा मौखिक कार्य',
    assessmentPurpose: 'formative', methodType: 'written_oral', grades: [4,5],
    description: 'Use discussion, oral questions, short written responses and brief informal achievement checks aligned to specific learning outcomes. Avoid long, high-pressure formal tests.',
    implementationSteps: ['Select a learning outcome to check.', 'Ask a short oral or written question or set a brief task.', 'Review the response and give corrective feedback.'],
    evidenceTypes: ['Short written response', 'Oral response record', 'Brief achievement-check result'],
    sourceLocation: { page: 6, section: 'Assessment methods and tools; written and oral work' },
  },
  {
    methodCode: 'CDC-G45-PROJECT-WORK-2083',
    sourceCode: 'CDC-STUDENT-ASSESSMENT-GUIDE-G4-5-2083',
    title: 'Project work linked to local and community contexts',
    titleNe: 'स्थानीय तथा सामुदायिक परिवेशसँग सम्बन्धित परियोजना कार्य',
    assessmentPurpose: 'formative', methodType: 'project', grades: [4,5],
    description: 'Assign projects matched to learner ability, grade level and curriculum outcomes. Projects may connect subject or interdisciplinary learning with home and community contexts and may involve inquiry, research, further study, data collection and analysis.',
    implementationSteps: ['Map the project to one or more curriculum learning outcomes.', 'Choose a relevant home or community context and a feasible scope.', 'Plan inquiry, research or data collection and analysis as appropriate.', 'Have learners present project progress or outputs in class.', 'Assess the project and record the outcome level and feedback.'],
    evidenceTypes: ['Project plan', 'Collected information or data', 'Analysis', 'Project artefact or report', 'Class presentation'],
    recordTemplate: { fields: ['subjectAreaOrUnit', 'learningOutcomesCovered', 'projectTitleOrDescription', 'achievementLevel1To4', 'teacherFeedback'] },
    sourceLocation: { page: 7, section: 'Project work and project record format' },
  },
  {
    methodCode: 'CDC-G45-PRACTICAL-WORK-2083',
    sourceCode: 'CDC-STUDENT-ASSESSMENT-GUIDE-G4-5-2083',
    title: 'Practical work applying theoretical learning',
    titleNe: 'सैद्धान्तिक सिकाइको प्रयोगात्मक कार्य',
    assessmentPurpose: 'formative', methodType: 'practical', grades: [4,5],
    description: 'Use practical tasks to translate theoretical knowledge into real-life application and develop skills and confidence. Tasks may be conducted inside or outside the classroom, aligned with curriculum learning outcomes and available local resources.',
    implementationSteps: ['Select a practical task aligned to a learning outcome.', 'Use locally available resources where possible.', 'Explain safe working practices and foreseeable hazards.', 'Observe task performance and provide feedback.', 'Record the practical task and achievement level.'],
    evidenceTypes: ['Practical performance', 'Completed product or task', 'Teacher observation', 'Practical record'],
    recordTemplate: { fields: ['subjectAreaOrUnit', 'learningOutcomesCovered', 'practicalTaskTitleOrDescription', 'achievementLevel1To4', 'teacherFeedback', 'safetyNotes'] },
    sourceLocation: { page: 7, section: 'Practical work and practical record format' },
  },
  {
    methodCode: 'CDC-G45-BEHAVIOUR-OBSERVATION-2083',
    sourceCode: 'CDC-STUDENT-ASSESSMENT-GUIDE-G4-5-2083',
    title: 'Observation of behaviour and application of learning',
    titleNe: 'व्यवहार तथा सिकाइको प्रयोग अवलोकन',
    assessmentPurpose: 'formative', methodType: 'behavior_observation', grades: [4,5],
    description: 'Observe whether learners apply what they have learned in behaviour and whether they can perform relevant tasks. Use observations to provide feedback.',
    implementationSteps: ['Identify observable behaviours linked to learning.', 'Observe learners in relevant classroom or real-life situations.', 'Record specific examples rather than unsupported impressions.', 'Provide constructive feedback and follow-up support.'],
    evidenceTypes: ['Dated observation notes', 'Outcome-linked behaviour checklist', 'Performance notes'],
    sourceLocation: { page: 8, section: 'Behaviour observation' },
  },
  {
    methodCode: 'CDC-G45-STUDENT-WORK-SHOWCASE-2083',
    sourceCode: 'CDC-STUDENT-ASSESSMENT-GUIDE-G4-5-2083',
    title: 'Demonstration and exhibition of student work',
    titleNe: 'विद्यार्थी कार्यको प्रदर्शन',
    assessmentPurpose: 'formative', methodType: 'performance_demonstration', grades: [4,5],
    description: 'Assess completed learner work through demonstration or exhibition, including creative outputs such as poems, essays, stories and drawings.',
    implementationSteps: ['Select work that demonstrates a stated learning outcome.', 'Ask the learner to demonstrate, explain or exhibit the work.', 'Assess the work and explanation against outcome-aligned criteria.', 'Record evidence and feedback.'],
    evidenceTypes: ['Creative work', 'Demonstration', 'Exhibition record', 'Teacher feedback'],
    sourceLocation: { page: 8, section: 'Student work demonstration' },
  },
  {
    methodCode: 'CDC-G45-ANECDOTAL-RECORD-2083',
    sourceCode: 'CDC-STUDENT-ASSESSMENT-GUIDE-G4-5-2083',
    title: 'Anecdotal record of significant learning events',
    titleNe: 'घटनावृत्त अभिलेख',
    assessmentPurpose: 'formative', methodType: 'anecdotal_record', grades: [4,5],
    description: 'Collect and interpret descriptions of significant learner behaviours and actions observed during learning. Use these records as evidence for assessment and support planning.',
    implementationSteps: ['Record a specific significant behaviour or learning event.', 'Include date and context.', 'Describe what was observed without unsupported judgement.', 'Interpret its relevance to learning and plan feedback or support.'],
    evidenceTypes: ['Dated anecdotal record', 'Teacher interpretation', 'Follow-up action'],
    recordTemplate: { fields: ['date', 'context', 'observedAction', 'learningOutcomeLink', 'interpretation', 'feedbackOrFollowUp'] },
    sourceLocation: { page: 8, section: 'Anecdotal record' },
  },
  {
    methodCode: 'CDC-G45-SELF-ASSESSMENT-2083',
    sourceCode: 'CDC-STUDENT-ASSESSMENT-GUIDE-G4-5-2083',
    title: 'Student self-assessment and reflection',
    titleNe: 'स्वमूल्याङ्कन तथा प्रतिबिम्बन',
    assessmentPurpose: 'formative', methodType: 'self_assessment', grades: [4,5],
    description: 'Enable learners to reflect on what they have learned, the quality of their work, their experiences and the improvements they need.',
    implementationSteps: ['Provide age-appropriate reflection prompts.', 'Ask learners to review their own learning evidence.', 'Record their reflection and improvement goals.', 'Use the reflection to plan learning support.'],
    evidenceTypes: ['Learner reflection', 'Self-assessment checklist', 'Improvement goal'],
    sourceLocation: { page: 8, section: 'Self and peer assessment' },
  },
  {
    methodCode: 'CDC-G45-PEER-ASSESSMENT-2083',
    sourceCode: 'CDC-STUDENT-ASSESSMENT-GUIDE-G4-5-2083',
    title: 'Peer assessment and collaborative feedback',
    titleNe: 'सहपाठी मूल्याङ्कन तथा सहकार्यात्मक पृष्ठपोषण',
    assessmentPurpose: 'formative', methodType: 'peer_assessment', grades: [4,5],
    description: 'Provide opportunities for learners to review one another’s work or collaborative tasks and exchange constructive feedback.',
    implementationSteps: ['Set respectful, age-appropriate feedback criteria.', 'Let learners review a peer or shared task.', 'Record feedback and learning reflections.', 'Support learners to use feedback for improvement.'],
    evidenceTypes: ['Peer feedback sheet', 'Group task review', 'Reflection note'],
    sourceLocation: { page: 8, section: 'Self and peer assessment' },
  },
  {
    methodCode: 'CDC-G45-PARENT-FEEDBACK-2083',
    sourceCode: 'CDC-STUDENT-ASSESSMENT-GUIDE-G4-5-2083',
    title: 'Parent feedback and periodic learning discussion',
    titleNe: 'अभिभावक प्रतिक्रिया तथा आवधिक सिकाइ छलफल',
    assessmentPurpose: 'formative', methodType: 'parent_feedback', grades: [4,5],
    description: 'Use parent or guardian feedback about learner performance, behaviour changes and learning progress. The guide recommends at least a quarterly discussion involving the parent, subject teacher and learner.',
    implementationSteps: ['Collect relevant parent feedback.', 'Discuss learning progress with the learner and parent.', 'Agree on practical improvement or support actions.', 'Record the discussion and follow-up.'],
    evidenceTypes: ['Parent feedback', 'Quarterly discussion record', 'Agreed support plan'],
    recordTemplate: { fields: ['discussionDate', 'participants', 'learningProgress', 'parentFeedback', 'agreedActions', 'followUpDate'] },
    sourceLocation: { page: 8, section: 'Parent feedback' },
  },
  {
    methodCode: 'CDC-G45-PORTFOLIO-2083',
    sourceCode: 'CDC-STUDENT-ASSESSMENT-GUIDE-G4-5-2083',
    title: 'Individual student learning portfolio',
    titleNe: 'विद्यार्थीको व्यक्तिगत सिकाइ कार्यसञ्चयिका',
    assessmentPurpose: 'both', methodType: 'portfolio', grades: [4,5],
    description: 'Maintain a chronological, representative collection of learner work and evidence. The guide suggests selecting around one to three representative items from each subject area or unit rather than including every piece of work, and continuing the Grade 4 portfolio into Grade 5.',
    implementationSteps: ['Collect representative classwork, projects, creative work and assessment evidence.', 'Organize entries chronologically and by subject area or unit.', 'Include a contents list and dates.', 'Use the portfolio to monitor progress, plan support and communicate with families.', 'Transfer the portfolio when the learner changes teacher and continue it across Grades 4 and 5.'],
    evidenceTypes: ['Dated student work samples', 'Project and practical evidence', 'Assessment records', 'Reflection notes', 'Portfolio contents list'],
    recordTemplate: { fields: ['date', 'subjectAreaOrUnit', 'evidenceType', 'learningOutcome', 'achievementLevel', 'studentReflection', 'teacherFeedback'] },
    sourceLocation: { page: 13, section: 'Student portfolio purpose and use' },
  },

  {
    methodCode: 'CDC-G13-CONTINUOUS-FORMATIVE-ASSESSMENT-2076',
    sourceCode: 'CDC-STUDENT-ASSESSMENT-GUIDE-G1-3-2076',
    title: 'Continuous classroom-based formative assessment',
    titleNe: 'निरन्तर कक्षाकोठामा आधारित निर्माणात्मक मूल्याङ्कन',
    assessmentPurpose: 'formative', methodType: 'continuous_formative_assessment', grades: [1,2,3],
    description: 'Assessment is integrated with teaching and learning and carried out continuously during classroom activities. Use evidence to identify each learner’s current learning status, provide feedback and plan support rather than relying on periodic formal examinations as the main driver of assessment.',
    implementationSteps: ['Identify the expected learning outcomes and their indicators.', 'Plan suitable assessment methods and tools alongside the teaching-learning activities.', 'Observe and assess learners regularly during classroom activities.', 'Provide corrective/formative learning support for outcomes not yet achieved.', 'Reassess after support and record progress by subject area and learning outcome.'],
    evidenceTypes: ['Dated classroom observation', 'Oral and written task evidence', 'Learning-outcome assessment record', 'Feedback and remedial-support record'],
    sourceLocation: { page: 6, section: 'Assessment for learning; introduction and formative assessment' },
  },
  {
    methodCode: 'CDC-G13-THEME-RA-AARC-2076',
    sourceCode: 'CDC-STUDENT-ASSESSMENT-GUIDE-G1-3-2076',
    title: 'Theme-wise Regular Assessment and Assessment After Remedial Class',
    titleNe: 'विषयवस्तु/थिम समाप्तिपछिको नियमित मूल्याङ्कन तथा उपचारात्मक कक्षापछिको मूल्याङ्कन',
    assessmentPurpose: 'formative', methodType: 'theme_assessment_ra_aarc', grades: [1,2,3],
    description: 'Assess each learner on completion of a theme using the same learning-outcome record. Record Regular Assessment (RA) immediately after the theme and Assessment After Remedial Class (AARC) after remedial support. Record the date and 1-4 rating for each assessed learning outcome in both stages.',
    implementationSteps: ['Complete the planned theme and identify the learning outcomes achieved or not yet achieved.', 'Conduct and date the Regular Assessment (RA).', 'Provide remedial learning activities for outcomes rated 1 or 2.', 'Conduct and date the Assessment After Remedial Class (AARC) using the same outcome record.', 'Retain both ratings to show progress and determine whether further support is needed.'],
    evidenceTypes: ['Theme-wise learning-outcome record', 'RA rating and date', 'Remedial learning record', 'AARC rating and date'],
    recordTemplate: { fields: ['grade', 'subject', 'theme', 'learningOutcomeIndicator', 'regularAssessmentDate', 'regularAssessmentRating1To4', 'remedialSupportProvided', 'aarcDate', 'aarcRating1To4', 'teacherRemarks'] },
    sourceLocation: { page: 7, section: 'Student Assessment in English; theme-wise RA and AARC procedure' },
  },
  {
    methodCode: 'CDC-G13-ORAL-WRITTEN-OBSERVATION-2076',
    sourceCode: 'CDC-STUDENT-ASSESSMENT-GUIDE-G1-3-2076',
    title: 'Oral task, written task and observation',
    titleNe: 'मौखिक कार्य, लिखित कार्य तथा अवलोकन',
    assessmentPurpose: 'formative', methodType: 'oral_written_observation', grades: [1,2,3],
    description: 'The guide identifies oral tasks, written tasks and observation as the major ways of assessing learners. Select individual, pair or whole-group task arrangements according to the nature of the task and the learning outcome.',
    implementationSteps: ['Select an assessment task aligned to the learning outcome.', 'Choose oral, written or observation-based evidence appropriate to the task.', 'Decide whether the task is completed individually, in pairs or as a whole group.', 'Record the learner’s outcome rating and assessment date in the designated form.'],
    evidenceTypes: ['Oral response or performance', 'Written task or work sample', 'Teacher observation record'],
    sourceLocation: { page: 7, section: 'Major ways of assessment' },
  },
  {
    methodCode: 'CDC-G48-PARTICIPATION-2080',
    sourceCode: 'CDC-INTERNAL-ASSESSMENT-BASIC-4-8-2080',
    title: 'Attendance and learning participation assessment',
    titleNe: 'उपस्थिति तथा सिकाइ सहभागिता मूल्याङ्कन',
    assessmentPurpose: 'formative', methodType: 'participation', grades: [4,5,6,7,8],
    description: 'Record attendance and active participation in learning activities. The Grades 4-8 standard allocates 4 of the 50 internal marks to these two dimensions, with 2 marks for attendance and 2 for learning participation.',
    implementationSteps: ['Maintain an attendance record for the assessment period.', 'Observe participation, curiosity, interaction and completion of classroom or group tasks.', 'Apply the published indicators consistently.', 'Record evidence and use it to guide learner support.'],
    evidenceTypes: ['Attendance register', 'Dated participation checklist', 'Teacher observation notes'],
    sourceLocation: { page: 3, section: 'Internal assessment allocation; participation' },
  },
  {
    methodCode: 'CDC-G48-PROJECT-PRACTICAL-2080',
    sourceCode: 'CDC-INTERNAL-ASSESSMENT-BASIC-4-8-2080',
    title: 'Curriculum-unit project and practical work assessment',
    titleNe: 'पाठ्यक्रम एकाइमा आधारित परियोजना तथा प्रयोगात्मक कार्य मूल्याङ्कन',
    assessmentPurpose: 'formative', methodType: 'project_practical', grades: [4,5,6,7,8],
    description: 'Assess practical and project work as part of the teaching-learning process. The general Grades 4-8 allocation reserves 36 internal marks for these activities, but the subject-specific split and rubrics must be followed rather than applying one generic rubric to every subject.',
    implementationSteps: ['Select practical or project tasks from the taught curriculum units.', 'Explain the task, expected output, process and relevant safety requirements.', 'Observe the learner’s execution, creativity, presentation, collaboration and record keeping as applicable to the subject rubric.', 'Retain evidence and record marks by unit and assessment period.', 'Provide feedback and remedial learning support.'],
    evidenceTypes: ['Practical performance record', 'Project artefact or report', 'Observation checklist or rubric', 'Presentation record', 'Learner work portfolio'],
    recordTemplate: { fields: ['grade', 'subjectCode', 'curriculumUnit', 'taskType', 'taskTitle', 'criteriaApplied', 'marksObtained', 'maximumMarks', 'evidenceReference', 'teacherFeedback'] },
    sourceLocation: { page: 3, section: 'Internal assessment allocation; practical/creative and project work' },
  },
  {
    methodCode: 'CDC-G48-QUARTERLY-ASSESSMENT-2080',
    sourceCode: 'CDC-INTERNAL-ASSESSMENT-BASIC-4-8-2080',
    title: 'Quarterly cognitive achievement assessment',
    titleNe: 'त्रैमासिक संज्ञानात्मक उपलब्धि मूल्याङ्कन',
    assessmentPurpose: 'both', methodType: 'quarterly_assessment', grades: [4,5,6,7,8],
    description: 'Use quarterly examinations to check cognitive learning outcomes for the units taught during the specified period. The general standard allocates 10 internal marks to quarterly examinations; subject-specific instructions determine the paper, conversion and recording rules.',
    implementationSteps: ['Prepare questions using the applicable subject specification table and only the units taught in the assessment period.', 'Conduct the quarterly assessment.', 'Convert the raw result to the prescribed 10-mark component.', 'Record the result and provide feedback or remedial support.'],
    evidenceTypes: ['Question paper and specification table', 'Marked answer script', 'Converted quarterly assessment score', 'Feedback or remedial record'],
    sourceLocation: { page: 3, section: 'Internal assessment allocation; quarterly examination' },
  },
  {
    methodCode: 'CDC-G48-LEARNING-PORTFOLIO-2080',
    sourceCode: 'CDC-INTERNAL-ASSESSMENT-BASIC-4-8-2080',
    title: 'Portfolio of formative assessment evidence',
    titleNe: 'निर्माणात्मक मूल्याङ्कन प्रमाणको कार्यसञ्चयिका',
    assessmentPurpose: 'formative', methodType: 'portfolio', grades: [4,5,6,7,8],
    description: 'Maintain organized evidence of learners’ ongoing performance, including practical and project work, records and assessment results. Portfolio evidence supports transparent, continuous assessment and feedback.',
    implementationSteps: ['Collect dated evidence from classroom, project and practical activities.', 'Organize evidence by subject and curriculum unit.', 'Record the criteria and marks or feedback associated with each item.', 'Review the portfolio to identify progress and learning needs.'],
    evidenceTypes: ['Dated learner work', 'Project and practical records', 'Assessment rubrics and checklists', 'Quarterly assessment records', 'Teacher feedback'],
    recordTemplate: { fields: ['date', 'subjectCode', 'unitTitle', 'evidenceType', 'assessmentMethod', 'criteria', 'result', 'feedback', 'followUpAction'] },
    sourceLocation: { page: 3, section: 'Formative assessment record and student portfolio' },
  },
];


const learningOutcomeRows: Array<[number, string, string, string[]]> = [
  [
    1,
    "Alphabet",
    "listening",
    [
      "Imitate, identify and discriminate sounds.",
      "Identify words that have the same initial, medial or final sound.",
      "Blend individual sounds in simple one-syllable words. (e.g. /s/ /i/ /t/ sit)",
      "Recognize, identify and produce rhyming words. (e.g. cat bat, sat)",
      "Link an initial sound to a picture of an object that begins with that sound (e.g. Show a picture of a book and identify the initial sound /b/).",
      "Name a printed letter that matches with a sound (e.g. the teacher says /t/ and the student points to the /t/ letter).",
      "Match spoken words to printed words (e.g. the teacher pronounces /pin/, and the student selects pin from a set of three-word cards).",
      "Recognize and comprehend words and simple expressions.",
      "Respond to the audio or the teacher non-verbally and verbally."
    ]
  ],
  [
    1,
    "Alphabet",
    "speaking",
    [
      "Imitate and produce sounds and words.",
      "Blend the initial sounds with other sounds, i.e. onset with rime. (e.g. c+at).",
      "Pronounce grade appropriate words correctly.",
      "Ask and answer short, simple questions.",
      "Sing or recite a song/chant by listening to the teacher or an audio."
    ]
  ],
  [
    1,
    "Alphabet",
    "reading",
    [
      "Read small and capital letters.",
      "Put sounds together to read words and sentences.",
      "Recognize and read familiar words accompanied by visuals.",
      "Perform rhymes and chants with appropriate rhyme and rhythm.",
      "Understand the meaning of grade appropriate words."
    ]
  ],
  [
    1,
    "Alphabet",
    "writing",
    [
      "Hold pencil correctly to gain control to draw lines, curves, circles, etc.",
      "Develop hand-eye coordination through drawing lines and patterns.",
      "Trace the letters and write them.",
      "Form lower- and upper-case letters of regular size and shape.",
      "Demonstrate good handwriting skills."
    ]
  ],
  [
    2,
    "Me and My Family",
    "listening",
    [
      "Identify and discriminate sounds.",
      "Identify words that have the same initial, medial or final sound.",
      "Recognize, identify and produce rhyming words. (e.g. cow now)",
      "Identify individual sounds in words.",
      "Comprehend words and simple expressions.",
      "Respond to the audio or the teacher verbally and non-verbally.",
      "Identify key information from a short speech or conversation.",
      "Follow the message in short simple conversations.",
      "Perform a variety of listening comprehension tasks."
    ]
  ],
  [
    2,
    "Me and My Family",
    "speaking",
    [
      "Decode phonetically regular and irregular words using letter sound knowledge, e.g. rat, too, blank, house, have, said, where, etc.",
      "Produce words, phrases, simple sentences with intelligible pronunciation.",
      "Participate in short conversation with teachers and friends using simple English.",
      "Ask and answer short, simple questions.",
      "Sing or recite a song/chant by listening to the teacher or an audio."
    ]
  ],
  [
    2,
    "Me and My Family",
    "reading",
    [
      "Put sounds together to read words and sentences.",
      "Recognize and read words with the help of the visuals.",
      "Understand the meaning of grade appropriate words.",
      "Perform rhymes and chants with appropriate rhyme and rhythm.",
      "Read sentences and short paragraphs correctly.",
      "Retrieve specific information (names, number, etc) from reading texts.",
      "Decode words correctly which have consonant digraphs in initial positions (th, sh, ch, wh), vowel digraphs (oo, ee, ea, oa, aw, ai, ay), initial consonant blends (sw, sn, sk, bl, br, ch, cl, cr, dr, fl, gl, ph, pl, pr, sh, sl, sm, sp, st, th, tr, tw, wh, qu), and final consonant blends (nd, nk, nt, mp)."
    ]
  ],
  [
    2,
    "Me and My Family",
    "writing",
    [
      "Write words in correct order to form simple sentences.",
      "Write dictated words, phrases and sentences.",
      "Use capital letters, full stops and question marks correctly.",
      "Give basic personal information in writing (e.g. name, address, age, nationality, family information, etc.).",
      "Use correct spelling of words.",
      "Connect sentences using simple coordinators (e.g. 'and' and 'but').",
      "Demonstrate good handwriting skills."
    ]
  ],
  [
    3,
    "Me and My Family",
    "listening",
    [
      "Recognize, identify and produce rhyming words. e.g. near here.",
      "Listen and respond to a wide variety of spoken stimuli (words, sentences, questions, instructions, etc.) both verbally and non-verbally.",
      "Follow the message in short simple conversations.",
      "Identify key information from a short speech or conversation.",
      "Find out specific information (names, dates, time, etc) from different kinds of simple spoken language.",
      "Perform a variety of listening comprehension tasks.",
      "Listen and comprehend a range of songs and stories with a variety of visual clues."
    ]
  ],
  [
    3,
    "Me and My Family",
    "speaking",
    [
      "Produce words, phrases, simple sentences with intelligible pronunciation.",
      "Participate in short conversations.",
      "Sing or recite a song/chant by listening to the teacher or an audio."
    ]
  ],
  [
    3,
    "Me and My Family",
    "reading",
    [
      "Recognise silent letters, e.g. e (home), b (comb), k (knee), gh (right), w (write), t (often), l (walk), etc.",
      "Read multi-syllabic words composed of roots, prefixes, and suffixes.",
      "Read common abbreviations (e.g., Dr., Mr., AM, and PM).",
      "Perform rhymes and chants with appropriate rhyme and rhythm.",
      "Read short texts silently and retrieve specific information (name, number, etc.).",
      "Guess the meaning of unfamiliar words from contexts.",
      "Consult dictionary to find out the meaning of words.",
      "Retrieve required information from para-orthographic texts such as charts, tables, graphs and maps.",
      "Read poems and short stories for pleasure."
    ]
  ],
  [
    3,
    "Me and My Family",
    "writing",
    [
      "Use capital letters, full stops and question marks correctly.",
      "Connect sentences using simple coordinators (e.g. and, but, because).",
      "Write in a simple paragraph about oneself, people, places and things.",
      "Use correct spelling of words.",
      "Use present (with/without -s/es) and regular past (-ed) forms of verbs.",
      "Use words in meaningful sentences.",
      "Demonstrate good handwriting skills."
    ]
  ]
];

const additionalGradeOneEnglishRows: Array<[number, string, string, string[]]> = [
  [
    1,
    "Me and my family",
    "listening",
    [
      "Imitate, identify and discriminate sounds.",
      "Blend individual sounds in simple one-syllable words. (e.g. /s/ /i/ /t/ →sit)",
      "Respond to the audio or the teacher non-verbally and verbally.",
      "Perform different kinds of listening tasks (e.g. drawing, matching, etc.)."
    ]
  ],
  [
    1,
    "Me and my family",
    "speaking",
    [
      "Imitate and produce sounds and words.",
      "Pronounce grade appropriate words correctly.",
      "Give basic personal information about themselves (e.g. name, address, family, nationality) using short words and phrases.",
      "Ask and answer short, simple questions.",
      "Sing or recite a song/chant by listening to the teacher or an audio."
    ]
  ],
  [
    1,
    "Me and my family",
    "reading",
    [
      "Put sounds together to read words and sentences.",
      "Recognize and read familiar words accompanied by visuals.",
      "Perform rhymes and chants with appropriate rhyme and rhythm.",
      "Understand the meaning of grade appropriate words.",
      "Read words, simple sentences and short paragraphs correctly."
    ]
  ],
  [
    1,
    "Me and my family",
    "writing",
    [
      "Hold pencil correctly to gain control to draw lines, curves, circles, etc.",
      "Develop hand-eye coordination through drawing lines and patterns.",
      "Trace the letters and write them.",
      "Demonstrate good handwriting skills."
    ]
  ],
  [
    1,
    "My Daily Life",
    "listening",
    [
      "Recognize, identify and produce rhyming words. (e.g. cat →bat, sat)",
      "Match spoken words to printed words (e.g. the teacher pronounces /pin/, and the student selects pin from a set of three-word cards).",
      "Recognize and comprehend words and simple expressions.",
      "Respond to the audio or the teacher non-verbally and verbally.",
      "Perform different kinds of listening tasks (e.g. drawing, matching, etc.)."
    ]
  ],
  [
    1,
    "My Daily Life",
    "speaking",
    [
      "Imitate and produce sounds and words.",
      "Pronounce grade appropriate words correctly.",
      "Ask and answer short, simple questions.",
      "Sing or recite a song/chant by listening to the teacher or an audio."
    ]
  ],
  [
    1,
    "My Daily Life",
    "reading",
    [
      "Put sounds together to read words and sentences.",
      "Recognize and read familiar words accompanied by visuals.",
      "Perform rhymes and chants with appropriate rhyme and rhythm.",
      "Understand the meaning of grade appropriate words.",
      "Read words, simple sentences and short paragraphs correctly."
    ]
  ],
  [
    1,
    "My Daily Life",
    "writing",
    [
      "Use correct spelling of the words.",
      "Write simple phrases and sentences independently.",
      "Demonstrate good handwriting skills."
    ]
  ],
  [
    1,
    "Our School",
    "listening",
    [
      "Recognize and comprehend words and simple expressions.",
      "Respond to the audio or the teacher non-verbally and verbally.",
      "Respond to simple commands and questions.",
      "Perform different kinds of listening tasks (e.g. drawing, matching, etc.)."
    ]
  ],
  [
    1,
    "Our School",
    "speaking",
    [
      "Imitate and produce sounds and words.",
      "Pronounce grade appropriate words correctly.",
      "Ask and answer short, simple questions.",
      "Sing or recite a song/chant by listening to the teacher or an audio."
    ]
  ],
  [
    1,
    "Our School",
    "reading",
    [
      "Put sounds together to read words and sentences.",
      "Recognize and read familiar words accompanied by visuals.",
      "Perform rhymes and chants with appropriate rhyme and rhythm.",
      "Understand the meaning of grade appropriate words.",
      "Read words, simple sentences and short paragraphs correctly.",
      "Retrieve specific information from simple sentences."
    ]
  ],
  [
    1,
    "Our School",
    "writing",
    [
      "Write letters and words in a straight line from left to right with regular spacing between words.",
      "Copy letters and highly frequent familiar words and phrases correctly and reproduce them.",
      "Combine and recombine different letters to form words, and put the words in correct order to form simple sentences.",
      "Use correct spelling of the words.",
      "Write simple phrases and sentences independently.",
      "Give basic personal information in writing (e.g. name, address, age, nationality).",
      "Demonstrate good handwriting skills."
    ]
  ],
  [
    1,
    "Our Environment",
    "listening",
    [
      "Match spoken words to printed words (e.g. the teacher pronounces /pin/, and the student selects pin from a set of three-word cards).",
      "Recognize and comprehend words and simple expressions.",
      "Respond to the audio or the teacher non-verbally and verbally.",
      "Perform different kinds of listening tasks (e.g. drawing, matching, etc.)."
    ]
  ],
  [
    1,
    "Our Environment",
    "speaking",
    [
      "Pronounce grade appropriate words correctly.",
      "Ask and answer short, simple questions.",
      "Sing or recite a song/chant by listening to the teacher or an audio.",
      "Name people, objects and places and describe them with adjectives."
    ]
  ],
  [
    1,
    "Our Environment",
    "reading",
    [
      "Put sounds together to read words and sentences.",
      "Recognize and read familiar words accompanied by visuals.",
      "Perform rhymes and chants with appropriate rhyme and rhythm.",
      "Understand the meaning of grade appropriate words.",
      "Read words, simple sentences and short paragraphs correctly.",
      "Retrieve specific information from simple sentences.",
      "Do different kinds of comprehension tasks (answering verbally, matching, action, etc.)."
    ]
  ],
  [
    1,
    "Our Environment",
    "writing",
    [
      "Write letters and words in a straight line from left to right with regular spacing between words.",
      "Copy letters and highly frequent familiar words and phrases correctly and reproduce them.",
      "Combine and recombine different letters to form words, and put the words in correct order to form simple sentences.",
      "Use correct spelling of the words.",
      "Write simple phrases and sentences independently.",
      "Demonstrate good handwriting skills."
    ]
  ],
  [
    1,
    "My Belongings",
    "listening",
    [
      "Match spoken words to printed words (e.g. the teacher pronounces /pin/, and the student selects pin from a set of three-word cards).",
      "Recognize and comprehend words and simple expressions.",
      "Respond to the audio or the teacher non-verbally and verbally.",
      "Respond to simple commands and questions.",
      "Perform different kinds of listening tasks (e.g. drawing, matching, etc.)."
    ]
  ],
  [
    1,
    "My Belongings",
    "speaking",
    [
      "Pronounce grade appropriate words correctly.",
      "Ask and answer short, simple questions.",
      "Sing or recite a song/chant by listening to the teacher or an audio.",
      "Name people, objects and places and describe them with adjectives."
    ]
  ],
  [
    1,
    "My Belongings",
    "reading",
    [
      "Recognize and read familiar words accompanied by visuals.",
      "Perform rhymes and chants with appropriate rhyme and rhythm.",
      "Understand the meaning of grade appropriate words.",
      "Read words, simple sentences and short paragraphs correctly.",
      "Retrieve specific information from simple sentences.",
      "Do different kinds of comprehension tasks (answering verbally, matching, action, etc.)."
    ]
  ],
  [
    1,
    "My Belongings",
    "writing",
    [
      "Write letters and words in a straight line from left to right with regular spacing between words.",
      "Copy letters and highly frequent familiar words and phrases correctly and reproduce them.",
      "Combine and recombine different letters to form words, and put the words in correct order to form simple sentences.",
      "Use correct spelling of the words.",
      "Write simple phrases and sentences independently.",
      "Demonstrate good handwriting skills."
    ]
  ],
  [
    1,
    "Our Culture",
    "listening",
    [
      "Match spoken words to printed words (e.g. the teacher pronounces /pin/, and the student selects pin from a set of three-word cards).",
      "Recognize and comprehend words and simple expressions.",
      "Respond to the audio or the teacher non-verbally and verbally.",
      "Respond to simple commands and questions.",
      "Perform different kinds of listening tasks (e.g. drawing, matching, etc.)."
    ]
  ],
  [
    1,
    "Our Culture",
    "speaking",
    [
      "Pronounce grade appropriate words correctly.",
      "Give basic personal information about themselves (e.g. name, address, family, nationality) using short words and phrases.",
      "Ask and answer short, simple questions.",
      "Sing or recite a song/chant by listening to the teacher or an audio."
    ]
  ],
  [
    1,
    "Our Culture",
    "reading",
    [
      "Recognize and read familiar words accompanied by visuals.",
      "Perform rhymes and chants with appropriate rhyme and rhythm.",
      "Understand the meaning of grade appropriate words.",
      "Read words, simple sentences and short paragraphs correctly.",
      "Retrieve specific information from simple sentences.",
      "Do different kinds of comprehension tasks (answering verbally, matching, action, etc.)."
    ]
  ],
  [
    1,
    "Our Culture",
    "writing",
    [
      "Write letters and words in a straight line from left to right with regular spacing between words.",
      "Copy letters and highly frequent familiar words and phrases correctly and reproduce them.",
      "Combine and recombine different letters to form words, and put the words in correct order to form simple sentences.",
      "Use correct spelling of the words.",
      "Write simple phrases and sentences independently.",
      "Give basic personal information in writing (e.g. name, address, age, nationality).",
      "Demonstrate good handwriting skills."
    ]
  ],
  [
    1,
    "Communication Technology and Market",
    "listening",
    [
      "Match spoken words to printed words (e.g. the teacher pronounces /pin/, and the student selects pin from a set of three-word cards).",
      "Recognize and comprehend words and simple expressions.",
      "Respond to the audio or the teacher non-verbally and verbally.",
      "Respond to simple commands and questions.",
      "Perform different kinds of listening tasks (e.g. drawing, matching, etc.)."
    ]
  ],
  [
    1,
    "Communication Technology and Market",
    "speaking",
    [
      "Pronounce grade appropriate words correctly.",
      "Give basic personal information about themselves (e.g. name, address, family, nationality) using short words and phrases.",
      "Ask and answer short, simple questions.",
      "Sing or recite a song/chant by listening to the teacher or an audio."
    ]
  ],
  [
    1,
    "Communication Technology and Market",
    "reading",
    [
      "Recognize and read familiar words accompanied by visuals.",
      "Perform rhymes and chants with appropriate rhyme and rhythm.",
      "Understand the meaning of grade appropriate words.",
      "Read words, simple sentences and short paragraphs correctly.",
      "Retrieve specific information from simple sentences.",
      "Do different kinds of comprehension tasks (answering verbally, matching, action, etc.)."
    ]
  ],
  [
    1,
    "Communication Technology and Market",
    "writing",
    [
      "Write letters and words in a straight line from left to right with regular spacing between words.",
      "Copy letters and highly frequent familiar words and phrases correctly and reproduce them.",
      "Combine and recombine different letters to form words, and put the words in correct order to form simple sentences.",
      "Use correct spelling of the words.",
      "Write simple phrases and sentences independently.",
      "Demonstrate good handwriting skills."
    ]
  ],
  [
    1,
    "Fruits and Vegetables",
    "listening",
    [
      "Match spoken words to printed words (e.g. the teacher pronounces /pin/, and the student selects pin from a set of three-word cards).",
      "Recognize and comprehend words and simple expressions.",
      "Respond to the audio or the teacher non-verbally and verbally.",
      "Perform different kinds of listening tasks (e.g. drawing, matching, etc.)."
    ]
  ],
  [
    1,
    "Fruits and Vegetables",
    "speaking",
    [
      "Pronounce grade appropriate words correctly.",
      "Ask and answer short, simple questions.",
      "Sing or recite a song/chant by listening to the teacher or an audio.",
      "Name people, objects and places and describe them with adjectives."
    ]
  ],
  [
    1,
    "Fruits and Vegetables",
    "reading",
    [
      "Recognize and read familiar words accompanied by visuals.",
      "Perform rhymes and chants with appropriate rhyme and rhythm.",
      "Understand the meaning of grade appropriate words.",
      "Read words, simple sentences and short paragraphs correctly.",
      "Retrieve specific information from simple sentences.",
      "Do different kinds of comprehension tasks (answering verbally, matching, action, etc.)."
    ]
  ],
  [
    1,
    "Fruits and Vegetables",
    "writing",
    [
      "Write letters and words in a straight line from left to right with regular spacing between words.",
      "Copy letters and highly frequent familiar words and phrases correctly and reproduce them.",
      "Combine and recombine different letters to form words, and put the words in correct order to form simple sentences.",
      "Use correct spelling of the words.",
      "Write simple phrases and sentences independently.",
      "Demonstrate good handwriting skills."
    ]
  ],
  [
    1,
    "Hobbies and Interests",
    "listening",
    [
      "Recognize and comprehend words and simple expressions.",
      "Respond to the audio or the teacher non-verbally and verbally.",
      "Perform different kinds of listening tasks (e.g. drawing, matching, etc.)."
    ]
  ],
  [
    1,
    "Hobbies and Interests",
    "speaking",
    [
      "Pronounce grade appropriate words correctly.",
      "Ask and answer short, simple questions.",
      "Sing or recite a song/chant by listening to the teacher or an audio."
    ]
  ],
  [
    1,
    "Hobbies and Interests",
    "reading",
    [
      "Recognize and read familiar words accompanied by visuals.",
      "Perform rhymes and chants with appropriate rhyme and rhythm.",
      "Understand the meaning of grade appropriate words.",
      "Read words, simple sentences and short paragraphs correctly.",
      "Retrieve specific information from simple sentences.",
      "Do different kinds of comprehension tasks (answering verbally, matching, action, etc.)."
    ]
  ],
  [
    1,
    "Hobbies and Interests",
    "writing",
    [
      "Write letters and words in a straight line from left to right with regular spacing between words.",
      "Copy letters and highly frequent familiar words and phrases correctly and reproduce them.",
      "Combine and recombine different letters to form words, and put the words in correct order to form simple sentences.",
      "Use correct spelling of the words.",
      "Write simple phrases and sentences independently.",
      "Demonstrate good handwriting skills."
    ]
  ]
];
learningOutcomeRows.push(...additionalGradeOneEnglishRows);

const learningOutcomes = learningOutcomeRows.flatMap(([grade, themeTitle, skillArea, indicators]) =>
  indicators.map((indicator, index) => ({
    outcomeCode: `CDC-G${grade}-ENG-${themeTitle === 'Alphabet' ? 'ALPHABET' : themeTitle === 'Me and my family' ? 'FAMILY' : themeTitle.toUpperCase().replace(/[^A-Z0-9]+/g, '-')}-${skillArea.toUpperCase()}-${String(index + 1).padStart(3, '0')}`,
    sourceCode: 'CDC-STUDENT-ASSESSMENT-GUIDE-G1-3-2076',
    sourceVersion: '2076',
    grade,
    subjectCode: 'ENG',
    subjectName: 'English',
    themeTitle,
    skillArea,
    indicator,
    suggestedAssessmentTasks: skillArea === 'listening' ? ['Listening task', 'Oral task'] : skillArea === 'speaking' ? ['Oral task', 'Conversation'] : skillArea === 'reading' ? ['Reading task'] : ['Written task'],
    suggestedAssessmentTools: skillArea === 'listening' || skillArea === 'speaking' ? ['Observation', 'Oral questions'] : skillArea === 'reading' ? ['Reading material', 'Questions'] : ['Student work sample', 'Writing rubric'],
    sourceLocation: {
      pdfPage: grade === 1 ? 82 : grade === 2 ? 99 : 114,
      section: `Grade ${grade} English assessment form: ${themeTitle}`,
    },
  })),
);


const gradeFourFiveEnglishUnits = [
  {
    "grade": 4,
    "page": 48,
    "unit": "Greeting, Introducing and Leave Taking",
    "indicators": [
      [
        "L",
        "Recognise familiar words and basic phrases and expressions related to themselves."
      ],
      [
        "S",
        "Use appropriate phrases and sentences to introduce themselves."
      ],
      [
        "R",
        "Read exponents and sentences used for greeting, introducing and leave taking."
      ],
      [
        "R",
        "Read and extract specific information from a personal profile."
      ],
      [
        "W",
        "Write date, name, nationality, address, age and date of birth in a registration form."
      ],
      [
        "W",
        "Copy out short texts presented in standard printed format considering punctuation and capitalisation."
      ],
      [
        "W",
        "Write simple sentences describing a friend."
      ]
    ]
  },
  {
    "grade": 4,
    "page": 49,
    "unit": "Expression Possession",
    "indicators": [
      [
        "L",
        "Respond to rhymes and songs having simple structures and rhyming patterns."
      ],
      [
        "S",
        "Participate in a short and simple conversation for expressing possession."
      ],
      [
        "R",
        "Extract specific information about names and possession from short and simple texts."
      ],
      [
        "R",
        "Recite a short and simple poem and guess unfamiliar words."
      ],
      [
        "W",
        "Write a short simple thank you note or message to a friend."
      ]
    ]
  },
  {
    "grade": 4,
    "page": 50,
    "unit": "Asking for Information",
    "indicators": [
      [
        "L",
        "Listen and extract specific information from a short and simple conversation."
      ],
      [
        "S",
        "Ask and answer simple questions in areas of immediate needs."
      ],
      [
        "R",
        "Extract ideas from reading texts with visual support."
      ],
      [
        "W",
        "Write simple classroom rules and regulations."
      ]
    ]
  },
  {
    "grade": 4,
    "page": 51,
    "unit": "Requesting and Responding",
    "indicators": [
      [
        "L",
        "Recognise familiar expressions related to requesting and responding."
      ],
      [
        "S",
        "Participate in a conversation to request and respond."
      ],
      [
        "R",
        "Extract date, person, time and place from a personal letter."
      ],
      [
        "R",
        "Read and understand a short and simple story."
      ],
      [
        "W",
        "Write a short and simple letter to a friend."
      ]
    ]
  },
  {
    "grade": 4,
    "page": 52,
    "unit": "Expressing Quantity",
    "indicators": [
      [
        "L",
        "Extract specific information from a slow and carefully spoken conversation."
      ],
      [
        "S",
        "Use numbers, quantities, cost and time while speaking."
      ],
      [
        "R",
        "Extract specific information about number, quantity, cost and time from reading text."
      ],
      [
        "R",
        "Read and understand a short and simple story."
      ],
      [
        "W",
        "Prepare a shopping list."
      ]
    ]
  },
  {
    "grade": 4,
    "page": 53,
    "unit": "Making Comparison",
    "indicators": [
      [
        "L",
        "Understand and respond to a slow and carefully spoken audio related to comparison."
      ],
      [
        "S",
        "Use numbers, quantities, cost and time to make comparison."
      ],
      [
        "R",
        "Read, locate and pick up specific information from a short factual text."
      ],
      [
        "W",
        "Write a short and simple paragraph comparing people, places and things."
      ]
    ]
  },
  {
    "grade": 4,
    "page": 54,
    "unit": "Describing Location",
    "indicators": [
      [
        "L",
        "Get information about location of places and objects from a simple spoken description or conversation."
      ],
      [
        "S",
        "Give a simple description of location with the help of pictures."
      ],
      [
        "R",
        "Read a story and guess meanings of unfamiliar words from contexts."
      ],
      [
        "R",
        "Find specific information about location from a short and simple text."
      ],
      [
        "W",
        "Write a short and simple paragraph describing location of a person, place or thing."
      ]
    ]
  },
  {
    "grade": 4,
    "page": 55,
    "unit": "Stating Truth and Facts",
    "indicators": [
      [
        "L",
        "Identify specific information such as time, place, person and date from texts on familiar everyday topics."
      ],
      [
        "S",
        "Initiate and respond to simple statements to state truths and facts."
      ],
      [
        "R",
        "Read and find information from a short factual text."
      ],
      [
        "W",
        "Write a simple factual paragraph on a familiar topic."
      ]
    ]
  },
  {
    "grade": 4,
    "page": 56,
    "unit": "Giving Direction",
    "indicators": [
      [
        "L",
        "Follow short and simple directions."
      ],
      [
        "S",
        "Ask and answer simple questions in areas of immediate needs."
      ],
      [
        "R",
        "Read and follow short and simple written directions to get from one place to another."
      ],
      [
        "W",
        "Write a short letter or email giving directions."
      ]
    ]
  },
  {
    "grade": 4,
    "page": 57,
    "unit": "Narrating Past Events",
    "indicators": [
      [
        "L",
        "Listen to a description and respond appropriately."
      ],
      [
        "S",
        "Narrate or tell a short and simple story."
      ],
      [
        "R",
        "Use dictionary to look for meanings."
      ],
      [
        "R",
        "Read and understand a short simple story and biography."
      ],
      [
        "W",
        "Write a short and simple story using basic punctuation marks correctly."
      ]
    ]
  },
  {
    "grade": 4,
    "page": 58,
    "unit": "Giving Reasons",
    "indicators": [
      [
        "L",
        "Identify specific information such as time, place, person and date from a familiar everyday topic."
      ],
      [
        "S",
        "Communicate in a simple way that involves repetition and rephrasing."
      ],
      [
        "R",
        "Make simple inferences from reading materials."
      ],
      [
        "W",
        "Write a paragraph on a familiar topic linking words or sentences with basic connectors and, but, because."
      ]
    ]
  },
  {
    "grade": 4,
    "page": 59,
    "unit": "Describing People and Places",
    "indicators": [
      [
        "L",
        "Retrieve required information from a simple description about a person, place or object."
      ],
      [
        "S",
        "Give simple description of a person, place, object or picture."
      ],
      [
        "R",
        "Read and retrieve information from a short factual text."
      ],
      [
        "W",
        "Describe a person, place or thing in simple sentences using adjectives."
      ]
    ]
  },
  {
    "grade": 4,
    "page": 60,
    "unit": "Expressing Likes and Dislikes",
    "indicators": [
      [
        "L",
        "Recognise basic expressions that express likes and dislikes."
      ],
      [
        "S",
        "Participate in a short and simple conversation to express likes and dislikes."
      ],
      [
        "R",
        "Read and retrieve information from short factual text related to hobbies and interests."
      ],
      [
        "W",
        "Write a short and simple paragraph expressing likes and dislikes."
      ]
    ]
  },
  {
    "grade": 4,
    "page": 61,
    "unit": "Expressing Ability",
    "indicators": [
      [
        "L",
        "Extract specific information from audio text related to expressing ability."
      ],
      [
        "S",
        "Ask and answer simple questions about ability."
      ],
      [
        "R",
        "Retrieve required information from a short and simple text."
      ],
      [
        "W",
        "Write a short paragraph expressing ability using modal verbs."
      ]
    ]
  },
  {
    "grade": 4,
    "page": 62,
    "unit": "Agreeing and Disagreeing",
    "indicators": [
      [
        "L",
        "Recognise expressions related to agreeing and disagreeing."
      ],
      [
        "S",
        "Express agreement and disagreement using short and simple phrases."
      ],
      [
        "R",
        "Read and understand a short and simple poem."
      ],
      [
        "R",
        "Read and make simple inferences from a simple story."
      ],
      [
        "W",
        "Write a short paragraph expressing agreement and disagreement."
      ]
    ]
  },
  {
    "grade": 4,
    "page": 63,
    "unit": "Talking about Future Plan",
    "indicators": [
      [
        "L",
        "Respond to a slow and carefully articulated text."
      ],
      [
        "S",
        "Participate in a short and simple conversation about future plan."
      ],
      [
        "R",
        "Get ideas of the content of simple informational text."
      ],
      [
        "W",
        "Write a letter to a friend sharing planned activities for upcoming vacation."
      ]
    ]
  },
  {
    "grade": 5,
    "page": 64,
    "unit": "Introducing and Leave Taking",
    "indicators": [
      [
        "L",
        "Respond to simple questions in areas of immediate needs or on familiar topics."
      ],
      [
        "S",
        "Ask and answer questions to introduce oneself and other people."
      ],
      [
        "R",
        "Get ideas of simple informational text with visual support."
      ],
      [
        "R",
        "Recite a short and simple poem."
      ],
      [
        "W",
        "Copy out a short text considering capital letters and punctuation marks."
      ],
      [
        "W",
        "Write a simple paragraph about themselves."
      ],
      [
        "W",
        "Write a short and simple email giving introduction."
      ]
    ]
  },
  {
    "grade": 5,
    "page": 65,
    "unit": "Expressing Possession",
    "indicators": [
      [
        "L",
        "Listen and retrieve specific information from a short and simple conversation."
      ],
      [
        "S",
        "Ask and answer questions about each other's possessions."
      ],
      [
        "R",
        "Extract specific information about possession from a short simple text."
      ],
      [
        "R",
        "Recite a short and simple poem."
      ],
      [
        "R",
        "Guess the meaning of unfamiliar words from contexts."
      ],
      [
        "W",
        "Write a short and simple message expressing possession."
      ]
    ]
  },
  {
    "grade": 5,
    "page": 66,
    "unit": "Asking for Information",
    "indicators": [
      [
        "L",
        "Extract specific information from slow and carefully spoken English."
      ],
      [
        "S",
        "Use numbers, quantities, cost and time for asking information."
      ],
      [
        "R",
        "Read and extract information from short texts with pictures."
      ],
      [
        "R",
        "Get ideas of simple informational texts."
      ],
      [
        "W",
        "Write a simple letter."
      ]
    ]
  },
  {
    "grade": 5,
    "page": 67,
    "unit": "Requesting and Apologizing",
    "indicators": [
      [
        "L",
        "Extract specific information from slow and carefully spoken English."
      ],
      [
        "S",
        "Communicate simply using repetition, rephrasing and repair."
      ],
      [
        "R",
        "Read aloud with appropriate pauses, tempo, intonation, pronunciation and expression."
      ],
      [
        "R",
        "Read and extract information from a simple story and letter."
      ],
      [
        "W",
        "Write a request and apology letter to a friend."
      ],
      [
        "W",
        "Change declarative or assertive sentences into negative."
      ]
    ]
  },
  {
    "grade": 5,
    "page": 68,
    "unit": "Thanking and Congratulating",
    "indicators": [
      [
        "L",
        "Respond to simple questions on a familiar topic."
      ],
      [
        "S",
        "Participate in a simple conversation for congratulating and thanking."
      ],
      [
        "R",
        "Extract specific information from short and simple texts."
      ],
      [
        "W",
        "Write a message of congratulations using full stops, question marks or exclamation marks correctly."
      ]
    ]
  },
  {
    "grade": 5,
    "page": 69,
    "unit": "Expressing Quantity",
    "indicators": [
      [
        "L",
        "Extract specific information like numbers, quantities, cost and time."
      ],
      [
        "S",
        "Ask and respond to questions using quantifiers."
      ],
      [
        "R",
        "Extract required information like numbers, cost and quantities from a short and simple text."
      ],
      [
        "R",
        "Read and understand a simple poem."
      ],
      [
        "W",
        "Write a simple paragraph describing quantity of objects."
      ]
    ]
  },
  {
    "grade": 5,
    "page": 70,
    "unit": "Making Comparisons",
    "indicators": [
      [
        "L",
        "Extract specific information from a simple audio file related to comparison."
      ],
      [
        "S",
        "Ask and respond to questions using expressions of comparison."
      ],
      [
        "R",
        "Read and extract information from a short factual text."
      ],
      [
        "W",
        "Write a paragraph using comparative adjectives."
      ]
    ]
  },
  {
    "grade": 5,
    "page": 71,
    "unit": "Describing Location",
    "indicators": [
      [
        "L",
        "Understand and respond to simple spoken descriptions about people, places and objects."
      ],
      [
        "S",
        "Give simple description of people, places, objects, pictures and actions."
      ],
      [
        "R",
        "Extract specific information like location, size and status from a short and simple text."
      ],
      [
        "W",
        "Write simple paragraph describing people, places and things using prepositions of location."
      ]
    ]
  },
  {
    "grade": 5,
    "page": 72,
    "unit": "Stating Facts and Truths",
    "indicators": [
      [
        "L",
        "Extract factual information from an audio file."
      ],
      [
        "S",
        "Express simple facts using present simple tense."
      ],
      [
        "R",
        "Retrieve specific information from a short and simple factual text."
      ],
      [
        "R",
        "Read and understand a simple poem."
      ],
      [
        "W",
        "Write a fact-based paragraph describing people, places and animals using appropriate punctuation marks."
      ]
    ]
  },
  {
    "grade": 5,
    "page": 73,
    "unit": "Giving Instructions and Directions",
    "indicators": [
      [
        "L",
        "Follow short and simple instructions and directions."
      ],
      [
        "S",
        "Give simple instructions and directions and follow them."
      ],
      [
        "R",
        "Get ideas of text content with visual support."
      ],
      [
        "W",
        "Write a set of instructions and directions."
      ]
    ]
  },
  {
    "grade": 5,
    "page": 74,
    "unit": "Narrating Past Events",
    "indicators": [
      [
        "L",
        "Respond to a narrative containing an event."
      ],
      [
        "S",
        "Narrate a short and simple story and an event."
      ],
      [
        "R",
        "Read and understand a short and simple story."
      ],
      [
        "R",
        "Make simple inferences from stories and poems."
      ],
      [
        "W",
        "Write a short and creative story by ordering and completing information."
      ]
    ]
  },
  {
    "grade": 5,
    "page": 75,
    "unit": "Asking for and Giving Reasons",
    "indicators": [
      [
        "L",
        "Respond to a simple spoken description that gives reasons for something."
      ],
      [
        "S",
        "Give reasons in the given conditions."
      ],
      [
        "R",
        "Extract specific information from a short and simple text like a story and an email."
      ],
      [
        "W",
        "Write a short and simple email using connectives and, but, because and so."
      ]
    ]
  },
  {
    "grade": 5,
    "page": 76,
    "unit": "Describing People, Places and Things",
    "indicators": [
      [
        "L",
        "Get specific information from simple spoken descriptions about people, places and objects."
      ],
      [
        "S",
        "Describe people, places, objects, pictures and actions."
      ],
      [
        "R",
        "Read and extract specific information from a short descriptive text."
      ],
      [
        "R",
        "Make simple inferences from reading materials."
      ],
      [
        "W",
        "Write a short description on a person, place or thing."
      ]
    ]
  },
  {
    "grade": 5,
    "page": 77,
    "unit": "Expressing Likes and Dislikes",
    "indicators": [
      [
        "L",
        "Recognise expressions expressing likes and dislikes."
      ],
      [
        "S",
        "Participate in a short and simple conversation to express likes and dislikes."
      ],
      [
        "R",
        "Read a text to find specific information and make inferences."
      ],
      [
        "W",
        "Write short and simple sentences expressing likes and dislikes."
      ],
      [
        "W",
        "Compose a simple poem."
      ]
    ]
  },
  {
    "grade": 5,
    "page": 78,
    "unit": "Expressing Ability",
    "indicators": [
      [
        "L",
        "Extract specific information from audio text related to expressing ability."
      ],
      [
        "S",
        "Ask and answer simple questions about ability."
      ],
      [
        "R",
        "Extract required information from factual text."
      ],
      [
        "R",
        "Recite, read and understand a short and simple poem."
      ],
      [
        "W",
        "Write a short paragraph expressing ability."
      ]
    ]
  },
  {
    "grade": 5,
    "page": 79,
    "unit": "Agreeing and Disagreeing",
    "indicators": [
      [
        "L",
        "Understand and respond to a slow and carefully spoken audio text."
      ],
      [
        "S",
        "Ask and answer questions expressing agreement and disagreement."
      ],
      [
        "R",
        "Read, understand and respond to a simple reading text."
      ],
      [
        "W",
        "Write a paragraph expressing argument."
      ]
    ]
  },
  {
    "grade": 5,
    "page": 80,
    "unit": "Talking about Future Plans",
    "indicators": [
      [
        "L",
        "Respond to rhymes and songs having simple structures and rhyming patterns."
      ],
      [
        "S",
        "Ask and answer simple questions to talk about future plans."
      ],
      [
        "R",
        "Read the text with acceptable pronunciation at an appropriate speed."
      ],
      [
        "R",
        "Read the text and do comprehension tasks."
      ],
      [
        "W",
        "Write a letter or message to a friend expressing future plans."
      ]
    ]
  }
];
const gradeFourFiveEnglishLearningOutcomes = gradeFourFiveEnglishUnits.flatMap((unit) => unit.indicators.map(([skillArea, indicator], index) => ({
  outcomeCode: 'CDC-G' + unit.grade + '-ENG-' + String(unit.page).padStart(3, '0') + '-' + String(index + 1).padStart(2, '0'),
  sourceCode: 'CDC-STUDENT-ASSESSMENT-GUIDE-G4-5-2083', sourceVersion: '2083', grade: unit.grade,
  subjectCode: 'ENG', subjectName: 'English', themeTitle: unit.unit, skillArea, indicator,
  suggestedAssessmentTasks: skillArea === 'listening' ? ['Listening task', 'Oral response'] : skillArea === 'speaking' ? ['Conversation', 'Oral presentation'] : skillArea === 'reading' ? ['Reading task', 'Comprehension'] : ['Written task', 'Writing sample'],
  suggestedAssessmentTools: skillArea === 'listening' || skillArea === 'speaking' ? ['Observation checklist', 'Oral questions'] : skillArea === 'reading' ? ['Reading record', 'Comprehension questions'] : ['Student work sample', 'Writing rubric'],
  sourceLocation: { pdfPage: unit.page, section: 'Grade ' + unit.grade + ' English assessment form: ' + unit.unit },
})));

const gradeTwoEnglishThemeRows = [{"theme":"My Daily Life","page":100,"skills":{"listening":["Identify and discriminate sounds.","Identify words that have the same initial, medial or final sound.","Recognize, identify and produce rhyming words.","Identify individual sounds in words.","Respond to the audio or the teacher verbally and non-verbally.","Identify key information from a short speech or conversation.","Follow the message in short simple conversations.","Perform a variety of listening comprehension tasks."],"speaking":["Produce words, phrases and simple sentences with intelligible pronunciation.","Participate in short conversations with teachers and friends using simple English.","Describe familiar objects, persons and events using simple adjectives and adverbs.","Ask and answer short, simple questions.","Sing or recite a song/chant by listening to the teacher or an audio.","Talk about present and past."],"reading":["Recognize and read words with the help of visuals.","Recognize and read high-frequency words including compound words.","Understand the meaning of grade-appropriate words.","Perform rhymes and chants with appropriate rhyme and rhythm.","Read sentences and short paragraphs correctly.","Understand plurals (-s), verb tense, contractions and simple comparatives.","Show an understanding of different kinds of reading texts (stories, letters, etc.).","Retrieve specific information (names, numbers, etc.) from reading texts.","Decode words with consonant digraphs, vowel digraphs, and initial/final consonant blends."],"writing":["Write words in correct order to form simple sentences.","Write dictated words, phrases and sentences.","Use capital letters, full stops and question marks correctly.","Express ideas in simple sentences.","Demonstrate good handwriting skills.","Use correct spelling of words.","Use present (with/without -s/-es) and regular past (-ed) forms of verbs.","Connect sentences using simple coordinators (e.g. 'and' and 'but')."]}},{"theme":"Our School","page":101,"skills":{"listening":["Identify individual sounds in words.","Comprehend words and simple expressions.","Respond to audio or the teacher verbally and non-verbally.","Identify key information from a short speech or conversation.","Follow the message in short simple conversations.","Perform a variety of listening comprehension tasks.","Show an understanding of simple stories with visual clues."],"speaking":["Produce words, phrases and simple sentences with intelligible pronunciation.","Participate in short conversations with teachers and friends using simple English.","Ask and answer short, simple questions.","Sing or recite a song/chant by listening to the teacher or an audio.","Talk about present and past."],"reading":["Recognize and read high-frequency words including compound words.","Understand the meaning of grade-appropriate words.","Perform rhymes and chants with appropriate rhyme and rhythm.","Read sentences and short paragraphs correctly.","Understand plurals (-s), verb tense, contractions and simple comparatives.","Show an understanding of different kinds of reading texts (stories, letters, etc.).","Retrieve specific information (names, numbers, etc.) from reading texts.","Decode words with consonant digraphs, vowel digraphs, and initial/final consonant blends."],"writing":["Write words in correct order to form simple sentences.","Write dictated words, phrases and sentences.","Use capital letters, full stops and question marks correctly.","Give basic personal information in writing.","Express ideas in simple sentences.","Use correct spelling of words.","Connect sentences using simple coordinators (e.g. 'and' and 'but').","Demonstrate good handwriting skills."]}},{"theme":"Our Environment","page":102,"skills":{"listening":["Identify individual sounds in words.","Comprehend words and simple expressions.","Respond to audio or the teacher verbally and non-verbally.","Identify key information from a short speech or conversation.","Follow the message in short simple conversations.","Perform a variety of listening comprehension tasks.","Show an understanding of simple stories with visual clues."],"speaking":["Produce words, phrases and simple sentences with intelligible pronunciation.","Participate in short conversations with teachers and friends using simple English.","Describe familiar objects, persons and events using simple adjectives and adverbs.","Ask and answer short, simple questions.","Sing or recite a song/chant by listening to the teacher or an audio.","Talk about present and past."],"reading":["Recognize and read high-frequency words including compound words.","Understand the meaning of grade-appropriate words.","Perform rhymes and chants with appropriate rhyme and rhythm.","Read sentences and short paragraphs correctly.","Understand plurals (-s), verb tense, contractions and simple comparatives.","Show an understanding of different kinds of reading texts (stories, letters, etc.).","Retrieve specific information (names, numbers, etc.) from reading texts.","Decode words with consonant digraphs, vowel digraphs, and initial/final consonant blends."],"writing":["Write words in correct order to form simple sentences.","Write dictated words, phrases and sentences.","Use capital letters, full stops and question marks correctly.","Give basic personal information in writing.","Express ideas in simple sentences.","Use correct spelling of words.","Connect sentences using simple coordinators (e.g. 'and' and 'but').","Demonstrate good handwriting skills."]}},{"theme":"My Belongings","page":103,"skills":{"listening":["Comprehend words and simple expressions.","Respond to audio or the teacher verbally and non-verbally.","Identify key information from a short speech or conversation.","Follow the message in short simple conversations.","Perform a variety of listening comprehension tasks.","Show an understanding of simple stories with visual clues."],"speaking":["Produce words, phrases and simple sentences with intelligible pronunciation.","Participate in short conversations with teachers and friends using simple English.","Describe familiar objects, persons and events using simple adjectives and adverbs.","Ask and answer short, simple questions.","Sing or recite a song/chant by listening to the teacher or an audio.","Talk about present and past."],"reading":["Recognize and read high-frequency words including compound words.","Understand the meaning of grade-appropriate words.","Perform rhymes and chants with appropriate rhyme and rhythm.","Read sentences and short paragraphs correctly.","Understand plurals (-s), verb tense, contractions and simple comparatives.","Show an understanding of different kinds of reading texts (stories, letters, etc.).","Retrieve specific information (names, numbers, etc.) from reading texts.","Decode words with consonant digraphs, vowel digraphs, and initial/final consonant blends."],"writing":["Write words in correct order to form simple sentences.","Write dictated words, phrases and sentences.","Use capital letters, full stops and question marks correctly.","Express ideas in simple sentences.","Use correct spelling of words.","Use suffix -s/-es to form plural nouns.","Connect sentences using simple coordinators (e.g. 'and' and 'but').","Demonstrate good handwriting skills."]}},{"theme":"Our Culture","page":104,"skills":{"listening":["Comprehend words and simple expressions.","Respond to audio or the teacher verbally and non-verbally.","Identify key information from a short speech or conversation.","Follow the message in short simple conversations.","Perform a variety of listening comprehension tasks.","Show an understanding of simple stories with visual clues."],"speaking":["Produce words, phrases and simple sentences with intelligible pronunciation.","Participate in short conversations with teachers and friends using simple English.","Describe familiar objects, persons and events using simple adjectives and adverbs.","Ask and answer short, simple questions.","Sing or recite a song/chant by listening to the teacher or an audio.","Talk about present and past."],"reading":["Recognize and read high-frequency words including compound words.","Understand the meaning of grade-appropriate words.","Perform rhymes and chants with appropriate rhyme and rhythm.","Read sentences and short paragraphs correctly.","Understand plurals (-s), verb tense, contractions and simple comparatives.","Show an understanding of different kinds of reading texts (stories, letters, etc.).","Retrieve specific information (names, numbers, etc.) from reading texts.","Decode words with consonant digraphs, vowel digraphs, and initial/final consonant blends."],"writing":["Write words in correct order to form simple sentences.","Write dictated words, phrases and sentences.","Use capital letters, full stops and question marks correctly.","Express ideas in simple sentences.","Use correct spelling of words.","Use suffix -s/-es to form plural nouns.","Use present (with/without -s/-es) and regular past (-ed) forms of verbs.","Connect sentences using simple coordinators (e.g. 'and' and 'but').","Demonstrate good handwriting skills."]}},{"theme":"Communication Technology and Market","page":105,"skills":{"listening":["Comprehend words and simple expressions.","Respond to audio or the teacher verbally and non-verbally.","Identify key information from a short speech or conversation.","Follow the message in short simple conversations.","Perform a variety of listening comprehension tasks.","Show an understanding of simple stories with visual clues."],"speaking":["Decode phonetically regular and irregular words using letter-sound knowledge.","Produce words, phrases and simple sentences with intelligible pronunciation.","Participate in short conversations with teachers and friends using simple English.","Describe familiar objects, persons and events using simple adjectives and adverbs.","Ask and answer short, simple questions.","Sing or recite a song/chant by listening to the teacher or an audio.","Talk about present and past."],"reading":["Recognize and read high-frequency words including compound words.","Understand the meaning of grade-appropriate words.","Perform rhymes and chants with appropriate rhyme and rhythm.","Read sentences and short paragraphs correctly.","Understand plurals (-s), verb tense, contractions and simple comparatives.","Show an understanding of different kinds of reading texts (stories, letters, etc.).","Retrieve specific information (names, numbers, etc.) from reading texts.","Decode words with consonant digraphs, vowel digraphs, and initial/final consonant blends."],"writing":["Write words in correct order to form simple sentences.","Write dictated words, phrases and sentences.","Use capital letters, full stops and question marks correctly.","Express ideas in simple sentences.","Use correct spelling of words.","Use suffix -s/-es to form plural nouns.","Connect sentences using simple coordinators (e.g. 'and' and 'but').","Demonstrate good handwriting skills."]}},{"theme":"Fruits and Vegetables","page":106,"skills":{"listening":["Comprehend words and simple expressions.","Respond to audio or the teacher verbally and non-verbally.","Identify key information from a short speech or conversation.","Follow the message in short simple conversations.","Perform a variety of listening comprehension tasks.","Show an understanding of simple stories with visual clues."],"speaking":["Produce words, phrases and simple sentences with intelligible pronunciation.","Participate in short conversations with teachers and friends using simple English.","Describe familiar objects, persons and events using simple adjectives and adverbs.","Ask and answer short, simple questions.","Sing or recite a song/chant by listening to the teacher or an audio.","Talk about present and past."],"reading":["Recognize and read high-frequency words including compound words.","Understand the meaning of grade-appropriate words.","Perform rhymes and chants with appropriate rhyme and rhythm.","Read sentences and short paragraphs correctly.","Understand plurals (-s), verb tense, contractions and simple comparatives.","Show an understanding of different kinds of reading texts (stories, letters, etc.).","Retrieve specific information (names, numbers, etc.) from reading texts.","Decode words with consonant digraphs, vowel digraphs, and initial/final consonant blends."],"writing":["Write words in correct order to form simple sentences.","Write dictated words, phrases and sentences.","Use capital letters, full stops and question marks correctly.","Use correct spelling of words.","Use suffix -s/-es to form plural nouns.","Connect sentences using simple coordinators (e.g. 'and' and 'but').","Demonstrate good handwriting skills."]}},{"theme":"Hobbies and Interests","page":107,"skills":{"listening":["Comprehend words and simple expressions.","Respond to audio or the teacher verbally and non-verbally.","Identify key information from a short speech or conversation.","Follow the message in short simple conversations.","Perform a variety of listening comprehension tasks.","Show an understanding of simple stories with visual clues."],"speaking":["Produce words, phrases and simple sentences with intelligible pronunciation.","Participate in short conversations with teachers and friends using simple English.","Ask and answer short, simple questions.","Sing or recite a song/chant by listening to the teacher or an audio.","Talk about present and past."],"reading":["Recognize and read high-frequency words including compound words.","Understand the meaning of grade-appropriate words.","Perform rhymes and chants with appropriate rhyme and rhythm.","Read sentences and short paragraphs correctly.","Understand plurals (-s), verb tense, contractions and simple comparatives.","Show an understanding of different kinds of reading texts (stories, letters, etc.).","Retrieve specific information (names, numbers, etc.) from reading texts.","Decode words with consonant digraphs, vowel digraphs, and initial/final consonant blends."],"writing":["Write words in correct order to form simple sentences.","Write dictated words, phrases and sentences.","Use capital letters, full stops and question marks correctly.","Express ideas in simple sentences.","Use correct spelling of words.","Connect sentences using simple coordinators (e.g. 'and' and 'but').","Demonstrate good handwriting skills."]}},{"theme":"Birds and Animals","page":108,"skills":{"listening":["Comprehend words and simple expressions.","Respond to audio or the teacher verbally and non-verbally.","Identify key information from a short speech or conversation.","Follow the message in short simple conversations.","Perform a variety of listening comprehension tasks.","Show an understanding of simple stories with visual clues."],"speaking":["Produce words, phrases and simple sentences with intelligible pronunciation.","Participate in short conversations with teachers and friends using simple English.","Describe familiar objects, persons and events using simple adjectives and adverbs.","Ask and answer short, simple questions.","Sing or recite a song/chant by listening to the teacher or an audio.","Talk about present and past."],"reading":["Recognize and read high-frequency words including compound words.","Understand the meaning of grade-appropriate words.","Perform rhymes and chants with appropriate rhyme and rhythm.","Read sentences and short paragraphs correctly.","Understand plurals (-s), verb tense, contractions and simple comparatives.","Show an understanding of different kinds of reading texts (stories, letters, etc.).","Retrieve specific information (names, numbers, etc.) from reading texts.","Decode words with consonant digraphs, vowel digraphs, and initial/final consonant blends."],"writing":["Write words in correct order to form simple sentences.","Write dictated words, phrases and sentences.","Use capital letters, full stops and question marks correctly.","Express ideas in simple sentences.","Use correct spelling of words.","Use suffix -s/-es to form plural nouns.","Connect sentences using simple coordinators (e.g. 'and' and 'but').","Demonstrate good handwriting skills."]}}];
const gradeTwoEnglishLearningOutcomes = gradeTwoEnglishThemeRows.flatMap(({ theme, page, skills }) =>
  Object.entries(skills).flatMap(([skillArea, indicators]) =>
    indicators.map((indicator, index) => ({
      outcomeCode: `CDC-G2-ENG-${theme.toUpperCase().replace(/[^A-Z0-9]+/g, '-')}-${skillArea.toUpperCase()}-${String(index + 1).padStart(3, '0')}`,
      sourceCode: 'CDC-STUDENT-ASSESSMENT-GUIDE-G1-3-2076',
      sourceVersion: '2076',
      grade: 2,
      subjectCode: 'ENG',
      subjectName: 'English',
      themeTitle: theme,
      skillArea,
      indicator,
      suggestedAssessmentTasks: skillArea === 'listening' ? ['Listening task', 'Oral task'] : skillArea === 'speaking' ? ['Oral task', 'Conversation'] : skillArea === 'reading' ? ['Reading task'] : ['Written task'],
      suggestedAssessmentTools: skillArea === 'listening' || skillArea === 'speaking' ? ['Observation', 'Oral questions'] : skillArea === 'reading' ? ['Reading material', 'Questions'] : ['Student work sample', 'Writing rubric'],
      sourceLocation: { pdfPage: page, section: `Grade 2 English assessment form: ${theme}; first-pass transcription` },
    })),
  ),
);

const gradeThreeEnglishThemeRows = [{"theme":"My Daily Life","page":115,"skills":{"listening":["Recognize, identify and produce rhyming words.","Comprehend words and simple expressions.","Listen and respond to a wide variety of spoken stimuli (words, sentences, questions, instructions, etc.) both verbally and non-verbally.","Identify key information from a short speech or conversation.","Find specific information (names, dates, time, etc.) from different kinds of simple spoken language.","Listen in order to participate in a variety of short conversations.","Perform a variety of listening comprehension tasks."],"speaking":["Produce words, phrases and simple sentences with intelligible pronunciation.","Ask and answer a range of questions.","Talk about present, past and future events.","Sing or recite a song/chant by listening to the teacher or an audio."],"reading":["Perform rhymes and chants with appropriate rhyme and rhythm.","Read short texts silently and retrieve specific information (name, number, etc.).","Guess the meaning of unfamiliar words from contexts.","Read poems and short stories for pleasure."],"writing":["Use capital letters, full stops and question marks correctly.","Connect sentences using simple coordinators (e.g. and, but, because).","Write simple stories through completion, matching with pictures or ordering.","Use correct spelling of words.","Use regular and irregular plural nouns.","Arrange words in alphabetical order.","Use words in meaningful sentences.","Demonstrate good handwriting skills."]}},{"theme":"Our School","page":116,"skills":{"listening":["Comprehend words and simple expressions.","Listen and respond to a wide variety of spoken stimuli (words, sentences, questions, instructions, etc.) both verbally and non-verbally.","Find specific information (names, dates, time, etc.) from different kinds of simple spoken language.","Perform a variety of listening comprehension tasks.","Listen and comprehend a range of songs and stories with a variety of visual clues."],"speaking":["Produce words, phrases and simple sentences with intelligible pronunciation.","Participate in short conversations.","Describe people, objects and events using adjectives, adverbs and prepositions.","Talk about present, past and future events.","Sing or recite a song/chant by listening to the teacher or an audio."],"reading":["Read multi-syllabic words composed of roots, prefixes and suffixes.","Read common abbreviations (e.g. Dr., Mr., AM and PM).","Perform rhymes and chants with appropriate rhyme and rhythm.","Guess the meaning of unfamiliar words from contexts.","Read poems and short stories for pleasure."],"writing":["Connect sentences using simple coordinators (e.g. and, but, because).","Write in a simple paragraph about oneself, people, places and things.","Use correct spelling of words.","Use words in meaningful sentences.","Make compound words (e.g. roundtable, playground).","Write very short simple messages.","Demonstrate good handwriting skills."]}},{"theme":"Our Environment","page":117,"skills":{"listening":["Listen and respond to a wide variety of spoken stimuli (words, sentences, questions, instructions, etc.) both verbally and non-verbally.","Find specific information (names, dates, time, etc.) from different kinds of simple spoken language.","Listen in order to participate in a variety of short conversations.","Perform a variety of listening comprehension tasks.","Listen and comprehend a range of songs and stories with a variety of visual clues."],"speaking":["Produce words, phrases and simple sentences with intelligible pronunciation.","Participate in short conversations.","Ask and answer a range of questions.","Describe people, objects and events using adjectives, adverbs and prepositions.","Sing or recite a song/chant by listening to the teacher or an audio."],"reading":["Read multi-syllabic words composed of roots, prefixes and suffixes.","Perform rhymes and chants with appropriate rhyme and rhythm.","Read short texts silently and find the main ideas and supporting details.","Guess the meaning of unfamiliar words from contexts.","Consult a dictionary to find the meaning of words.","Read poems and short stories for pleasure."],"writing":["Use capital letters, full stops and question marks correctly.","Connect sentences using simple coordinators (e.g. and, but, because).","Use correct spelling of words.","Use regular and irregular plural nouns.","Use words in meaningful sentences.","Make compound words (e.g. roundtable, playground).","Write very short simple messages.","Demonstrate good handwriting skills."]}},{"theme":"My Belongings","page":118,"skills":{"listening":["Listen and respond to a wide variety of spoken stimuli (words, sentences, questions, instructions, etc.) both verbally and non-verbally.","Identify key information from a short speech or conversation.","Find specific information (names, dates, time, etc.) from different kinds of simple spoken language.","Perform a variety of listening comprehension tasks."],"speaking":["Produce words, phrases and simple sentences with intelligible pronunciation.","Ask and answer a range of questions.","Describe people, objects and events using adjectives, adverbs and prepositions.","Sing or recite a song/chant by listening to the teacher or an audio."],"reading":["Read short texts silently and retrieve specific information (name, number, etc.).","Guess the meaning of unfamiliar words from contexts.","Consult a dictionary to find the meaning of words.","Read poems and short stories for pleasure."],"writing":["Connect sentences using simple coordinators (e.g. and, but, because).","Write in a simple paragraph about oneself, people, places and things.","Use correct spelling of words.","Use regular and irregular plural nouns.","Use words in meaningful sentences.","Make compound words (e.g. roundtable, playground).","Write very short simple messages.","Demonstrate good handwriting skills."]}},{"theme":"Our Culture","page":119,"skills":{"listening":["Listen and respond to a wide variety of spoken stimuli (words, sentences, questions, instructions, etc.) both verbally and non-verbally.","Identify key information from a short speech or conversation.","Find specific information (names, dates, time, etc.) from different kinds of simple spoken language.","Listen in order to participate in a variety of short conversations.","Perform a variety of listening comprehension tasks.","Listen and comprehend a range of songs and stories with a variety of visual clues."],"speaking":["Produce words, phrases and simple sentences with intelligible pronunciation.","Participate in short conversations.","Ask and answer a range of questions.","Talk about present, past and future events.","Sing or recite a song/chant by listening to the teacher or an audio."],"reading":["Read multi-syllabic words composed of roots, prefixes and suffixes.","Perform rhymes and chants with appropriate rhyme and rhythm.","Read short texts silently and retrieve specific information (name, number, etc.).","Read short texts silently and find the main ideas and supporting details.","Guess the meaning of unfamiliar words from contexts.","Retrieve required information from charts, tables, graphs and maps.","Read poems and short stories for pleasure."],"writing":["Use capital letters, full stops and question marks correctly.","Connect sentences using simple coordinators (e.g. and, but, because).","Write simple stories through completion, matching with pictures or ordering.","Use present (with/without -s/-es) and regular past (-ed) forms of verbs.","Use words in meaningful sentences.","Write very short simple messages.","Demonstrate good handwriting skills."]}},{"theme":"Communication Technology and Market","page":120,"skills":{"listening":["Comprehend words and simple expressions.","Listen and respond to a wide variety of spoken stimuli (words, sentences, questions, instructions, etc.) both verbally and non-verbally.","Identify key information from a short speech or conversation.","Find specific information (names, dates, time, etc.) from different kinds of simple spoken language.","Perform a variety of listening comprehension tasks.","Listen and comprehend a range of songs and stories with a variety of visual clues."],"speaking":["Participate in short conversations.","Ask and answer a range of questions.","Describe people, objects and events using adjectives, adverbs and prepositions.","Talk about present, past and future events.","Sing or recite a song/chant by listening to the teacher or an audio.","Make simple telephone conversations."],"reading":["Perform rhymes and chants with appropriate rhyme and rhythm.","Read short texts silently and retrieve specific information (name, number, etc.).","Read short texts silently and find the main ideas and supporting details.","Guess the meaning of unfamiliar words from contexts.","Consult a dictionary to find the meaning of words.","Retrieve required information from charts, tables, graphs and maps.","Read poems and short stories for pleasure."],"writing":["Connect sentences using simple coordinators (e.g. and, but, because).","Write in a simple paragraph about oneself, people, places and things.","Use correct spelling of words.","Use regular and irregular plural nouns.","Use words in meaningful sentences.","Make compound words (e.g. roundtable, playground).","Write very short simple messages.","Demonstrate good handwriting skills."]}},{"theme":"Fruits and Vegetables","page":121,"skills":{"listening":["Listen and respond to a wide variety of spoken stimuli (words, sentences, questions, instructions, etc.) both verbally and non-verbally.","Identify key information from a short speech or conversation.","Find specific information (names, dates, time, etc.) from different kinds of simple spoken language.","Listen in order to participate in a variety of short conversations.","Perform a variety of listening comprehension tasks.","Listen and comprehend a range of songs and stories with a variety of visual clues."],"speaking":["Produce words, phrases and simple sentences with intelligible pronunciation.","Participate in short conversations.","Ask and answer a range of questions.","Describe people, objects and events using adjectives, adverbs and prepositions.","Sing or recite a song/chant by listening to the teacher or an audio."],"reading":["Perform rhymes and chants with appropriate rhyme and rhythm.","Read short texts silently and retrieve specific information (name, number, etc.).","Read short texts silently and find the main ideas and supporting details.","Guess the meaning of unfamiliar words from contexts.","Consult a dictionary to find the meaning of words.","Read poems and short stories for pleasure."],"writing":["Connect sentences using simple coordinators (e.g. and, but, because).","Write in a simple paragraph about oneself, people, places and things.","Use correct spelling of words.","Use regular and irregular plural nouns.","Arrange words in alphabetical order.","Use words in meaningful sentences.","Make compound words (e.g. roundtable, playground).","Write very short simple messages.","Demonstrate good handwriting skills."]}},{"theme":"Hobbies and Interests","page":122,"skills":{"listening":["Listen and respond to a wide variety of spoken stimuli (words, sentences, questions, instructions, etc.) both verbally and non-verbally.","Identify key information from a short speech or conversation.","Find specific information (names, dates, time, etc.) from different kinds of simple spoken language.","Perform a variety of listening comprehension tasks.","Listen and comprehend a range of songs and stories with a variety of visual clues."],"speaking":["Ask and answer a range of questions.","Describe people, objects and events using adjectives, adverbs and prepositions.","Talk about present, past and future events.","Sing or recite a song/chant by listening to the teacher or an audio."],"reading":["Perform rhymes and chants with appropriate rhyme and rhythm.","Read short texts silently and retrieve specific information (name, number, etc.).","Read short texts silently and find the main ideas and supporting details.","Guess the meaning of unfamiliar words from contexts.","Consult a dictionary to find the meaning of words.","Read poems and short stories for pleasure."],"writing":["Use capital letters, full stops and question marks correctly.","Connect sentences using simple coordinators (e.g. and, but, because).","Write in a simple paragraph about oneself, people, places and things.","Write simple stories through completion, matching with pictures or ordering.","Use correct spelling of words.","Use regular and irregular plural nouns.","Use words in meaningful sentences.","Make compound words (e.g. roundtable, playground).","Demonstrate good handwriting skills."]}},{"theme":"Birds and Animals","page":123,"skills":{"listening":["Listen and respond to a wide variety of spoken stimuli (words, sentences, questions, instructions, etc.) both verbally and non-verbally.","Identify key information from a short speech or conversation.","Find specific information (names, dates, time, etc.) from different kinds of simple spoken language.","Perform a variety of listening comprehension tasks.","Listen and comprehend a range of songs and stories with a variety of visual clues."],"speaking":["Participate in short conversations.","Ask and answer a range of questions.","Talk about present, past and future events.","Sing or recite a song/chant by listening to the teacher or an audio."],"reading":["Perform rhymes and chants with appropriate rhyme and rhythm.","Read short texts silently and retrieve specific information (name, number, etc.).","Read short texts silently and find the main ideas and supporting details.","Consult a dictionary to find the meaning of words.","Retrieve required information from charts, tables, graphs and maps.","Read poems and short stories for pleasure."],"writing":["Write simple stories through completion, matching with pictures or ordering.","Use regular and irregular plural nouns.","Write very short simple messages.","Demonstrate good handwriting skills."]}}];
const gradeThreeEnglishLearningOutcomes = gradeThreeEnglishThemeRows.flatMap(({ theme, page, skills }) =>
  Object.entries(skills).flatMap(([skillArea, indicators]) =>
    indicators.map((indicator, index) => ({
      outcomeCode: `CDC-G3-ENG-${theme.toUpperCase().replace(/[^A-Z0-9]+/g, '-')}-${skillArea.toUpperCase()}-${String(index + 1).padStart(3, '0')}`,
      sourceCode: 'CDC-STUDENT-ASSESSMENT-GUIDE-G1-3-2076',
      sourceVersion: '2076',
      grade: 3,
      subjectCode: 'ENG',
      subjectName: 'English',
      themeTitle: theme,
      skillArea,
      indicator,
      suggestedAssessmentTasks: skillArea === 'listening' ? ['Listening task', 'Oral task'] : skillArea === 'speaking' ? ['Oral task', 'Conversation'] : skillArea === 'reading' ? ['Reading task'] : ['Written task'],
      suggestedAssessmentTools: skillArea === 'listening' || skillArea === 'speaking' ? ['Observation', 'Oral questions'] : skillArea === 'reading' ? ['Reading material', 'Questions'] : ['Student work sample', 'Writing rubric'],
      sourceLocation: { pdfPage: page, section: `Grade 3 English assessment form: ${theme}; first-pass transcription` },
    })),
  ),
);

const gradeOneNepaliDailyLifeRows = [
  "कुराकानी, संवाद, छलफल र प्रश्नोत्तरका क्रममा उपयुक्त भाषाको प्रयोग गर्न।",
  "पारिवारिक परिवेशमा प्रयोग हुने शब्द पहिचान गरी प्रयोग गर्न।",
  "सङ्केतक जोडी विभिन्न आकृति र चित्र निर्माण गर्न।",
  "स्वर वर्ण (अ, आ, इ, ई) पहिचान गरी उच्चारण गर्न।",
  "पाठमा प्रयुक्त दैनिक प्रयोगमा आउने शब्द र शीर्षक शब्द पढ्न (अनुच्चारण वा अनुकरण गर्न)।",
  "पढेका वर्ण तथा मात्राको सङ्केतन र विसङ्केतन गरी लेख्न।",
  "शब्दमा अक्षर छुट्याउन र जोड्न, थप्न, हटाउन र परिवर्तन गर्न (जोड्न र छुट्याउन मात्र)।",
  "विसङ्केतक शब्दका सुरु र अन्त्यका ध्वनि पहिचान र उच्चारण गर्न।",
  "चित्र, शीर्षक, पाठ परिवेश र सन्दर्भका आधारमा छलफल र प्रश्नोत्तर गर्न।",
  "पाठगत परिवेश, पात्र र सन्दर्भको पहिचान, छलफल, प्रश्नोत्तर एवं तुलना गर्न।",
  "शब्दअनुसारका चित्र र चित्रअनुसारका शब्द पहिचान गरी प्रश्नोत्तर गर्न।",
  "क्रियाका काल, पदसङ्गति र चिह्नको सचेततासहित मौखिक तथा लिखित अभिव्यक्ति दिन।",
  "विषयक्षेत्रगत सिकाइको परीक्षण (विद्यार्थी कार्यपुस्तिकामा समावेश गरिएको क्रियाकलापका आधारमा)।",
];

const nepaliDailyLifeLearningOutcomes = gradeOneNepaliDailyLifeRows.map((indicator, index) => ({
  outcomeCode: `CDC-G1-NEP-DAILY-LIFE-${String(index + 1).padStart(3, '0')}`,
  sourceCode: 'CDC-STUDENT-ASSESSMENT-GUIDE-G1-3-2076',
  sourceVersion: '2076',
  grade: 1,
  subjectCode: 'NEP',
  subjectName: 'Nepali',
  themeTitle: 'मेरो दैनिक जीवन',
  skillArea: 'integrated_language',
  indicator,
  suggestedAssessmentTasks: ['मौखिक कार्य', 'लिखित कार्य', 'अवलोकन'],
  suggestedAssessmentTools: ['रुजुसूची', 'मौखिक प्रश्नोत्तर', 'विद्यार्थी कार्य नमुना'],
  sourceLocation: {
    pdfPage: 20,
    printedPage: 6,
    section: 'Grade 1 Nepali learning achievement assessment form: मेरो दैनिक जीवन',
  },
}));

const gradeOneNepaliRows = [
  "कुराकानी, संवाद, छलफल र प्रश्नोत्तरका क्रममा उपयुक्त भाषाको प्रयोग गर्ने।",
  "पारिवारिक परिवेशमा प्रयोग हुने शब्द पहिचान गरी प्रयोग गर्ने।",
  "सङ्केतक जोडी विभिन्न आकृति र चित्र निर्माण गर्ने।",
  "पाठमा प्रयुक्त दैनिक प्रयोगमा आउने शब्द र शीर्षक शब्द पढ्ने (अनुच्चारण वा अनुकरण गर्ने)।",
  "पढेका वर्ण तथा मात्राको सङ्केतन र विसङ्केतन गरी लेख्ने।",
  "शब्दमा अक्षर छुट्याउन र जोड्न, थप्न, हटाउन र परिवर्तन गर्न (जोड्न र छुट्याउन मात्र)।",
  "विसङ्केतक शब्दका सुरु र अन्त्यका ध्वनि पहिचान र उच्चारण गर्ने।",
  "चित्र, शीर्षक, पाठ परिवेश र सन्दर्भका आधारमा छलफल र प्रश्नोत्तर गर्ने।",
  "पाठगत परिवेश, पात्र र सन्दर्भको पहिचान, छलफल, प्रश्नोत्तर एवं तुलना गर्ने।",
  "शब्दअनुसारका चित्र र चित्रअनुसारका शब्द पहिचान गरी प्रश्नोत्तर गर्ने।",
  "क्रियाका काल, पदसङ्गति र चिह्नको सचेततासहित मौखिक तथा लिखित अभिव्यक्ति दिने।",
  "विषयक्षेत्रगत सिकाइको परीक्षण (विद्यार्थी कार्यपुस्तिकामा समावेश गरिएको क्रियाकलापका आधारमा)।",
];

const nepaliLearningOutcomes = gradeOneNepaliRows.map((indicator, index) => ({
  outcomeCode: `CDC-G1-NEP-MY-FAMILY-${String(index + 1).padStart(3, '0')}`,
  sourceCode: 'CDC-STUDENT-ASSESSMENT-GUIDE-G1-3-2076',
  sourceVersion: '2076',
  grade: 1,
  subjectCode: 'NEP',
  subjectName: 'Nepali',
  themeTitle: 'मेरो परिवार',
  skillArea: 'integrated_language',
  indicator,
  suggestedAssessmentTasks: ['मौखिक कार्य', 'लिखित कार्य', 'अवलोकन'],
  suggestedAssessmentTools: ['रुजुसूची', 'मौखिक प्रश्नोत्तर', 'विद्यार्थी कार्य नमुना'],
  sourceLocation: {
    pdfPage: 19,
    printedPage: 5,
    section: 'Grade 1 Nepali learning achievement assessment form: मेरो परिवार',
  },
}));


const gradeOneNepaliAdditionalThemes = [
  { themeTitle: 'मेरो समुदाय', pdfPage: 21, printedPage: 7, letterIndicator: 'स्वर वर्ण (उ, ऊ, ऋ, ए) पहिचान गरी उच्चारण गर्ने।' },
  { themeTitle: 'मेरो विद्यालय', pdfPage: 22, printedPage: 8, letterIndicator: 'स्वर वर्ण (ए, ओ, औ, अं, अः) पहिचान गरी उच्चारण गर्ने।' },
  { themeTitle: 'मेरो वातावरण', pdfPage: 23, printedPage: 9, letterIndicator: 'व्यञ्जन वर्ण (क वर्ण र मात्रा प्रयोग) पहिचान गरी उच्चारण र वर्ण विभेदीकरण गर्ने।' },
  { themeTitle: 'मेरो सिर्जना', pdfPage: 24, printedPage: 10, letterIndicator: 'व्यञ्जन वर्ण (ख, ग, घ वर्ण र मात्रा प्रयोग) पहिचान गरी उच्चारण र वर्ण विभेदीकरण गर्ने।' },
  { themeTitle: 'रुचि र बानी', pdfPage: 25, printedPage: 11, letterIndicator: 'व्यञ्जन वर्ण (ङ, च, छ, ज, झ, ञ वर्ण र मात्रा प्रयोग) पहिचान गरी उच्चारण र वर्ण विभेदीकरण गर्ने।' },
  { themeTitle: 'मेरो संस्कृति', pdfPage: 26, printedPage: 12, letterIndicator: 'व्यञ्जन वर्ण (ट, ठ, ड, ढ, ण, त, थ वर्ण र मात्रा प्रयोग) पहिचान गरी उच्चारण र वर्ण विभेदीकरण गर्ने।' },
  { themeTitle: 'सूचना प्रविधि र बजार', pdfPage: 27, printedPage: 13, letterIndicator: 'व्यञ्जन वर्ण (द, ध, न, प, फ, ब, भ, म, य, र वर्ण र मात्रा प्रयोग) पहिचान गरी उच्चारण र वर्ण विभेदीकरण गर्ने।' },
  { themeTitle: 'हाम्रो क्रियाकलाप', pdfPage: 28, printedPage: 14, letterIndicator: 'व्यञ्जन वर्ण (ल, व, श, ष, स, ह, क्ष, त्र, ज्ञ वर्ण र मात्रा प्रयोग) पहिचान गरी उच्चारण र वर्ण विभेदीकरण गर्ने।' },
  { themeTitle: 'वरपरको संसार', pdfPage: 29, printedPage: 15, letterIndicator: 'संयुक्त व्यञ्जन वर्ण प्रयोग भएका शब्द पहिचान र उच्चारण गर्ने।' },
];

const nepaliThemeLearningOutcomes = gradeOneNepaliAdditionalThemes.flatMap((theme) => {
  const commonIndicators = [
    'कुराकानी, संवाद, छलफल र प्रश्नोत्तरका क्रममा उपयुक्त भाषाको प्रयोग गर्न।',
    'पारिवारिक परिवेशमा प्रयोग हुने शब्द पहिचान गरी प्रयोग गर्न।',
    'सङ्केतक जोडी विभिन्न आकृति र चित्र निर्माण गर्न।',
    'स्वर वर्ण पहिचान गरी उच्चारण गर्न।',
    'पाठमा प्रयुक्त दैनिक प्रयोगमा आउने शब्द र शीर्षक शब्द पढ्न (अनुच्चारण वा अनुकरण गर्न)।',
    'पढेका वर्ण तथा मात्राको सङ्केतन र विसङ्केतन गरी लेख्न।',
    'शब्दमा अक्षर छुट्याउन र जोड्न, थप्न, हटाउन र परिवर्तन गर्न।',
    'विसङ्केतक शब्दका सुरु र अन्त्यका ध्वनि पहिचान र उच्चारण गर्न।',
    'चित्र, शीर्षक, पाठ परिवेश र सन्दर्भका आधारमा छलफल र प्रश्नोत्तर गर्न।',
    'पाठगत परिवेश, पात्र र सन्दर्भको पहिचान, छलफल, प्रश्नोत्तर एवं तुलना गर्न।',
    'शब्दअनुसारका चित्र र चित्रअनुसारका शब्द पहिचान गरी प्रश्नोत्तर गर्न।',
    'क्रियाका काल, पदसङ्गति र चिह्नको सचेततासहित मौखिक तथा लिखित अभिव्यक्ति दिन।',
    'विषयक्षेत्रगत सिकाइको परीक्षण (विद्यार्थी कार्यपुस्तिकामा समावेश गरिएको क्रियाकलापका आधारमा)।',
  ];
  commonIndicators[3] = theme.letterIndicator;
  return commonIndicators.map((indicator, index) => ({
    outcomeCode: `CDC-G1-NEP-${theme.pdfPage}-${String(index + 1).padStart(3, '0')}`,
    sourceCode: 'CDC-STUDENT-ASSESSMENT-GUIDE-G1-3-2076',
    sourceVersion: '2076',
    grade: 1,
    subjectCode: 'NEP',
    subjectName: 'Nepali',
    themeTitle: theme.themeTitle,
    skillArea: 'integrated_language',
    indicator,
    suggestedAssessmentTasks: ['मौखिक कार्य', 'लिखित कार्य', 'अवलोकन'],
    suggestedAssessmentTools: ['रुजुसूची', 'मौखिक प्रश्नोत्तर', 'विद्यार्थी कार्य नमुना'],
    sourceLocation: {
      pdfPage: theme.pdfPage,
      printedPage: theme.printedPage,
      section: `Grade 1 Nepali learning achievement assessment form: ${theme.themeTitle}`,
    },
  }));
});


const gradeTwoNepaliThemeRows = [["मेरो समुदाय",32],["मेरो विद्यालय",33],["मेरो वातावरण",34],["मेरो सिर्जना",35],["रुचि र बानी",36],["हाम्रो संस्कृति",37],["सञ्चार प्रविधि र बजार",38],["हाम्रो क्रियाकलाप",39],["वरपरको संसार",40]] as const;
const gradeTwoNepaliIndicators = ["कुराकानी, संवाद, छलफल र प्रश्नोत्तरका क्रममा उपयुक्त भाषाको प्रयोग गर्ने।","विषयवस्तुका आधारमा कुराकानी र छलफल गरी लिखित अभिव्यक्ति दिने।","पारिवारिक तथा विद्यालयीय परिवेशमा प्रयोग हुने शब्द पहिचान गरी प्रयोग गर्ने।","उस्तै उस्तै ध्वनि तथा समान संरचना भएका शब्दको प्रयोग गरी भाषिक सञ्चार गर्ने।","पाठ्यसामग्री पढेर नयाँ शब्द पहिचान, अर्थबोध र प्रयोग गरी पढ्न र लेख्न।","शब्द, वाक्य र अनुच्छेदको अनुलेखन, श्रुतिलेखन, निर्देशित लेखन र सिर्जनात्मक लेखन गर्ने।","पाठमा प्रयुक्त दैनिक प्रयोगमा आउने शब्द, लब्ध शब्द तथा शीर्षक शब्द पढ्ने।","हर्ष, चिन्ता, घृणा, आश्चर्य र उत्सुकताजस्ता संवेगात्मक अभिव्यक्ति बुझेर प्रतिक्रिया व्यक्त गर्ने।","हलन्त र संयुक्त व्यञ्जन वर्ण प्रयोग भएका शब्द पहिचान गरी पढ्ने, उच्चारण र अर्थबोध गर्ने।","चित्र, शीर्षक, पाठको परिवेश र सन्दर्भका आधारमा छलफल, पठनबोध, प्रश्नोत्तर र तुलना गर्ने।","शब्दअनुसारका चित्र र चित्रअनुसारका शब्द पहिचान गरी प्रश्नोत्तर गर्ने।","शब्दका वर्ण विभाजन गरी वर्ण जोडेर, थपेर, झिकेर वा परिवर्तन गरेर नयाँ शब्द निर्माण गर्ने।","पदसङ्गति मिलाई लेखनचिह्न र क्रियाका कालको उपयुक्त प्रयोग गरी वाक्य तथा अनुच्छेद रचना गर्ने।","पाठ पढी छलफल तथा प्रश्नोत्तर गर्ने र पाठको संरचना, घटनाक्रम तथा सार बताउने।"];
const gradeTwoNepaliLearningOutcomes = gradeTwoNepaliThemeRows.flatMap(([theme, pdfPage]) =>
  gradeTwoNepaliIndicators.map((indicator, index) => ({
    outcomeCode: `CDC-G2-NEP-${String(pdfPage).padStart(2, '0')}-${String(index + 1).padStart(3, '0')}`,
    sourceCode: 'CDC-STUDENT-ASSESSMENT-GUIDE-G1-3-2076',
    sourceVersion: '2076',
    grade: 2,
    subjectCode: 'NEP',
    subjectName: 'Nepali',
    themeTitle: theme,
    skillArea: 'integrated_language',
    indicator,
    suggestedAssessmentTasks: ['मौखिक कार्य', 'लिखित कार्य', 'अवलोकन'],
    suggestedAssessmentTools: ['रुजुसूची', 'मौखिक प्रश्नोत्तर', 'विद्यार्थी कार्य नमुना'],
    sourceLocation: {
      pdfPage,
      printedPage: pdfPage - 14,
      section: `Grade 2 Nepali learning achievement assessment form: ${theme}; normalized first-pass transcription`,
    },
  })),
);

const gradeThreeNepaliThemeRows = [["मेरो परिवार",42],["मेरो दैनिक जीवन",43],["मेरो समुदाय",44],["मेरो विद्यालय",45],["मेरो वातावरण",46],["मेरो सिर्जना",47],["रुचि र बानी",48],["हाम्रो संस्कृति",49],["सञ्चार प्रविधि र बजार",50],["हाम्रो क्रियाकलाप",51],["वरपरको संसार",52]] as const;
const gradeThreeNepaliIndicators = ["उपयुक्त भाषाको प्रयोग गरी कुराकानी, संवाद, छलफल र प्रश्नोत्तर गर्ने।","विषयवस्तुका आधारमा कुराकानी र छलफल गरी लिखित अभिव्यक्ति दिने।","पारिवारिक, विद्यालयीय तथा सामाजिक परिवेशमा प्रयोग हुने शब्द पहिचान गरी प्रयोग गर्ने।","उस्तै उस्तै ध्वनि तथा समान संरचना भएका शब्दको प्रयोग गरी भाषिक सञ्चार गर्ने।","सन्दर्भ सामग्री पढेर विषयवस्तु बुझी लेख्ने।","शब्द, वाक्य र अनुच्छेदको अनुलेखन, श्रुतिलेखन, निर्देशित लेखन तथा सिर्जनात्मक लेखन गर्ने।","पाठमा प्रयुक्त दैनिक प्रयोगका शब्द, लब्ध शब्द तथा शीर्षक शब्द पढ्ने।","हर्ष, चिन्ता, घृणा, आश्चर्य र उत्सुकताजस्ता संवेगात्मक अभिव्यक्ति बुझेर प्रतिक्रिया व्यक्त गर्ने।","शब्दअनुसारका चित्र र चित्रअनुसारका शब्द पहिचान गरी प्रश्नोत्तर गर्ने।","प्राप्त सूचना तथा पढेका सामग्रीका आधारमा विषयवस्तु, पात्र र घटनाको बोध गरी प्रतिक्रिया व्यक्त गर्ने।","तथ्य, सन्दर्भ, सूचना र पूर्वज्ञानमा आधारित भई मौखिक तथा लिखित उत्तर दिने।","पदसङ्गति मिलाई लेखनचिह्न र क्रियाका कालको उपयुक्त प्रयोग गरी वाक्य तथा अनुच्छेद रचना गर्ने।","लिङ्ग, वचन, पुरुष र आदरका आधारमा सरल वाक्यमा परिवर्तन गर्ने।","शब्दका वर्ण विभाजन गरी वर्ण जोडेर, थपेर, झिकेर वा परिवर्तन गरेर नयाँ शब्द निर्माण गर्ने।","शब्दको सन्दर्भगत अर्थ पहिचान र प्रयोग गर्ने।","हलन्त र संयुक्त व्यञ्जन वर्ण प्रयोग भएका शब्द पहिचान गरी उच्चारण र अर्थबोध गर्ने।","शीर्षक र पूर्वज्ञानका आधारमा पाठ पढी त्यसका आधारमा स्वसिकाइको परीक्षण गर्ने।","पाठका चरित्र, परिवेश र घटनाको वर्णन गर्ने।"];
const gradeThreeNepaliLearningOutcomes = gradeThreeNepaliThemeRows.flatMap(([theme, pdfPage]) =>
  gradeThreeNepaliIndicators.map((indicator, index) => ({
    outcomeCode: `CDC-G3-NEP-${String(pdfPage).padStart(2, '0')}-${String(index + 1).padStart(3, '0')}`,
    sourceCode: 'CDC-STUDENT-ASSESSMENT-GUIDE-G1-3-2076',
    sourceVersion: '2076',
    grade: 3,
    subjectCode: 'NEP',
    subjectName: 'Nepali',
    themeTitle: theme,
    skillArea: 'integrated_language',
    indicator,
    suggestedAssessmentTasks: ['मौखिक कार्य', 'लिखित कार्य', 'अवलोकन'],
    suggestedAssessmentTools: ['रुजुसूची', 'मौखिक प्रश्नोत्तर', 'विद्यार्थी कार्य नमुना'],
    sourceLocation: {
      pdfPage,
      printedPage: pdfPage - 14,
      section: `Grade 3 Nepali learning achievement assessment form: ${theme}; normalized first-pass transcription`,
    },
  })),
);


const gradeFourFiveMathRows: Array<{ grade: number; page: number; domain: string; outcomes: string[] }> = [
  { grade: 4, page: 81, domain: 'Geometry', outcomes: [
    'चाँदको प्रयोग गरी १० ले निःशेष भाग जाने ०° देखि १८०° सम्मका कोण नाप्न र खिच्न।',
    'त्रिभुज र चतुर्भुजका शीर्षविन्दु, भुजा र कोणहरू पहिचान गर्न।',
    'त्रिभुज र चतुर्भुजका भुजाहरूको लम्बाइ नाप्न।',
    'घन र षड्मुखाका शीर्षविन्दु, किनारा र सतह छुट्याउन।',
  ] },
  { grade: 4, page: 82, domain: 'Arithmetic', outcomes: [
    'देवनागरी र हिन्दु-अरेबिक अङ्क प्रयोग गरी राष्ट्रिय पद्धतिअनुसार सात अङ्कसम्मका सङ्ख्यालाई स्थानमान तालिकामा प्रस्तुत गर्न, पढ्न र लेख्न।',
    'चार अङ्कसम्मले बनेका सङ्ख्यालाई नजिकको दश र सयमा शून्यान्त गर्न।',
    'पाँच अङ्कसम्मले बनेका सङ्ख्याको जोड गर्न।',
    'पाँच अङ्कसम्मले बनेका सङ्ख्याको घटाउ गर्न।',
    'तीन अङ्कसम्मको सङ्ख्यालाई तीन अङ्कसम्मको सङ्ख्याले गुणन गर्न।',
    'तीन अङ्कसम्मको सङ्ख्यालाई दुई अङ्कसम्मको सङ्ख्याले भाग गर्न।',
    'जोड र घटाउ क्रिया प्रयोग भएका समस्याहरू हल गर्न।',
    'समान हर भएका भिन्नहरूको तुलना गर्न।',
    'उचित भिन्न, अनुचित भिन्न र मिश्रित सङ्ख्या छुट्याउन।',
    'दशांश र सयांशलाई चित्र, भिन्न र दशमलवमा प्रस्तुत गर्न।',
    'भिन्न, दशमलव र प्रतिशतको सम्बन्ध चित्रका माध्यमबाट स्थापित गर्न।',
  ] },
  { grade: 4, page: 83, domain: 'Measurement', outcomes: [
    'समयका एकाइहरू एक अर्कामा रूपान्तरण गर्न।',
    'समयका एकाइको जोड र घटाउ गर्न (वर्ष र महिना, दिन र घण्टा, घण्टा र मिनेट, हप्ता र दिन)।',
    'रुपियाँ तथा पैसासम्बन्धी गुणन र भाग गर्न।',
    'दुरीका एकाइहरूलाई एकअर्कामा रूपान्तरण गर्न (सेन्टिमिटर र मिलिमिटर, मिटर र सेन्टिमिटर, किलोमिटर र मिटर)।',
    'सेन्टिमिटर र मिटर, मिटर र किलोमिटरसम्बन्धी जोड र घटाउ गर्न।',
    'लिटर र मिलिलिटरलाई एकआपसमा रूपान्तरण गर्न।',
    'लिटर र मिलिलिटरको जोड र घटाउ गर्न।',
    'तौलका एकाइहरूलाई एकआपसमा रूपान्तरण गर्न (किलोग्राम र ग्राम, किलोग्राम र क्विन्टल)।',
    'ग्राम, किलोग्राम र क्विन्टलसम्बन्धी जोड तथा घटाउ गर्न।',
    'वर्गाकार कोठाहरू प्रयोग गरेर आयताकार र वर्गाकार सतहको क्षेत्रफल र परिमिति पत्ता लगाउन।',
  ] },
  { grade: 4, page: 84, domain: 'Statistics', outcomes: [
    'बिल हेरी सूचना लिन र दिन।',
    'साधारण बजेट हेरी जानकारी लिन र दिन।',
    'दिइएको स्तम्भचित्रबाट जानकारी लिन र दिन।',
  ] },
  { grade: 4, page: 85, domain: 'Algebra', outcomes: [
    'कोठा सङ्केत प्रयोग गरी जोड, घटाउ, गुणन र भाग गर्न।',
    'चल र अचल राशि पहिचान गर्न।',
  ] },
  { grade: 5, page: 86, domain: 'Geometry', outcomes: [
    'चाँदको प्रयोग गरी ०° देखि १८०° सम्मका कोणहरू नाप्न र खिच्न।',
    'दिइएका त्रिभुज र चतुर्भुजका भित्री कोणहरू नाप्न।',
    'समकोण, अधिक कोण र न्यूनकोण छुट्याउन।',
    'वर्गाङ्कित कागज (Square Grid) मा लम्ब र समानान्तर रेखा खिच्न।',
    'घन तथा षड्मुखाका शीर्षविन्दु, किनारा र सतहको गणना गर्न।',
  ] },
  { grade: 5, page: 87, domain: 'Arithmetic', outcomes: [
    'देवनागरी र हिन्दु-अरेबिक अङ्क प्रयोग गरी राष्ट्रिय पद्धति र अन्तर्राष्ट्रिय पद्धतिअनुसार नौ अङ्कसम्मका सङ्ख्यालाई स्थानमान तालिकामा प्रस्तुत गर्न, पढ्न र लेख्न।',
    'पाँच अङ्कसम्मले बनेका सङ्ख्यालाई नजिकको सय र हजारमा शून्यान्त गर्न।',
    '१ देखि १०० सम्मका रूढ (Prime) र संयुक्त (Composite) सङ्ख्या छुट्याउन।',
    'जोड, घटाउ, गुणन र भाग क्रियामध्ये कुनै तीन क्रिया समावेश भएका व्यावहारिक समस्या हल गर्न।',
    'अनुचित भिन्न र मिश्रित सङ्ख्या एकआपसमा रूपान्तरण गर्न।',
    'समान हर भएका तीनओटासम्मका भिन्नको जोड र घटाउ गर्न।',
    'दशमलव र भिन्नलाई एकआपसमा रूपान्तरण गर्न।',
    'दशमलव सङ्ख्याको जोड र घटाउ गर्न।',
    'भिन्न र प्रतिशतलाई एकआपसमा रूपान्तरण गर्न।',
    'दशमलव र प्रतिशतलाई एकआपसमा रूपान्तरण गर्न।',
  ] },
  { grade: 5, page: 89, domain: 'Measurement', outcomes: [
    '१२ घण्टे र २४ घण्टे पद्धतिमा समयलाई बताउन।',
    'समयसम्बन्धी गुणन र भाग गर्न।',
    'मिलिमिटर र सेन्टिमिटर, सेन्टिमिटर र मिटर, मिटर र किलोमिटरसम्बन्धी गुणन र भाग गर्न।',
    'मिलिलिटर र लिटरको गुणन र भाग गर्न।',
    'ग्राम, किलोग्राम र क्विन्टलसम्बन्धी गुणन र भाग गर्न।',
    'लम्बाइ र चौडाइको आधारमा आयताकार र वर्गाकार सतहको क्षेत्रफल र परिमिति पत्ता लगाउन।',
    'एकाइ घन गनेर घन र षड्मुखाको आयतन पत्ता लगाउन।',
  ] },
  { grade: 5, page: 90, domain: 'Statistics', outcomes: [
    'मूल्यसूचीका आधारमा बिल तयार गर्न।',
    'पारिवारिक/घरायसी बजेट तयार गर्न।',
    'दिइएको वा सङ्कलन गरिएको तथ्याङ्कलाई तालिकामा प्रस्तुत गर्न।',
    'वर्गाङ्कित कागज (Square Grid) को प्रयोग गरी स्तम्भचित्र बनाउन।',
  ] },
  { grade: 5, page: 91, domain: 'Algebra', outcomes: [
    'बीजीय पद र अभिव्यञ्जकको परिचय दिन।',
    'सजातीय तथा विजातीय पदहरू छुट्याउन।',
    'सजातीय पदहरूको जोड र घटाउ गर्न।',
    'बराबरी तथ्य प्रयोग गरी एक चलयुक्त समीकरण हल गर्न।',
  ] },
];
const gradeFourFiveMathLearningOutcomes = gradeFourFiveMathRows.flatMap((group) =>
  group.outcomes.map((indicator, index) => ({
    outcomeCode: 'CDC-G' + group.grade + '-MATH-P' + String(group.page).padStart(3, '0') + '-' + String(index + 1).padStart(2, '0'),
    sourceCode: 'CDC-STUDENT-ASSESSMENT-GUIDE-G4-5-2083', sourceVersion: '2083',
    grade: group.grade, subjectCode: 'MATH', subjectName: 'Mathematics',
    themeTitle: group.domain, indicator,
    suggestedAssessmentTasks: group.domain === 'Measurement' ? ['Practical measurement task', 'Applied problem solving'] : group.domain === 'Geometry' ? ['Drawing and construction task', 'Practical demonstration'] : group.domain === 'Statistics' ? ['Interpret or prepare a data display', 'Real-life task'] : ['Written problem solving', 'Worked examples'],
    suggestedAssessmentTools: group.domain === 'Measurement' || group.domain === 'Geometry' ? ['Observation checklist', 'Performance rubric'] : ['Written work sample', 'Problem-solving rubric'],
    sourceLocation: { pdfPage: group.page, section: 'Grade ' + group.grade + ' Mathematics assessment form: ' + group.domain + '; first-pass transcription' },
  })),
);


const gradeFourFiveSocialStudiesRows: Array<{ grade: number; page: number; domain: string; outcomes: string[] }> = [
  { grade: 4, page: 92, domain: 'हामी र हाम्रो समुदाय', outcomes: [
    'निकट छिमेकीहरूको सम्बन्ध पहिचान गरी सहयोग आदानप्रदान गर्न।',
    'आफ्ना छिमेकीहरूसँग उचित व्यवहार गर्न।',
    'आफ्ना छिमेकीहरूको काम एवम् पेसा बताउन र सम्मान गर्न।',
    'विभिन्न पेसा तथा व्यवसायमा प्रयोग हुने सामग्रीहरूको पहिचान र सुरक्षित प्रयोग गरी तिनीहरूको हिफाजत गर्न।',
  ] },
  { grade: 4, page: 93, domain: 'हाम्रा मानव मूल्य मान्यता', outcomes: [
    'मान्यजनको सम्मान गरी उनीहरूबाट प्रेरणा प्राप्त गर्न।',
    'असल बानी बसाल्न र व्यवहार गर्न।',
    'आफ्नो समुदायका विभिन्न भाषा, भेषभूषा, रहनसहन र चाडपर्वको पहिचान र सम्मान गर्न।',
    'आफ्नो जन्मस्थानको महत्त्व बोध गरी अपनत्व प्रदर्शन गर्न।',
    'राष्ट्रिय विभूतिको सामान्य परिचय दिन र प्रेरणा प्राप्त गर्न।',
  ] },
  { grade: 4, page: 94, domain: 'नागरिक चेतना, कर्तव्य र अधिकार', outcomes: [
    'व्यक्तिगत र पारिवारिक सुरक्षाको आवश्यकता बताउन र सुरक्षाका उपायहरू अपनाउन।',
    'आफ्नो अधिकारप्रति सजग रही कर्तव्य पूरा गर्न।',
    'स्थानीय क्षेत्रका सार्वजनिक सम्पदाहरूको पहिचान गरी तिनीहरूको उचित उपयोग र संरक्षणमा सहभागी हुन।',
    'आफ्नो समुदायमा भएका विभिन्न व्यक्तिहरूसँग समान व्यवहार गर्न।',
    'स्थानीय स्तरका सेवा प्रदायक निकायले प्रदान गर्ने सेवाहरूको पहिचान र उपयोग गर्न।',
  ] },
  { grade: 4, page: 95, domain: 'सामाजिक समस्या र समाधान', outcomes: [
    'असल समाजको परिचय दिन र विशेषता बताउन।',
    'सामाजिक समस्याहरूको पहिचान गर्न र समाधानका उपायहरू बताउन।',
    'सामाजिक समस्या समाधानमा स्थानीय टोल/समुदाय स्तरमा भएका सङ्घसंस्थाहरूको योगदान बताउन।',
  ] },
  { grade: 4, page: 96, domain: 'हाम्रो विगत', outcomes: [
    'आफ्नो परिवार र छिमेकीको विगत बताउन।',
    'आफ्नो गाउँ/ठाउँको नाम र सो नाम रहनुको कारण बताउन।',
    'आफ्नो समुदायको विकासमा योगदान पुर्‍याउने व्यक्तिहरूको भूमिका बताउन।',
    'आफ्ना पुर्खाको योगदानको पहिचान र सम्मान गर्न।',
  ] },
  { grade: 4, page: 97, domain: 'हाम्रा आर्थिक क्रियाकलाप', outcomes: [
    'आफ्नो समुदायका मानिसले गर्ने कामको पहिचान गरी सम्मान गर्न।',
    'आफ्नो स्थानीय क्षेत्रमा उत्पादित तथा निर्मित वस्तुहरूको पहिचान र उपयोग गर्न।',
    'समुदायमा हुने आर्थिक क्रियाकलापको अवलोकन गरी विवरण प्रस्तुत गर्न।',
    'दैनिक जीवनमा प्रयोग हुने वस्तुहरूको उपयोगमा मितव्ययिता अपनाउन।',
    'स्थानीय हाटबजार/बजारमा हुने आर्थिक क्रियाकलापको अवलोकन गरी महत्त्व बताउन।',
  ] },
  { grade: 4, page: 98, domain: 'हाम्रो पृथ्वी', outcomes: [
    'हाम्रो पृथ्वीको सामान्य परिचय दिन।',
    'पृथ्वीबाट हामीले प्राप्त गर्ने विभिन्न साधन स्रोतको पहिचान गर्न।',
    'आफू बसेको स्थानीय तहको भौगोलिक स्वरूप, जनसङ्ख्या र सामाजिक रहनसहनको परिचय दिन।',
    'विपद्को परिचय दिन र सावधानीका उपाय अवलम्बन गर्न।',
    'हाम्रो गाउँ/टोल र विद्यालयको भौगोलिक अवस्थिति पहिचान गरी नक्सामा हुने मुख्य तथ्य सम्बन्धमा जानकारी लिन।',
    'आफू रहेको स्थानीय तह र जिल्लाको नक्सा उतार गरी सङ्केतमा देखाउन।',
  ] },
  { grade: 5, page: 99, domain: 'हामी र हाम्रो समुदाय', outcomes: [
    'समुदायको विकासका लागि सञ्चालित सामुदायिक कार्यहरू पहिचान गरी तिनीहरूको महत्त्व बताउन।',
    'आफ्नो समुदायमा सञ्चालित विभिन्न किसिमका सामुदायिक कार्यहरूमा सहयोग गर्न र सहभागी हुन।',
    'समुदायमा सामाजिक सम्बन्धको आवश्यकता बताउन र असल सामाजिक सम्बन्ध विकासका लागि आवश्यक उपायहरू अवलम्बन गर्न।',
    'समुदायमा प्रचलित विभिन्न पेसा तथा व्यवसायहरू पहिचान गरी ती पेसाका मुख्य कार्य उल्लेख गर्न र सम्मान गर्न।',
  ] },
  { grade: 5, page: 100, domain: 'हाम्रा मानव मूल्य मान्यता', outcomes: [
    'स्थानीय परम्परागत सामाजिक मान्यता तथा प्रचलनहरूको पहिचान गर्न।',
    'स्थानीय भाषा, भेषभूषा, रहनसहन, मेलापर्व र जात्राहरूको परिचय दिई महत्त्व पहिचान गर्न।',
    'आफ्ना समुदायका प्रेरणादायी व्यक्तित्वको पहिचान र योगदानको खोजी गर्न।',
    'अनुशासन तथा असल आचरण पालना गर्न।',
    'राष्ट्रिय विभूतिको सामान्य परिचय दिन र प्रेरणा प्राप्त गर्न।',
  ] },
  { grade: 5, page: 101, domain: 'नागरिक चेतना, कर्तव्य र अधिकार', outcomes: [
    'प्राकृतिक तथा सांस्कृतिक सम्पदाहरूको संरक्षण र संवर्द्धनका लागि भएका स्थानीय प्रयासहरू खोजी गर्न।',
    'परम्परागत रूपमा चलिआएका राम्रा सामाजिक नियमहरूको पालना गर्न।',
    'साथीहरूबिच हुने सानातिना विवादको समाधान गरी शान्तिपूर्ण वातावरण कायम गर्ने कार्यमा सहयोग गर्न।',
    'सडक सुरक्षा तथा ट्राफिक नियमको पालना गर्न र अरूलाई पनि सचेत गराउन।',
    'व्यक्तिगत र पारिवारिक सुरक्षामा सहयोग पुर्‍याउने निकायहरूको पहिचान गर्न।',
  ] },
  { grade: 5, page: 102, domain: 'सामाजिक समस्या र समाधान', outcomes: [
    'असल समाजको निर्माणमा सहयोग गर्न।',
    'मादक वा लागुपदार्थ सेवनबाट हुने असर बताउन र सचेत रहन।',
    'समाजमा चोरी, डकैती जस्ता घटनाबाट सुरक्षित रहन।',
    'सामाजिक समस्या समाधान गर्ने कार्यमा संलग्न सङ्घसंस्थाहरूको योगदान बताउन।',
  ] },
  { grade: 5, page: 103, domain: 'हाम्रो विगत', outcomes: [
    'आफू रहेको समुदायको विगत र वर्तमान बताउन।',
    'आफ्नो समुदायमा भएका ऐतिहासिक वस्तुहरूको खोजी तथा संरक्षण कार्यमा सहभागी हुन।',
    'नेपाल शब्दको उत्पत्तिसम्बन्धी विभिन्न किंवदन्तीहरू बताउन।',
  ] },
  { grade: 5, page: 104, domain: 'हाम्रा आर्थिक क्रियाकलाप', outcomes: [
    'आफ्नो समुदाय र क्षेत्रका मानिसले गर्ने श्रम/कामको सम्मान र सहयोग गर्न।',
    'आफ्नो स्थानीय तहभित्रका आर्थिक क्रियाकलापको पहिचान गर्न र महत्त्व बताउन।',
    'स्थानीय समुदायमा उत्पादन हुने वस्तुहरूको सूची तयार गर्न र बिक्री गर्ने बजारको नाम उल्लेख गर्न।',
    'हाम्रो देशका प्रमुख आर्थिक क्रियाकलाप उल्लेख गर्न।',
    'स्वदेशमा उत्पादित तथा निर्मित वस्तुहरूको उपयोगप्रति सचेत रहन।',
  ] },
  { grade: 5, page: 105, domain: 'हाम्रो पृथ्वी', outcomes: [
    'सौर्यमण्डल, ग्रह र उपग्रहको सामान्य परिचय दिन।',
    'पृथ्वीको बनोटको परिचय दिन।',
    'नेपालको प्राकृतिक स्वरूप, हावापानी, वनस्पति, जनसङ्ख्या र सामाजिक जनजीवन उल्लेख गर्न।',
    'स्थानीय विपद्को पहिचान गर्न र सावधानीका उपाय अपनाउन।',
    'आफू रहेको प्रदेशको नक्सा उतार गरी आफ्नो जिल्ला र स्थानीय तह देखाउन।',
    'नेपालको नक्सा अध्ययन र प्रयोग गर्न।',
  ] },
];
const gradeFourFiveSocialStudiesLearningOutcomes = gradeFourFiveSocialStudiesRows.flatMap((group) =>
  group.outcomes.map((indicator, index) => ({
    outcomeCode: 'CDC-G' + group.grade + '-SOC-P' + String(group.page).padStart(3, '0') + '-' + String(index + 1).padStart(2, '0'),
    sourceCode: 'CDC-STUDENT-ASSESSMENT-GUIDE-G4-5-2083', sourceVersion: '2083',
    grade: group.grade, subjectCode: 'SOC', subjectName: 'Social Studies and Human Values Education',
    themeTitle: group.domain, indicator,
    suggestedAssessmentTasks: ['Community or local-context inquiry', 'Oral explanation or written reflection'],
    suggestedAssessmentTools: ['Observation checklist', 'Student work sample', 'Oral questions'],
    sourceLocation: { pdfPage: group.page, section: 'Grade ' + group.grade + ' Social Studies and Human Values Education assessment form: ' + group.domain + '; first-pass transcription' },
  })),
);


const gradeFourFiveScienceRows: Array<{ grade: number; page: number; domain: string; outcomes: string[] }> = [
  { grade: 4, page: 106, domain: 'वैज्ञानिक सिकाइ', outcomes: [
    'वैज्ञानिक अध्ययनमा अवलोकन (observation), वर्गीकरण (classification) र परीक्षण (testing) सम्बन्धी सामान्य क्रियाकलापहरू गर्न र तिनको महत्त्व पत्ता लगाउन।',
    'वैज्ञानिक उपकरणहरू चिन्न र तिनीहरूको स्केमाटिक (schematic) चित्र बनाउन।',
    'वैज्ञानिक प्रयोग गर्दा अपनाउनुपर्ने सावधानी बताउन र पालना गर्न।',
    'नापको परिचय दिन र दैनिक जीवनमा नापका उदाहरणहरू खोजी गर्न।',
    'वैज्ञानिक प्रयोगमा नापको महत्त्व बताउन।',
  ] },
  { grade: 4, page: 107, domain: 'सूचना तथा सञ्चार प्रविधि', outcomes: [
    'पत्रपत्रिका, चिठी, सूचनापाटी, टिभी, रेडियो, टेलिफोन र मोबाइल फोनलाई सूचना तथा सञ्चारका स्रोतका रूपमा पहिचान गर्न।',
    'कम्प्युटरको सामान्य परिचयसहित यसको प्रयोगका उदाहरणहरू खोजी गर्न।',
    'Paint software र typing software चलाउन।',
    'कम्प्युटर तथा मोबाइल फोन प्रयोग गर्दा व्यक्तिगत सुरक्षाका उपायहरू अपनाउन तथा कम्प्युटर सुरक्षाका उपायहरू अवलम्बन गर्न।',
    'इन्टरनेटबाट सूचना तथा जानकारीहरू खोज्न।',
  ] },
  { grade: 4, page: 108, domain: 'जीव र वातावरण', outcomes: [
    'जीवहरूलाई असर पार्ने वातावरणीय तत्त्वहरू (प्रकाश, ताप, हावा, पानी, माटो र अन्य जीवहरू) पहिचान गर्न।',
    'जीव र वातावरणीय तत्त्वहरूबिचको अन्तरसम्बन्ध वर्णन गर्न।',
    'मानिस र अन्य जीवहरूको सङ्ख्यावृद्धिले वातावरणमा पार्ने असर बताउन।',
  ] },
  { grade: 4, page: 109, domain: 'जीवहरूको वर्गीकरण', outcomes: [
    'मेरुदण्ड भएका र नभएका जनावरहरूको पहिचान गर्न।',
    'फुल पार्ने र बच्चा जन्माउने जनावरहरू पहिचान गर्न र विशेषताका आधारमा तिनीहरूबिच भिन्नता छुट्याउन।',
    'जमिनमा बस्ने र पानीमा बस्ने जनावरहरू चिन्न र तिनीहरूका विशेषता पहिचान गरी तुलना गर्न।',
    'विभिन्न किसिमका बिरुवाका भागहरू चिन्न तथा तिनीहरूको चित्र कोरी विभिन्न भागको नामाङ्कन गर्न।',
    'बिरुवाहरूलाई झारपात, बुट्यान र रुखमा वर्गीकरण गर्न र तिनीहरूबिच भिन्नता छुट्याउन।',
    'जमिनमा पाइने र पानीमा पाइने बिरुवाहरू चिन्न र तिनीहरूको विशेषता पहिचान गरी तुलना गर्न।',
  ] },
  { grade: 4, page: 110, domain: 'जीवन प्रक्रिया', outcomes: [
    'जनावरका विकासका चरणहरू वर्णन गर्न।',
    'पुतलीको जीवनचक्रको विभिन्न अवस्था अवलोकन गरी पहिचान गर्न र ती अवस्थाहरूको वर्णन गर्न।',
    'बिउबाट बिरुवा हुर्काउन र विभिन्न चरणहरू अवलोकन गरी वर्णन गर्न।',
  ] },
  { grade: 4, page: 111, domain: 'पदार्थ', outcomes: [
    'पानीका गुणहरू पहिचान गर्न।',
    'पानीको तीन अवस्था चिन्न र पानीको अवस्था परिवर्तन प्रक्रियामा तापको भूमिका उल्लेख गर्न।',
    'वाष्पीकरण, द्रवीकरण, जम्ने र पग्लने प्रक्रियाको अवलोकन गरी वर्णन गर्न।',
    'जलचक्र प्रक्रियाको नमुना तयार गरी प्रदर्शन गर्न।',
    'पानीको भौतिक गुणमा हुने अनिच्छित परिवर्तनलाई जल प्रदूषणका रूपमा व्याख्या गर्न।',
    'आफ्नो क्षेत्र वरपर रहेको पानीका स्रोतहरू प्रदूषित हुनुका कारणहरू र प्रदूषण कम गर्न अपनाइएका वा अपनाउन सकिने उपायहरू खोजी गर्न।',
    'पानीघट्ट र जलविद्युत् जस्ता प्रविधिमा पानीको प्रयोग बताउन।',
    'पानीको स्रोतको संरक्षण गर्ने उपाय बताउन।',
    'हावालाई विभिन्न ग्यासहरू, पानीको वाष्प तथा धूलाका कणहरूसहितको मिश्रणका रूपमा परिभाषित गर्न।',
    'हावाका भौतिक गुणहरू पहिचान र हावाको उपयोगिता उदाहरणसहित व्याख्या गर्न।',
    'वरपरको हावाको गुणमा हुने अनिच्छित परिवर्तनलाई वायु प्रदूषणका रूपमा परिभाषित गर्न।',
    'स्थानीय स्तरमा वायु प्रदूषणका कारण, असर र न्यूनीकरण गर्ने उपायहरू प्रस्तुत गर्न।',
    'चट्टान पहिचान गर्न तथा कडा र नरम चट्टानमा वर्गीकरण गर्न।',
    'चट्टानका भौतिक गुणहरू र साधारण उपयोग बताउन।',
  ] },
  { grade: 4, page: 113, domain: 'दैनिक जीवनमा शक्ति', outcomes: [
    'शक्तिलाई काम गर्न सक्ने क्षमताका रूपमा उदाहरणसहित परिभाषित गर्न।',
    'मानिस, जनावर तथा इन्जिनलाई आवश्यक पर्ने शक्तिका स्रोतहरू पहिचान गर्न।',
    'दैनिक जीवनमा विद्युतको प्रयोगका उदाहरणहरू दिन।',
    'विद्युतका स्रोतहरू चिन्न र बताउन।',
    'चालक (conductor) र अरोधक (insulator) वस्तु छुट्याउन।',
    'चुम्बकको सहायताले चुम्बकीय र अचुम्बकीय वस्तु छुट्याउन।',
    'चुम्बकका गुणहरू प्रदर्शन गर्न र विभिन्न चुम्बकको चुम्बकीय क्षमता तुलना गर्न।',
    'दैनिक जीवनमा चुम्बकको प्रयोग बताउन।',
  ] },
  { grade: 4, page: 114, domain: 'पृथ्वी र अन्तरिक्ष', outcomes: [
    'पृथ्वीको स्वरूप र आकारको वर्णन गर्न।',
    'स्थलमण्डल, जलमण्डल र वायुमण्डलको परिचय दिन।',
    'विभिन्न प्रकारका मौसमको परिचय दिन तथा उक्त मौसममा मानिसका गतिविधिको वर्णन गर्न।',
    'मौसमको पूर्वानुमान गर्न।',
    'प्राकृतिक विपद्को परिचय र असर बताउन तथा तिनीहरूबाट बच्ने उपायहरू अवलम्बन गर्न।',
  ] },
  { grade: 5, page: 115, domain: 'वैज्ञानिक सिकाइ', outcomes: [
    'वैज्ञानिक सिकाइ प्रक्रियाको परिचय दिन।',
    'अवलोकन (observation), प्रयोग (experiment) र सोधखोज (inquiry) सम्बन्धी सामान्य क्रियाकलापहरू गर्न।',
    'वैज्ञानिक अध्ययनमा अवलोकन, प्रयोग र सोधखोजको महत्त्व पत्ता लगाउन।',
    'वैज्ञानिक उपकरणहरूको स्केमाटिक (schematic) चित्र बनाउन र प्रयोग उल्लेख गर्न।',
    'लम्बाइ, पिण्ड र समयलाई क्रमशः मिटर स्केल, तराजु र स्टपवाचले मापन गर्न।',
    'मेजरिङ सिलिन्डरको सहयोगले तरल र ठोस वस्तुको आयतन नाप्न।',
  ] },
  { grade: 5, page: 116, domain: 'सूचना तथा सञ्चार प्रविधि', outcomes: [
    'सञ्चारका विभिन्न स्रोतहरूको उदाहरण दिन र ती स्रोतहरूबाट आवश्यक सूचनाहरू खोजी गर्न।',
    'सञ्चारका प्रकारहरू (व्यक्तिगत सञ्चार, अन्तरव्यक्तिगत सञ्चार, आम सञ्चार) को परिचय दिन र प्रयोग गर्न।',
    'सिकाइका लागि मोबाइल फोनको प्रयोग गर्न।',
    'कम्प्युटर र मानवबिच समानता र भिन्नता छुट्याउन।',
    'वर्ड प्रोसेसर (word processor) को प्रयोग गरी सरल डकुमेन्ट तयार गर्न।',
    'Paint software अभ्यास गर्न र typing software चलाउन।',
  ] },
  { grade: 5, page: 117, domain: 'जीव र वातावरण', outcomes: [
    'जीवहरूलाई ताप र प्रकाश शक्ति आवश्यक पर्छ भन्ने तथ्यलाई तर्कसहित प्रस्तुत गर्न।',
    'वातावरणमा उपलब्ध ऊर्जाका स्रोतहरू पहिचान गर्न।',
    'ऊर्जाको अत्यधिक र अनावश्यक प्रयोगले वातावरणमा पार्ने असरहरू बताउन।',
    'ऊर्जाको अधिक प्रयोगले वातावरणमा पर्ने असर घटाउने उपायहरू बताउन र व्यवहारमा उतार्न।',
  ] },
  { grade: 5, page: 118, domain: 'जीवहरूको वर्गीकरण', outcomes: [
    'मेरुदण्ड भएका जनावरहरूका सामान्य विशेषताहरू वर्णन गर्न।',
    'बिरुवाका बिउ, जरा, डाँठ र पातका लक्षणहरू तुलना गरी तिनीहरूलाई एकदलीय र दुईदलीय समूहमा वर्गीकरण गर्न।',
    'बिरुवाका विभिन्न भाग (जरा, डाँठ, पात, फूल, फल) का कार्यहरू वर्णन गर्न।',
  ] },
  { grade: 5, page: 119, domain: 'जीवन प्रक्रिया', outcomes: [
    'जीवन प्रक्रियाको सामान्य परिचय दिन।',
    'पोषण, निष्कासन, श्वासप्रश्वास, परिवहन र प्रजनन क्रियालाई जीवन प्रक्रियाका रूपमा व्याख्या गर्न।',
    'जीवन प्रक्रियाका आधारमा जनावर र बिरुवाहरूबिच भिन्नता छुट्याउन।',
  ] },
  { grade: 5, page: 120, domain: 'पदार्थ', outcomes: [
    'पिण्ड हुने र ठाउँ ओगट्ने वस्तुलाई पदार्थका रूपमा परिभाषित गर्न।',
    'पदार्थका भौतिक गुणहरूको परीक्षण गर्न।',
    'भौतिक गुणका आधारमा पदार्थहरूलाई ठोस, तरल र ग्यासमा वर्गीकरण गर्न।',
    'ठोस, तरल र ग्यासका भौतिक गुणहरूको तुलनात्मक अध्ययन गर्न।',
    'तापले पदार्थमा पार्ने असरहरूको व्याख्या गर्न।',
    'दैनिक जीवनमा तापका असरको फाइदा र बेफाइदाहरू खोजी गर्न।',
    'विभिन्न पदार्थहरू मिसाई मिश्रण बनाउने र मिश्रणको परिचय दिन।',
    'विभिन्न स्वरूपका मिश्रणहरू (ठोस र ठोस, ठोस र तरल, तरल र तरल, तरल र ग्यास, ग्यास र ग्यास) का उदाहरण दिन।',
    'समान र असमान मिश्रण चिन्ने र तिनीहरूबिच भिन्नता छुट्याउन।',
    'मिश्रण छुट्याउने सामान्य विधिहरू (हातले टिप्ने, थिग्र्याउने र निथार्ने, निफन्ने, चाल्ने, छान्ने) को प्रयोग गरी मिश्रण छुट्याउन र व्याख्या गर्न।',
  ] },
  { grade: 5, page: 121, domain: 'दैनिक जीवनमा शक्ति', outcomes: [
    'प्रकाशका विभिन्न स्रोतहरू पहिचान गर्न।',
    'दृश्य र अदृश्य वस्तुको परिभाषा दिन र त्यस्ता वस्तुहरू चिन्न।',
    'पारदर्शी, अर्धपारदर्शी र अपारदर्शी वस्तु चिन्न र उपयोगिता बताउन।',
    'प्रकाशमा सात रङहरू हुन्छन् भन्ने तथ्य प्रदर्शन गर्न।',
    'ध्वनिलाई वस्तुको कम्पनबाट उत्पन्न हुने शक्तिका रूपमा उदाहरणसहित परिभाषित गर्न।',
    'ध्वनिका विभिन्न स्रोतहरू पहिचान गर्न।',
    'ध्वनिलाई सानो र ठूलो तथा मधुरो र तीव्र ध्वनिका रूपमा वर्गीकरण गर्न।',
    'प्रयोगद्वारा धोरो र तीक्ष्ण ध्वनि उत्पन्न हुने अवस्था पहिचान गर्न।',
    'चर्को आवाजका नकारात्मक असरहरू बताउन।',
    'ध्वनि प्रयोगसम्बन्धी असल आचरण अवलम्बन गर्न।',
    'ड्राइ सेल, स्विच, सुचालक तार र टर्चको चिम वा LED प्रयोग गरी बत्ती बाल्न र यसका आधारमा बन्द र खुला परिपथ वर्णन गर्न।',
    'परिपथमा तार, सेल, चिम र स्विचको कार्य बताउन।',
    'विद्युतको प्रयोग गर्दा अपनाउनुपर्ने सुरक्षाका उपायहरू अवलम्बन गर्न।',
  ] },
  { grade: 5, page: 122, domain: 'पृथ्वी र अन्तरिक्ष', outcomes: [
    'आकाशमा सूर्य, पृथ्वी, चन्द्रमा र अन्य आकाशीय पिण्डहरू रहेको तथ्य बताउन।',
    'पृथ्वीले आफ्नो अक्षमा निरन्तर घुमिरहने प्रक्रिया प्रदर्शन गरी दिन र रात हुने कारण व्याख्या गर्न।',
    'पृथ्वीले सूर्यको वरिपरि र चन्द्रमाले पृथ्वीको वरिपरि परिक्रमा गर्ने प्रक्रिया उपयुक्त मोडेलद्वारा प्रदर्शन गर्न।',
    'चन्द्रमाको आकारमा आउने परिवर्तनहरूको अवलोकन गरी चन्द्रमाको कला सचित्र वर्णन गर्न।',
  ] },
];
const gradeFourFiveScienceLearningOutcomes = gradeFourFiveScienceRows.flatMap((group) =>
  group.outcomes.map((indicator, index) => ({
    outcomeCode: 'CDC-G' + group.grade + '-SCI-P' + String(group.page).padStart(3, '0') + '-' + String(index + 1).padStart(2, '0'),
    sourceCode: 'CDC-STUDENT-ASSESSMENT-GUIDE-G4-5-2083', sourceVersion: '2083',
    grade: group.grade, subjectCode: 'SCI', subjectName: 'Science and Technology',
    themeTitle: group.domain, indicator,
    suggestedAssessmentTasks: ['Scientific observation or investigation', 'Practical demonstration or explanation'],
    suggestedAssessmentTools: ['Observation checklist', 'Practical performance rubric', 'Student work sample'],
    sourceLocation: { pdfPage: group.page, section: 'Grade ' + group.grade + ' Science and Technology assessment form: ' + group.domain + '; first-pass transcription' },
  })),
);


const gradeFourFiveHpeRows: Array<{ grade: number; page: number; domain: string; outcomes: string[] }> = [
  { grade: 4, page: 123, domain: 'व्यक्तिगत स्वच्छता', outcomes: [
    'शरीरको हेरचाह र सरसफाइको आवश्यकता बताउन।',
    'अनुहार, कपाल, हातखुट्टा र नङको सरसफाइ गर्न।',
    'हात धुने तरिका प्रदर्शन गर्न।',
    'उपयुक्त समय र तरिकाबाट दाँत माझ्न।',
    'महिनावारीको परिचय दिन।',
  ] },
  { grade: 4, page: 124, domain: 'वातावरणीय सरसफाइ', outcomes: [
    'वातावरणीय सरसफाइको परिचय दिन।',
    'घर वरपरको वातावरण सफा राख्न।',
    'कक्षाकोठा, विद्यालय र वरपरको वातावरण सरसफाइमा सहभागी हुन।',
    'चर्पी प्रयोगको आवश्यकता र महत्त्व बताउन।',
    'वातावरण प्रदूषणको परिचय र कारण बताउन।',
    'फोहोरमैलाको उचित विसर्जनको अभावमा समस्याहरू पहिचान गर्न।',
  ] },
  { grade: 4, page: 125, domain: 'खाना र पोषण', outcomes: [
    'खानाको परिचय र कार्य बताउन।',
    'स्रोतका आधारमा खानाका आधारभूत प्रकारहरू वर्गीकरण गर्न।',
    'सन्तुलित खानाको परिचय दिन।',
    'स्वस्थकर खानाको छनोट र प्रयोग गर्न।',
    'जङ्क फुडको परिचय दिन।',
    'जङ्क फुडको प्रयोगप्रति सचेत रहन।',
  ] },
  { grade: 4, page: 126, domain: 'रोग, धूमपान र मद्यपान', outcomes: [
    'सरुवा रोगको परिचय दिन।',
    'सरुवा रोग सर्ने माध्यमहरू बताउन।',
    'दूषित खाना र पानीबाट सर्ने रोगको परिचय दिन।',
    'दूषित खाना र पानीबाट सर्ने रोगहरूको रोकथामका उपाय अवलम्बन गर्न।',
    'दूषित हावाबाट सर्ने रोगहरूको परिचय दिन।',
    'दूषित हावाबाट सर्ने रोगहरूको रोकथामका उपायहरू अवलम्बन गर्न।',
    'धूमपानको परिचय दिन।',
    'धूमपानका कारण बताउन।',
    'धूमपानको प्रयोगले व्यक्ति, परिवार र समुदायमा पार्ने असरको सूची बनाउन।',
    'धूमपानबाट बच्ने उपायहरू बताउन।',
  ] },
  { grade: 4, page: 127, domain: 'सुरक्षा र प्राथमिक उपचार', outcomes: [
    'सुरक्षा र सुरक्षा शिक्षाको परिचय दिन।',
    'सुरक्षा शिक्षाको महत्त्व बताउन।',
    'घर, विद्यालय र खेल मैदानमा हुन सक्ने दुर्घटनाबाट बच्ने उपाय अपनाउन।',
    'घाउचोटबाट बच्नका लागि सुरक्षाका उपाय अपनाउन।',
    'पोलाइबाट बच्नका लागि सुरक्षाका उपाय अपनाउन।',
  ] },
  { grade: 4, page: 128, domain: 'कवाज र शारीरिक कसरत', outcomes: [
    'कवाज र शारीरिक कसरतको परिचय दिन।',
    'जोडा फाट, जोडा चाल, अड र सतर्कको अभ्यास गर्न एवम् आदेशअनुसार ठीक किसिमले सो कार्य प्रदर्शन गर्न।',
    'दायाँ फर्क, बायाँ फर्क र पूरा फर्क ठीक किसिमले प्रदर्शन गर्न।',
    'तोकिएको नियमानुसार शारीरिक कसरत गर्न।',
  ] },
  { grade: 4, page: 129, domain: 'एथलेटिक्स र जिम्न्यास्टिक्स', outcomes: [
    '५० मि. र ७५ मि. को दौड ठीक किसिमले प्रदर्शन गर्न।',
    'उफ्रने क्षमता बढाउन हपिङ, दिशा बदली गर्ने हप दौड र जोडीमा खेल्ने स्किपिङको प्रदर्शन गर्न।',
    'दुई हातले बल फ्याँक्ने सिपको प्रदर्शन गर्न।',
    'तोकिएका ठाउँमा बलले निशाना लगाउने सिपको प्रदर्शन गर्न।',
    'ठीक तरिकाले झुल्ने र तन्किने कसरत गर्न।',
    'ठीक तरिकाले तान्ने र लच्किने कसरत गर्न।',
    'ठीक तरिकाले झुन्डिने, चढ्ने र झर्ने कसरत गर्न।',
    'अगाडिबाट बिस्तारै पल्टने सिपको प्रदर्शन गर्न।',
    'दुवै हात र टाउकोले भुइँ टेकी गोडामाथि राखी शरीर सन्तुलनमा राख्न।',
    'पेटले मात्र भुइँ छोई दुवै हात र गोडा सिधा तन्काई शरीर सन्तुलनमा राख्न।',
  ] },
  { grade: 4, page: 130, domain: 'साधारण स्थानीय र बल खेलहरू', outcomes: [
    'साधारण खेलको परिचय दिन।',
    'स्थानीय खेलको परिचय दिन।',
    'ठाउँ विशेषमा खेलिने साधारण खेलहरू नियमानुसार प्रदर्शन गर्न।',
    'स्थानीय खेलहरूको खोजी गर्न र स्थानीय खेलहरूको सिप प्रदर्शन गर्न।',
    'फुटबलमा ट्यापिङ सिपको अभ्यास गर्न र ठीक किसिमले सो सिप प्रदर्शन गर्न।',
    'फुटबलमा पासिङ सिपको अभ्यास गर्न र ठीक किसिमले सो सिप प्रदर्शन गर्न।',
    'बास्केटबलमा पासिङ सिपको अभ्यास गर्न र ठीक किसिमले सो सिप प्रदर्शन गर्न।',
    'बास्केटबलमा क्याचिङ सिपको विकास गर्न।',
    'रिले बलको अभ्यास गर्न र प्रदर्शन गर्न।',
    'डजबेलमा पासिङ सिपको प्रदर्शन गर्न।',
    'डजबेलमा क्याचिङ सिपको प्रदर्शन गर्न।',
    'समूहमा फुटबल, बास्केटबल र डजबेल खेलको प्रदर्शन गर्न।',
  ] },
  { grade: 4, page: 131, domain: 'योग', outcomes: [
    'योगको संक्षिप्त परिचय दिन।',
    'प्राणायामको संक्षिप्त परिचय दिन।',
    'योगासन गर्दा ध्यान दिनुपर्ने पक्ष बताउन।',
    'सुखासनको परिचय दिन र ठीक तरिकाबाट सिप प्रदर्शन गर्न।',
    'वज्रासनको परिचय दिन र ठीक तरिकाबाट सिप प्रदर्शन गर्न।',
    'अर्धहलासनको परिचय दिन र ठीक तरिकाबाट सिप प्रदर्शन गर्न।',
  ] },
  { grade: 4, page: 132, domain: 'रेखाचित्र र रङ', outcomes: [
    'रङको परिचय दिन।',
    'प्राथमिक रङबाट द्वितीय रङको निर्माण गर्न।',
    'विभिन्न प्रकारका रेखाहरूको प्रयोगबाट चित्र निर्माण गर्न।',
    'विभिन्न ज्यामितीय आकारका वस्तुको चित्र कोर्न र त्यसमा छाया दिन।',
    'अवलोकन गरेका वस्तुको चित्र कोर्न र रङ भर्न।',
    'कल्पनामा आधारित र कथामा आधारित चित्र कोर्न र रङ भर्न।',
    'मुहार चित्रको अभ्यास गर्न र रङ भर्न।',
  ] },
  { grade: 4, page: 133, domain: 'छपाइ, माटाको काम, कोलाज र निर्माण कार्य', outcomes: [
    'छपाइको परिचय दिन र विभिन्न किसिमका आकृतिको छपाइ गर्न।',
    'आकृतिमूलक (representational) र आकृतिविहीन (non-representational) प्रिन्टहरू निकाल्न र त्यसको प्रयोग गर्न।',
    'स्टेन्सिल छपाइ गर्न।',
    'कुण्डल (coil) र स्ल्याब विधिबाट विभिन्न आकारमा माटाका नमुना तयार गर्न र रङको प्रयोग गर्न।',
    'तारका टुक्राहरू बङ्ग्याएर विभिन्न साधारण आकृतिहरू निर्माण गर्न।',
    'कागजलाई काटेर वा च्यातेर कुनै वस्तुको नमुना निर्माण गर्न।',
    'खेर फालिने वस्तुहरू सङ्कलन गरी तार, सिन्का, कागज, माटो, गुँद, टेप आदिको प्रयोग गरी जोडेर निर्माण गर्न।',
  ] },
  { grade: 4, page: 134, domain: 'गायन र वादन', outcomes: [
    'राष्ट्रिय गान र कक्षागत गीतलाई लय र ताल मिलाई समूहमा गाउन।',
    'पाठ्यपुस्तकमा समावेश भएका बालगीतमध्ये कुनै एक गीत समूहमा लय मिलाई गाउन।',
    'हार्मोनियम/किबोर्डबाट निस्कने स्वरहरूको स्वर अभ्यास गर्न।',
    'स्थानीय बाजाहरूको पहिचान गर्न।',
    'आफूले कक्षामा गाउन सिकेका गीतमा बज्ने कुनै एउटा ताललाई ताल वाद्यमा बजाउन वा हातमा ताली दिएर सामान्य अभ्यास गर्न।',
  ] },
  { grade: 4, page: 135, domain: 'नृत्य र अभिनय', outcomes: [
    'कक्षागत गीतमा हाउभाउ सहित ताल मिलाई नृत्य गर्न।',
    'आफ्नो कक्षामा गाउन सिकेका बालगीतमध्ये कुनै एक गीतमा लय र तालमा हाउभाउ सहित नृत्य गर्न।',
    'आफ्नो कक्षाका कुनै पनि पाठ्यपुस्तकका कथावस्तुहरूमध्ये कुनै एकलाई एकल रूपमा अभिनय गर्न।',
  ] },
  { grade: 5, page: 136, domain: 'व्यक्तिगत स्वच्छता', outcomes: [
    'ज्ञानेन्द्रियको हेरचाह र सरसफाइ गर्न।',
    'सफा पहिरनको महत्त्व बताउन र प्रयोग गर्न।',
    'आराम, निद्रा र शारीरिक व्यायामको महत्त्व बताउन।',
    'महिनावारी हुँदा अपनाउनुपर्ने स्वस्थकर तथा सुरक्षित व्यवहारहरू उल्लेख गर्न।',
    'महिनावारी स्वच्छतामा परिवार र साथीहरूको भूमिका बताउन।',
  ] },
  { grade: 5, page: 137, domain: 'वातावरणीय सरसफाइ', outcomes: [
    'वातावरणीय सरसफाइको महत्त्व वर्णन गर्न।',
    'पानी शुद्धीकरण गर्ने विधि अवलम्बन गर्न।',
    'वातावरणीय प्रदूषणले स्वास्थ्यमा पार्ने प्रभावहरू बताउन।',
    'वातावरणीय प्रदूषणबाट बच्ने उपायहरू उल्लेख गर्न।',
    'वातावरणीय प्रदूषण न्यूनीकरण गर्ने उपायहरू बताउन।',
    'जैविक र अजैविक फोहोरको व्यवस्थापन गर्न।',
  ] },
  { grade: 5, page: 138, domain: 'खाना र पोषण', outcomes: [
    'पोषण र पोषक तत्त्वको परिचय दिन।',
    'पोषक तत्त्वको कार्य उल्लेख गर्न।',
    'खानेकुराको संरक्षण गर्ने तरिकाहरू बताउन।',
    'स्थानीय स्तरमा उत्पादन हुने खानेकुराको परिचय दिन।',
    'स्थानीय खानेकुराबाट सन्तुलित खानाको छनोट र उपयोग गर्ने तरिका वर्णन गर्न।',
    'जङ्क फुडले स्वास्थ्यमा पार्ने असरहरू बताउन र यसबाट टाढा रहन।',
  ] },
  { grade: 5, page: 139, domain: 'रोग, धूमपान र मद्यपान', outcomes: [
    'प्रत्यक्ष सम्पर्कबाट सर्ने रोगको परिचय दिन।',
    'प्रत्यक्ष सम्पर्कबाट सर्ने रोगको रोकथामका उपाय अपनाउन।',
    'किराको टोकाइबाट सर्ने रोगको परिचय दिन।',
    'किराको टोकाइबाट सर्ने रोगको रोकथामका उपाय अपनाउन।',
    'जनावरको टोकाइबाट सर्ने रोगहरूको परिचय दिन।',
    'जनावरको टोकाइबाट सर्ने रोगको रोकथामका उपाय अपनाउन।',
    'नसर्ने रोगको परिचय र जोखिम तत्त्व एवम् रोकथामका उपाय बताउन।',
    'मद्यपानको परिचय, कारण र असर बताउन।',
    'मद्यपानको प्रयोगले व्यक्ति, परिवार र समुदायमा पार्ने असरको सूची बनाउन।',
    'मद्यपानबाट बच्ने उपायहरू बताउन।',
  ] },
  { grade: 5, page: 140, domain: 'सुरक्षा र प्राथमिक उपचार', outcomes: [
    'सडक दुर्घटना निम्त्याउने सम्भावित खतराबाट सुरक्षित हुने उपायहरू अपनाउन।',
    'कुकुरको टोकाइबाट बच्नका लागि सुरक्षाका उपाय अपनाउन।',
    'पानीमा डुब्नबाट बच्नका लागि सुरक्षाका उपाय अपनाउन।',
    'प्राथमिक उपचारको परिचय दिन।',
    'प्राथमिक उपचार बाकसमा हुनुपर्ने सामग्रीहरू र तिनीहरूको आवश्यकता बताउन।',
  ] },
  { grade: 5, page: 141, domain: 'कवाज र शारीरिक कसरत', outcomes: [
    'कवाज र शारीरिक कसरतको महत्त्व बताउन।',
    'छिटो हिँड, जोडा चाल र अड आदेशानुसार प्रदर्शन गर्न।',
    'दायाँ नजर र सिधा नजर आदेशानुसार प्रदर्शन गर्न।',
    'तोकिएको नियमानुसार शारीरिक कसरतहरू आदेशानुसार प्रदर्शन गर्न।',
  ] },
  { grade: 5, page: 142, domain: 'एथलेटिक्स र जिम्न्यास्टिक्स', outcomes: [
    'उभिएर सुरु गर्ने दौड र समूहमा विभिन्न साधारण दौडको अभ्यास गर्न।',
    'ताल दौडमा क्राउच स्टार्ट गर्ने तरिका प्रदर्शन गर्न।',
    '७५ मि. र १०० मि. दौडको सिप प्रदर्शन गर्न।',
    'कैंची तरिकाको हाइजम्पका सिप प्रदर्शन गर्न।',
    'ठीक तरिकाले लामो उफ्राइका सिप प्रदर्शन गर्न।',
    'क्रस स्किपिङ र घुमाएको लामो डोरीमा समूह स्किपिङ गर्न।',
    'पछाडिबाट बिस्तारै पल्टने सिपको प्रदर्शन गर्न।',
    'बार र पोलमा डोरीमा झुन्डिने र झर्ने सिपको प्रदर्शन गर्न।',
    'छेउबाट मुढो झैँ पल्टने र काँधले टेकेर पल्टने सिपको प्रदर्शन गर्न।',
    'शरीरलाई विभिन्न आकारमा सन्तुलन गराउने सिपको प्रदर्शन गर्न।',
  ] },
  { grade: 5, page: 143, domain: 'साधारण स्थानीय र बल खेलहरू', outcomes: [
    'साधारण खेलको महत्त्व चर्चा गर्न।',
    'स्थानीय खेलको महत्त्व बताउन।',
    'साधारण खेलहरूको अभ्यासमार्फत मनोरञ्जन गर्न।',
    'स्थानीय परिवेशमा खेलिने खेलहरू नियमानुसार अभ्यास गर्न।',
    'फुटबलमा ड्रिब्लिङ सिपको विकास गर्न।',
    'फुटबलमा गोडाको भित्री भागबाट हान्ने सिपको प्रदर्शन गर्न।',
    'फुटबलमा गोडाको बाहिरी भागबाट हान्ने सिपको प्रदर्शन गर्न।',
    'बास्केटबलमा ड्रिब्लिङ सिपको विकास गर्न।',
    'बास्केटबलमा पासिङ सिपको विकास गर्न।',
    'डजबेलमा पासिङ र क्याचिङ सिपको प्रदर्शन गर्न।',
    'डजबेलमा डजिङ सिपको प्रदर्शन गर्न।',
    'समूहमा फुटबल, बास्केटबल र डजबेल खेलको प्रदर्शन गर्न।',
  ] },
  { grade: 5, page: 144, domain: 'योग', outcomes: [
    'प्राणायामको महत्त्व बताउन।',
    'ध्यानको महत्त्व बताउन।',
    'साधारण प्राणायाम र ध्यानको अभ्यास गर्न।',
    'ताडासनको परिचय दिन र ठीक तरिकाबाट सिप प्रदर्शन गर्न।',
    'पर्वतासनको परिचय दिन र ठीक तरिकाबाट सिप प्रदर्शन गर्न।',
    'त्रिकोणासनको परिचय दिन र ठीक तरिकाबाट सिप प्रदर्शन गर्न।',
  ] },
  { grade: 5, page: 145, domain: 'रेखाचित्र र रङ', outcomes: [
    'रेखा चित्र बनाउन आवश्यक आधारभूत पक्षहरूको बारेमा बताउन।',
    'विभिन्न किसिमका आकृतिहरूको आउटलाइन स्केच गर्न।',
    'व्यक्तिगत रूपमा आफूले अनुभव गरेका र कल्पनामा आधारित चित्रको अभ्यास गर्न।',
    'विभिन्न किसिमका पुनरावृत्ति भएका र नभएका बुट्टाहरूको अभ्यास गर्न।',
    'रेखाङ्कन गरिएका स्केचमा रङको प्रयोग गर्न।',
    'विभिन्न प्रकारका वस्तुको अवलोकन गरी चित्र बनाउन र उपयुक्त रङ भर्न।',
    'कुनै विषयवस्तुमाथि सामूहिक रूपमा म्युरल चित्र बनाउन।',
  ] },
  { grade: 5, page: 146, domain: 'छपाइ, माटाको काम, कोलाज र निर्माण कार्य', outcomes: [
    'काठमा भएका विभिन्न रेशा (texture) को पहिचान गर्न।',
    'काठमा भएका विभिन्न रेखाहरूको छापाइ गर्न।',
    'एउटा आकृति छापेपछि त्यसैमाथि उचित तरिकाले खप्टिने छपाइ (overlapping) गर्न।',
    'थप्ने र हटाउने वा झिक्ने विधि (additive and subtractive) बाट माटाका विभिन्न नमुना बनाउन।',
    'उपलब्ध वस्तु तथा खेर गएका वस्तुहरूको प्रयोगबाट कोलाज तयार गर्न।',
    'विभिन्न किसिमका कागज वा चोया वा उपलब्ध स्थानीय वस्तुलाई काटेर/खप्टाएर पुतली बनाएर आफूलाई मन पर्ने वस्तु निर्माण गर्न।',
    'दुई फुर्का/टुक्रा खालका कागज, चोयाबाट बुनाइ कार्य गर्न।',
    'लचकदार वस्तुबाट बुनाइ कार्य गर्न।',
  ] },
  { grade: 5, page: 147, domain: 'गायन र वादन', outcomes: [
    'राष्ट्रिय गान र कक्षागत गीत समूह एवम् एकल रूपमा लय मिलाई गाउन र लयमा गाउन गारो लाग्ने ताल बजाउन।',
    'पाठ्यपुस्तकमा समावेश भएका बालगीतमध्ये कुनै दुई गीतलाई भाका मिलाई गाउन।',
    'हार्मोनियम/किबोर्डबाट निस्कने स्वरहरूको केही अलङ्कारसहित स्वर अभ्यास गर्न।',
    'स्थानीय बाजाहरूको सामान्य परिचय दिन।',
    'अभ्यास गरेका स्वरहरू सुन्दै लयमा गाउन गाली तालबाज वा ताली बजाउन।',
    'कराहा र झ्याउरे ताललाई तालबाजा वा कक्षामा आफूले गाउन सिकेका कुनै दुईवटा गीतमा बज्ने ताललाई तालबाजा वा तालीमा अभ्यास गर्न।',
  ] },
  { grade: 5, page: 148, domain: 'नृत्य र अभिनय', outcomes: [
    'कक्षागत गीतमा हाउभाउसहित ताल मिलाई नृत्य गर्न।',
    'आफ्नो कक्षामा गाउन सिकेका कुनै दुईवटा गीतमा लय र तालमा हाउभाउसहित नृत्य गर्न।',
    'आफ्नो कक्षाका कुनै पनि पाठ्यपुस्तकका कथावस्तुहरूमध्ये कुनै एकलाई एकल तथा समूहमा अभिनय गर्न।',
  ] },
];
const gradeFourFiveHpeLearningOutcomes = gradeFourFiveHpeRows.flatMap((group) =>
  group.outcomes.map((indicator, index) => ({
    outcomeCode: 'CDC-G' + group.grade + '-HPE-P' + String(group.page).padStart(3, '0') + '-' + String(index + 1).padStart(2, '0'),
    sourceCode: 'CDC-STUDENT-ASSESSMENT-GUIDE-G4-5-2083', sourceVersion: '2083',
    grade: group.grade, subjectCode: 'HPE', subjectName: 'Health, Physical Education and Creative Arts',
    themeTitle: group.domain, indicator,
    suggestedAssessmentTasks: group.domain.includes('स्वच्छता') || group.domain.includes('रोग') || group.domain.includes('खाना') ? ['Health practice demonstration', 'Oral explanation or reflection'] : ['Practical skill demonstration', 'Creative performance or product'],
    suggestedAssessmentTools: ['Observation checklist', 'Performance rubric', 'Student work sample'],
    sourceLocation: { pdfPage: group.page, section: 'Grade ' + group.grade + ' Health, Physical Education and Creative Arts assessment form: ' + group.domain + '; first-pass transcription' },
  })),
);


const gradeFiveNepaliRows: Array<{ page: number; theme: string; indicators: string[] }> = [
  { page: 33, theme: 'कविता (गीत/देशप्रेम)', indicators: [
    'सुनाइ पाठका आधारमा प्रतिक्रिया दिन।',
    'पाठको विषयवस्तुमा आधारित खोज तथा प्रस्तुति दिन।',
    'पाठ पढी बोध गर्न।',
    'पाठका आधारमा अनुलेखन गर्न।',
    'लय मिल्ने शब्द पहिचान र प्रयोग गर्न।',
    'नाम र सर्वनामको पहिचान र प्रयोग गर्न।',
  ] },
  { page: 34, theme: 'कथा (सामाजिक)', indicators: [
    'सुनाइ पाठका आधारमा छलफल गर्न।',
    'सन्दर्भका आधारमा समयपालनासम्बन्धी अभिव्यक्ति दिन।',
    'पाठ पढी संरचना पहिचान र विषयबोध गर्न।',
    'पाठका आधारमा समानान्तर कथा लेखन गर्न।',
    'अनुकरणात्मक शब्दको पहिचान र प्रयोग गर्न।',
    'विशेषण शब्दको पहिचान र प्रयोग गर्न।',
  ] },
  { page: 35, theme: 'निबन्ध (सञ्चार)', indicators: [
    'सुनाइ पाठका आधारमा छलफल र प्रश्नोत्तर गर्न।',
    'सन्दर्भका आधारमा उत्साह र कृतज्ञतामा आधारित सञ्चार गर्न।',
    'पाठ पठन गरी संरचना र विषयबोध गर्न।',
    'विषयवस्तुका आधारमा अनुच्छेद लेख्न।',
    'प्राविधिक तथा पारिभाषिक शब्दको पहिचान गरी अर्थबोध र प्रयोग गर्न।',
    'क्रियाको पहिचान र प्रयोग गर्न।',
  ] },
  { page: 36, theme: 'व्यावहारिक लेखन (निवेदन)', indicators: [
    'सुनाइ पाठका आधारमा प्रश्नोत्तर गर्न।',
    'सन्दर्भमा आधारित भई कृतज्ञता प्रकट गर्न।',
    'पाठ पढी संरचना र विषयवस्तु बोध गर्न।',
    'लेखन ढाँचा र शैली अनुकरण गरी निवेदन लेख्न।',
    'मौलिक र आगन्तुक शब्द पहिचान, अर्थबोध र प्रयोग गर्न।',
    'नामयोगी र क्रियाविशेषणको पहिचान र प्रयोग गर्न।',
  ] },
  { page: 37, theme: 'जीवनी (राष्ट्रिय)', indicators: [
    'सुनाइ पाठका आधारमा प्रतिक्रिया दिन।',
    'सन्दर्भका आधारमा आदर्श अनुकरण गर्न।',
    'पाठ पढी विषयवस्तु बोध गर्न।',
    'परिचित व्यक्तिको जीवनी लेख्न।',
    'श्रुतिसमभिन्नार्थी शब्दको पहिचान र प्रयोग गर्न।',
    'निपात, संयोजक र विस्मयादिबोधक शब्द पहिचान र प्रयोग गर्न।',
  ] },
  { page: 38, theme: 'कथा (ऐतिहासिक)', indicators: [
    'सुनाइ पाठका आधारमा प्रतिक्रिया दिन र सारांश कथन गर्न।',
    'सन्दर्भका आधारमा स्वअनुशासन अभिव्यक्त गर्न।',
    'समयबद्ध पठन गरी विषयबोध र सांस्कृतिक मूल्य बोध गर्न।',
    'विषयवस्तुका आधारमा कथापूरण गर्न।',
    'समूहवाचक शब्द पहिचान र प्रयोग गर्न।',
    'उपसर्ग र प्रत्यय लगाई शब्द निर्माण गर्न।',
  ] },
  { page: 39, theme: 'संवाद (कला/संस्कृति)', indicators: [
    'सुनाइ पाठका आधारमा अनुमान र विषयबोध गर्न।',
    'सन्दर्भका आधारमा स्वसंस्कृति वर्णन गर्न।',
    'पाठ पढी सन्दर्भ, आशय र विषयवस्तु बोध गर्न।',
    'विषयवस्तुका आधारमा संवाद लेख्न।',
    'परिमाणबोधक शब्दको पहिचान र प्रयोग गर्न।',
    'लेख्य चिह्नको पहिचान र प्रयोग गर्न।',
  ] },
  { page: 40, theme: 'कविता (सामाजिक)', indicators: [
    'सुनाइ पाठका आधारमा प्रश्नोत्तर गर्न।',
    'सन्दर्भमा आधारित भई नेतृत्व गुण अभिव्यक्त गर्न।',
    'पाठ पढी सन्देश ग्रहण गर्न।',
    'स्वतन्त्र पद्य रचना गर्न।',
    'अनेकार्थी शब्दको पहिचान र प्रयोग गर्न।',
    'पदक्रमको पहिचान र प्रयोग गर्न।',
  ] },
  { page: 41, theme: 'निबन्ध (स्वास्थ्य)', indicators: [
    'सुनाइ पाठका आधारमा मुख्य विषय टिपोट र सार प्रस्तुति गर्न।',
    'सन्दर्भमा आधारित भई आफ्नो रुचि र बानी अभिव्यक्त गर्न।',
    'समयबद्ध पठन गरी संरचना र विषयबोध गर्न।',
    'बुँदामा आधारित निबन्ध लेख्न।',
    'समूहवाचक शब्द पहिचान र प्रयोग गर्न।',
    'वर्तमानकालिक क्रिया र वाक्य पहिचान र प्रयोग गर्न।',
  ] },
  { page: 42, theme: 'कथा (बालमनोविज्ञान)', indicators: [
    'सुनाइ पाठका आधारमा विषयवस्तुको वर्णन गर्न।',
    'सन्दर्भमा आधारित भई सद्भावसम्बन्धी भाषिक कार्य गर्न।',
    'पाठ पढी पात्र, घटना र विषयबोध गर्न।',
    'निर्देशित कथा लेखन गर्न।',
    'लघुतावाची शब्दको पहिचान र प्रयोग गर्न।',
    'भूतकालका क्रिया र वाक्य पहिचान तथा प्रयोग गर्न।',
  ] },
  { page: 43, theme: 'चिठी (घरायसी)', indicators: [
    'सुनाइ पाठमा आधारित भई विषयवस्तु बोध र प्रतिक्रिया व्यक्त गर्न।',
    'सन्दर्भमा आधारित भई समस्या समाधान सिप अभिव्यक्त गर्न।',
    'पाठ पढी संरचना र सन्देश बोध गर्न।',
    'विषयवस्तुका आधारमा प्रत्युत्तर लेख्न।',
    'शिष्टाचारका शब्द पहिचान र प्रयोग गर्न।',
    'भविष्यत् कालका क्रिया तथा वाक्य पहिचान र प्रयोग गर्न।',
  ] },
  { page: 44, theme: 'संस्मरण', indicators: [
    'सुनाइ पाठका आधारमा विषयवस्तुको वर्णन गर्न।',
    'सन्दर्भमा आधारित भई उत्प्रेरणासम्बन्धी भाषिक कार्य गर्न।',
    'समयबद्ध पठन गरी संरचना र सूचना बोध गर्न।',
    'विषयवस्तुका आधारमा अनुच्छेद लेख्न।',
    'खेलकुद/फर्निचर/सवारीसम्बद्ध शब्द पहिचान, वर्गीकरण र प्रयोग गर्न।',
    'कालका अपूर्ण/पूर्ण पक्षका क्रियापद पहिचान र प्रयोग गर्न।',
  ] },
  { page: 45, theme: 'दैनिकी', indicators: [
    'सुनाइ पाठका आधारमा प्रश्नोत्तर गर्न।',
    'सन्दर्भमा आधारित भई स्वअनुभव वर्णन गर्न।',
    'पाठ पढी विषयवस्तु बोध गर्न।',
    'शीर्षकमा आधारित अनुच्छेद लेख्न।',
    'सिङ्गो शब्दको पहिचान र प्रयोग गर्न।',
    'विभक्तिको पहिचान र प्रयोग गर्न।',
  ] },
  { page: 46, theme: 'कविता (प्रकृतिपरक)', indicators: [
    'सुनाइ पाठमा आधारित भई विषयवस्तु बोध गर्न।',
    'सन्दर्भमा आधारित भई स्वज्ञानको प्रयोगसम्बन्धी भाषिक कार्य गर्न।',
    'पाठको ढाँचा र शैली पहिचान गरी लयबोध गर्न।',
    'तोकिएका विषयवस्तुमा आधारित भई पद्य कविता रचना गर्न।',
    'लय मिल्ने शब्द पहिचान र प्रयोग गर्न।',
    'लिङ्ग र वचन सङ्गतियुक्त वाक्य पहिचान र प्रयोग गर्न।',
  ] },
  { page: 47, theme: 'कथा (सामाजिक)', indicators: [
    'सुनाइ पाठका आधारमा तथ्य पहिचान गर्न र प्रतिक्रिया दिन।',
    'सन्दर्भका आधारमा सहकार्यसम्बन्धी भाषिक कार्य गर्न।',
    'पाठ पढी पात्र/घटना/परिवेश/कारण पहिचान गर्न।',
    'निर्देशित तथा स्वतन्त्र कथा लेख्न।',
    'समावेश्य र समावेशक शब्द पहिचान र प्रयोग गर्न।',
    'पुरुष र आदर सङ्गतियुक्त वाक्य पहिचान र प्रयोग गर्न।',
  ] },
];
const gradeFourNepaliTeacherGuideRows: Array<{ day: number; pdfPage: number; printedPage: number; unitCode?: string; themeTitle?: string; outcomes: Array<{ skillArea: string; indicator: string }> }> = [
  {
    day: 1, pdfPage: 6, printedPage: 4,
    outcomes: [
      { skillArea: 'speaking', indicator: 'Identify and describe visuals from the pre-reading section.' },
      { skillArea: 'speaking', indicator: 'Recite the textbook poem with appropriate rhythm.' },
      { skillArea: 'reading', indicator: 'Identify the structure of the textbook poem.' },
      { skillArea: 'speaking', indicator: 'Pronounce new words used in the textbook poem.' },
    ],
  },
  {
    day: 2, pdfPage: 8, printedPage: 6,
    outcomes: [
      { skillArea: 'vocabulary', indicator: 'Understand the meanings of words used in the poem and use them in sentences.' },
      { skillArea: 'reading', indicator: 'Read the textbook poem and demonstrate contextual comprehension.' },
      { skillArea: 'writing', indicator: 'Convert rhythmic lines of the poem into prose.' },
    ],
  },
  {
    day: 3, pdfPage: 10, printedPage: 8,
    outcomes: [
      { skillArea: 'writing', indicator: 'Write the central meaning of the poem “All Are My Teachers”.' },
      { skillArea: 'reading', indicator: 'Answer questions based on the textbook poem.' },
    ],
  },
  {
    day: 4, pdfPage: 12, printedPage: 10,
    outcomes: [
      { skillArea: 'language_structure', indicator: 'Identify words in the poem that have the same sounds and similar structures.' },
      { skillArea: 'language_structure', indicator: 'Identify the letters occurring in the rhyming lines of the poem.' },
    ],
  },
  {
    day: 5, pdfPage: 13, printedPage: 11,
    outcomes: [
      { skillArea: 'writing', indicator: 'Transcribe the specified stanza of the poem.' },
      { skillArea: 'writing', indicator: 'Describe the meaning of the poem.' },
      { skillArea: 'speaking', indicator: 'Express an independent opinion based on the poem.' },
    ],
  },
  {
    day: 6, pdfPage: 15, printedPage: 13,
    outcomes: [
      { skillArea: 'writing', indicator: 'Take notes on the content of the specified poem.' },
      { skillArea: 'speaking', indicator: 'Present a self-introduction.' },
    ],
  },
  {
    day: 7, pdfPage: 17, printedPage: 15,
    outcomes: [
      { skillArea: 'language_structure', indicator: 'Identify and use nouns in response to a specified question.' },
    ],
  },
  {
    day: 8, pdfPage: 18, printedPage: 16,
    outcomes: [
      { skillArea: 'language_structure', indicator: 'Identify and use pronouns in response to a specified question.' },
    ],
  },
  {
    day: 9, pdfPage: 19, printedPage: 17,
    outcomes: [
      { skillArea: 'language_structure', indicator: 'Identify words containing the short-i vowel sign at the beginning or end of a word.' },
    ],
  },
  {
    day: 10, pdfPage: 20, printedPage: 18,
    outcomes: [
      { skillArea: 'listening', indicator: 'Respond orally to questions and discussion based on the listening text.' },
      { skillArea: 'writing', indicator: 'Write words or text from dictation.' },
      { skillArea: 'speaking', indicator: 'Present lessons drawn from the crow, dog, ant and moon in the listening text.' },
    ],
  },
  {
    day: 11, pdfPage: 21, printedPage: 19,
    outcomes: [
      { skillArea: 'speaking', indicator: 'Present a prepared project clearly to classmates.' },
      { skillArea: 'speaking', indicator: 'Explain lessons learned from the crow, dog, ant and moon.' },
    ],
  },
  {
    day: 1, pdfPage: 23, printedPage: 22, unitCode: 'MURTI', themeTitle: 'सुनको मूर्ति',
    outcomes: [
      { skillArea: 'reading', indicator: 'Identify the context of the story and discuss it.' },
      { skillArea: 'reading', indicator: 'Read paragraphs 1–5 aloud at an appropriate pace, observing pauses and punctuation.' },
      { skillArea: 'vocabulary', indicator: 'Pronounce lesson vocabulary, explain its meaning and use it in sentences.' },
    ],
  },
  {
    day: 2, pdfPage: 25, printedPage: 24, unitCode: 'MURTI', themeTitle: 'सुनको मूर्ति',
    outcomes: [
      { skillArea: 'reading', indicator: 'Read the specified paragraphs silently and demonstrate comprehension.' },
      { skillArea: 'vocabulary', indicator: 'Pronounce lesson words, explain their meanings and use them in sentences.' },
      { skillArea: 'reading', indicator: 'Answer comprehension questions based on the specified story passage.' },
    ],
  },
  {
    day: 3, pdfPage: 26, printedPage: 25, unitCode: 'MURTI', themeTitle: 'सुनको मूर्ति',
    outcomes: [
      { skillArea: 'reading', indicator: 'Identify the structure of the story.' },
      { skillArea: 'reading', indicator: 'Identify the events in the textbook story.' },
      { skillArea: 'writing', indicator: 'Write an introduction or description of a character in the story.' },
    ],
  },
  {
    day: 4, pdfPage: 27, printedPage: 26, unitCode: 'MURTI', themeTitle: 'सुनको मूर्ति',
    outcomes: [
      { skillArea: 'writing', indicator: 'Write a summary of the story.' },
      { skillArea: 'writing', indicator: 'Write the message or lesson conveyed by the story.' },
    ],
  },
  {
    day: 5, pdfPage: 28, printedPage: 27, unitCode: 'MURTI', themeTitle: 'सुनको मूर्ति',
    outcomes: [
      { skillArea: 'vocabulary', indicator: 'Identify and use synonyms and antonyms.' },
    ],
  },
  {
    day: 6, pdfPage: 29, printedPage: 28, unitCode: 'MURTI', themeTitle: 'सुनको मूर्ति',
    outcomes: [
      { skillArea: 'writing', indicator: 'Make an inference, develop an opinion and write a response based on the context.' },
      { skillArea: 'writing', indicator: 'Construct questions based on the specified story.' },
    ],
  },
  {
    day: 7, pdfPage: 30, printedPage: 29, unitCode: 'MURTI', themeTitle: 'सुनको मूर्ति',
    outcomes: [
      { skillArea: 'speaking', indicator: 'Demonstrate respectful greetings and hospitality through role-play appropriate to the context.' },
    ],
  },
  {
    day: 8, pdfPage: 31, printedPage: 30, unitCode: 'MURTI', themeTitle: 'सुनको मूर्ति',
    outcomes: [
      { skillArea: 'language_structure', indicator: 'Identify and use adjectives based on the specified questions.' },
    ],
  },
  {
    day: 9, pdfPage: 33, printedPage: 32, unitCode: 'MURTI', themeTitle: 'सुनको मूर्ति',
    outcomes: [
      { skillArea: 'listening', indicator: 'Write dictated text after listening to the specified passage.' },
      { skillArea: 'language_structure', indicator: 'Identify and use words containing the short-u vowel sign.' },
    ],
  },
  {
    day: 10, pdfPage: 34, printedPage: 33, unitCode: 'MURTI', themeTitle: 'सुनको मूर्ति',
    outcomes: [
      { skillArea: 'listening', indicator: 'Answer comprehension questions based on the listening passage.' },
      { skillArea: 'writing', indicator: 'Write a guided story using the specified prompts.' },
    ],
  },
  {
    day: 11, pdfPage: 35, printedPage: 34, unitCode: 'MURTI', themeTitle: 'सुनको मूर्ति',
    outcomes: [
      { skillArea: 'writing', indicator: 'Write a story based on guided points.' },
      { skillArea: 'speaking', indicator: 'Tell a picture story and express ideas about the sequence of pictures.' },
    ],
  },
  {
    day: 1, pdfPage: 37, printedPage: 35, unitCode: 'BOOK', themeTitle: 'मलाई पुस्तक मन पर्छ',
    outcomes: [
      { skillArea: 'speaking', indicator: 'Observe the pre-reading pictures and discuss them.' },
      { skillArea: 'reading', indicator: 'Read the specified essay paragraphs aloud.' },
      { skillArea: 'vocabulary', indicator: 'Pronounce lesson words, explain their meanings and use them in sentences.' },
    ],
  },
  {
    day: 2, pdfPage: 39, printedPage: 37, unitCode: 'BOOK', themeTitle: 'मलाई पुस्तक मन पर्छ',
    outcomes: [
      { skillArea: 'reading', indicator: 'Read the specified essay aloud within the given time.' },
      { skillArea: 'reading', indicator: 'Read the essay in pairs.' },
      { skillArea: 'vocabulary', indicator: 'Pronounce lesson words, explain their meanings and use them in sentences.' },
    ],
  },
  {
    day: 3, pdfPage: 40, printedPage: 38, unitCode: 'BOOK', themeTitle: 'मलाई पुस्तक मन पर्छ',
    outcomes: [
      { skillArea: 'reading', indicator: 'Read the essay silently and answer comprehension questions.' },
      { skillArea: 'writing', indicator: 'Note the main points of the essay.' },
    ],
  },
  {
    day: 4, pdfPage: 41, printedPage: 39, unitCode: 'BOOK', themeTitle: 'मलाई पुस्तक मन पर्छ',
    outcomes: [
      { skillArea: 'reading', indicator: 'Identify the structure of the essay and answer questions about its structure.' },
    ],
  },
  {
    day: 5, pdfPage: 42, printedPage: 40, unitCode: 'BOOK', themeTitle: 'मलाई पुस्तक मन पर्छ',
    outcomes: [
      { skillArea: 'vocabulary', indicator: 'Identify and use multiple-meaning words in context.' },
    ],
  },
  {
    day: 6, pdfPage: 43, printedPage: 41, unitCode: 'BOOK', themeTitle: 'मलाई पुस्तक मन पर्छ',
    outcomes: [
      { skillArea: 'writing', indicator: 'Form new words by adding or removing letters.' },
      { skillArea: 'writing', indicator: 'Write concise answers to questions based on the essay.' },
    ],
  },
  {
    day: 7, pdfPage: 44, printedPage: 42, unitCode: 'BOOK', themeTitle: 'मलाई पुस्तक मन पर्छ',
    outcomes: [
      { skillArea: 'writing', indicator: 'Construct questions based on the specified content.' },
      { skillArea: 'writing', indicator: 'Write a summary of the specified essay.' },
    ],
  },
  {
    day: 8, pdfPage: 45, printedPage: 43, unitCode: 'BOOK', themeTitle: 'मलाई पुस्तक मन पर्छ',
    outcomes: [
      { skillArea: 'writing', indicator: 'Compose a paragraph on a given topic.' },
    ],
  },
  {
    day: 9, pdfPage: 48, printedPage: 46, unitCode: 'BOOK', themeTitle: 'मलाई पुस्तक मन पर्छ',
    outcomes: [
      { skillArea: 'speaking', indicator: 'Deliver a welcome address with role-play.' },
      { skillArea: 'language_structure', indicator: 'Identify and use words containing the long-i vowel sign at the beginning, middle or end.' },
    ],
  },
  {
    day: 10, pdfPage: 49, printedPage: 47, unitCode: 'BOOK', themeTitle: 'मलाई पुस्तक मन पर्छ',
    outcomes: [
      { skillArea: 'language_structure', indicator: 'Identify and use verbs based on the specified questions.' },
    ],
  },
  {
    day: 11, pdfPage: 51, printedPage: 49, unitCode: 'BOOK', themeTitle: 'मलाई पुस्तक मन पर्छ',
    outcomes: [
      { skillArea: 'listening', indicator: 'Listen to the listening passage and answer oral questions.' },
      { skillArea: 'listening', indicator: 'Listen to a children’s programme and discuss its content.' },
    ],
  },
  {
    day: 12, pdfPage: 52, printedPage: 50, unitCode: 'BOOK', themeTitle: 'मलाई पुस्तक मन पर्छ',
    outcomes: [
      { skillArea: 'writing', indicator: 'Compose a paragraph on the specified topic.' },
    ],
  },
  {
    day: 1, pdfPage: 54, printedPage: 52, unitCode: 'LETTER', themeTitle: 'साथीलाई चिठी',
    outcomes: [
      { skillArea: 'speaking', indicator: 'Observe the pre-reading visuals and discuss them.' },
      { skillArea: 'reading', indicator: 'Read the textbook letter aloud.' },
      { skillArea: 'vocabulary', indicator: 'Pronounce lesson words, explain their meanings and use them in sentences.' },
    ],
  },
  {
    day: 2, pdfPage: 56, printedPage: 54, unitCode: 'LETTER', themeTitle: 'साथीलाई चिठी',
    outcomes: [
      { skillArea: 'reading', indicator: 'Read the specified letter silently.' },
      { skillArea: 'reading', indicator: 'Answer oral and written comprehension questions based on the letter.' },
      { skillArea: 'writing', indicator: 'Identify the letter format and write a letter by imitating its style.' },
    ],
  },
  {
    day: 3, pdfPage: 57, printedPage: 55, unitCode: 'LETTER', themeTitle: 'साथीलाई चिठी',
    outcomes: [
      { skillArea: 'writing', indicator: 'Transcribe the specified paragraphs of the textbook letter accurately and legibly.' },
      { skillArea: 'writing', indicator: 'Write a reply to the letter in the textbook, following the letter structure.' },
    ],
  },
  {
    day: 4, pdfPage: 58, printedPage: 56, unitCode: 'LETTER', themeTitle: 'साथीलाई चिठी',
    outcomes: [
      { skillArea: 'vocabulary', indicator: 'Identify and use words of courtesy and forms of address appropriately in letters.' },
      { skillArea: 'writing', indicator: 'Write concise answers to the specified comprehension questions.' },
    ],
  },
  {
    day: 5, pdfPage: 59, printedPage: 57, unitCode: 'LETTER', themeTitle: 'साथीलाई चिठी',
    outcomes: [
      { skillArea: 'writing', indicator: 'Construct questions based on the specified letter and its content.' },
      { skillArea: 'writing', indicator: 'Write a letter on a specified topic using an appropriate structure and style.' },
    ],
  },
  {
    day: 6, pdfPage: 61, printedPage: 59, unitCode: 'LETTER', themeTitle: 'साथीलाई चिठी',
    outcomes: [
      { skillArea: 'writing', indicator: 'Compose and present a congratulatory or good-wishes message on a specified topic.' },
      { skillArea: 'language_structure', indicator: 'Identify and use words containing the short-u vowel sign.' },
    ],
  },
  {
    day: 7, pdfPage: 63, printedPage: 61, unitCode: 'LETTER', themeTitle: 'साथीलाई चिठी',
    outcomes: [
      { skillArea: 'language_structure', indicator: 'Identify and use postpositions, conjunctions and particles in context.' },
    ],
  },
  {
    day: 8, pdfPage: 64, printedPage: 62, unitCode: 'LETTER', themeTitle: 'साथीलाई चिठी',
    outcomes: [
      { skillArea: 'listening', indicator: 'Listen to the specified passage, answer oral questions and give a response.' },
      { skillArea: 'listening', indicator: 'Listen to a news item from an electronic source and present its key information.' },
    ],
  },
  {
    day: 1, pdfPage: 67, printedPage: 65, unitCode: 'SPORTS', themeTitle: 'खेलकुदको महत्व',
    outcomes: [
      { skillArea: 'speaking', indicator: 'Observe pictures of different sports and discuss what they show.' },
      { skillArea: 'reading', indicator: 'Read the specified dialogue aloud with appropriate pace and expression.' },
      { skillArea: 'vocabulary', indicator: 'Pronounce lesson words, explain their meanings and use them in sentences.' },
    ],
  },
  {
    day: 2, pdfPage: 69, printedPage: 67, unitCode: 'SPORTS', themeTitle: 'खेलकुदको महत्व',
    outcomes: [
      { skillArea: 'speaking', indicator: 'Read and perform the specified dialogue through role-play using appropriate gestures and expressions.' },
    ],
  },
  {
    day: 3, pdfPage: 70, printedPage: 68, unitCode: 'SPORTS', themeTitle: 'खेलकुदको महत्व',
    outcomes: [
      { skillArea: 'speaking', indicator: 'Identify the speakers in the dialogue, support an opinion with reasons and present ideas about the topic.' },
      { skillArea: 'speaking', indicator: 'Present the main points or summary of the dialogue.' },
    ],
  },
  {
    day: 4, pdfPage: 71, printedPage: 69, unitCode: 'SPORTS', themeTitle: 'खेलकुदको महत्व',
    outcomes: [
      { skillArea: 'reading', indicator: 'Demonstrate comprehension of the specified dialogue and answer questions about its content.' },
    ],
  },
  {
    day: 5, pdfPage: 72, printedPage: 70, unitCode: 'SPORTS', themeTitle: 'खेलकुदको महत्व',
    outcomes: [
      { skillArea: 'vocabulary', indicator: 'Identify and use homophones with different meanings in context.' },
      { skillArea: 'listening', indicator: 'Listen to a specified paragraph and identify homophones heard in it.' },
    ],
  },
  {
    day: 6, pdfPage: 74, printedPage: 72, unitCode: 'SPORTS', themeTitle: 'खेलकुदको महत्व',
    outcomes: [
      { skillArea: 'writing', indicator: 'Complete a paragraph based on the specified prompts or questions.' },
      { skillArea: 'writing', indicator: 'Construct questions based on the specified lesson text.' },
      { skillArea: 'creative_expression', indicator: 'Represent the specified content through a drawing.' },
    ],
  },
  {
    day: 7, pdfPage: 75, printedPage: 73, unitCode: 'SPORTS', themeTitle: 'खेलकुदको महत्व',
    outcomes: [
      { skillArea: 'writing', indicator: 'Write a dialogue on a specified topic.' },
      { skillArea: 'speaking', indicator: 'Perform a role-play based on a specified situation and respond to others’ performances.' },
    ],
  },
  {
    day: 8, pdfPage: 77, printedPage: 75, unitCode: 'SPORTS', themeTitle: 'खेलकुदको महत्व',
    outcomes: [
      { skillArea: 'language_structure', indicator: 'Identify and classify nouns, pronouns, adjectives and verbs.' },
      { skillArea: 'language_structure', indicator: 'Identify and correctly use words containing ब and व.' },
      { skillArea: 'writing', indicator: 'Compose a paragraph on the specified topic.' },
    ],
  },
  {
    day: 9, pdfPage: 78, printedPage: 76, unitCode: 'SPORTS', themeTitle: 'खेलकुदको महत्व',
    outcomes: [
      { skillArea: 'listening', indicator: 'Listen to the specified passage, answer oral questions and distinguish true from false statements.' },
      { skillArea: 'writing', indicator: 'Present a paragraph composed on the specified topic as a project task.' },
    ],
  },
  {
    day: 1, pdfPage: 80, printedPage: 78, unitCode: 'LIE', themeTitle: 'भुटको परिणाम',
    outcomes: [
      { skillArea: 'speaking', indicator: 'Discuss the story topic and answer questions based on its content.' },
      { skillArea: 'reading', indicator: 'Read the specified story paragraphs aloud with appropriate pace, pauses and expression.' },
      { skillArea: 'vocabulary', indicator: 'Pronounce the specified story words accurately.' },
      { skillArea: 'vocabulary', indicator: 'Understand the meanings of specified story words and use them in sentences.' },
      { skillArea: 'reading', indicator: 'Answer comprehension questions based on the first paragraph of the story.' },
    ],
  },
  {
    day: 2, pdfPage: 82, printedPage: 80, unitCode: 'LIE', themeTitle: 'भुटको परिणाम',
    outcomes: [
      { skillArea: 'reading', indicator: 'Read the specified story paragraphs aloud with appropriate pace, pauses and expression.' },
      { skillArea: 'vocabulary', indicator: 'Pronounce the specified story words accurately.' },
      { skillArea: 'vocabulary', indicator: 'Understand the meanings of specified story words and use them in sentences.' },
      { skillArea: 'reading', indicator: 'Answer comprehension questions based on the story.' },
    ],
  },
  {
    day: 3, pdfPage: 84, printedPage: 82, unitCode: 'LIE', themeTitle: 'भुटको परिणाम',
    outcomes: [
      { skillArea: 'reading', indicator: 'Read the specified story paragraphs aloud with appropriate pace, pauses and expression.' },
      { skillArea: 'vocabulary', indicator: 'Pronounce the specified story words accurately.' },
      { skillArea: 'vocabulary', indicator: 'Understand the meanings of specified story words and use them in sentences.' },
    ],
  },
  {
    day: 4, pdfPage: 85, printedPage: 83, unitCode: 'LIE', themeTitle: 'भुटको परिणाम',
    outcomes: [
      { skillArea: 'vocabulary', indicator: 'Understand the meanings of lesson words and use them appropriately.' },
      { skillArea: 'vocabulary', indicator: 'Identify, understand and use words associated with social and community contexts.' },
    ],
  },
  {
    day: 5, pdfPage: 87, printedPage: 85, unitCode: 'LIE', themeTitle: 'भुटको परिणाम',
    outcomes: [
      { skillArea: 'reading', indicator: 'Identify paragraphs and the sentences within each paragraph.' },
      { skillArea: 'reading', indicator: 'Identify the structure of the textbook story.' },
      { skillArea: 'speaking', indicator: 'Describe a story character based on the content of the text.' },
    ],
  },
  {
    day: 6, pdfPage: 88, printedPage: 86, unitCode: 'LIE', themeTitle: 'भुटको परिणाम',
    outcomes: [
      { skillArea: 'reading', indicator: 'Read the specified story paragraph silently.' },
      { skillArea: 'reading', indicator: 'Read the specified story paragraph rapidly and accurately.' },
      { skillArea: 'writing', indicator: 'Write the specified story paragraph from dictation.' },
    ],
  },
  {
    day: 7, pdfPage: 89, printedPage: 87, unitCode: 'LIE', themeTitle: 'भुटको परिणाम',
    outcomes: [
      { skillArea: 'writing', indicator: 'Write a summary of the textbook story.' },
      { skillArea: 'writing', indicator: 'Arrange the events of the story in the correct sequence.' },
    ],
  },
  {
    day: 8, pdfPage: 92, printedPage: 90, unitCode: 'LIE', themeTitle: 'भुटको परिणाम',
    outcomes: [
      { skillArea: 'writing', indicator: 'Write a guided story based on the points provided.' },
    ],
  },
  {
    day: 9, pdfPage: 93, printedPage: 91, unitCode: 'LIE', themeTitle: 'भुटको परिणाम',
    outcomes: [
      { skillArea: 'speaking', indicator: 'Interpret a given picture and describe it orally and in writing.' },
      { skillArea: 'speaking', indicator: 'Describe one’s own culture and way of life.' },
      { skillArea: 'speaking', indicator: 'Hold a conversation based on different topics and situations.' },
    ],
  },
  {
    day: 10, pdfPage: 95, printedPage: 93, unitCode: 'LIE', themeTitle: 'भुटको परिणाम',
    outcomes: [
      { skillArea: 'language_structure', indicator: 'Identify and correctly use full stops, commas, question marks and exclamation marks.' },
      { skillArea: 'language_structure', indicator: 'Form new words by adding prefixes and suffixes.' },
    ],
  },
  {
    day: 11, pdfPage: 98, printedPage: 96, unitCode: 'LIE', themeTitle: 'भुटको परिणाम',
    outcomes: [
      { skillArea: 'language_structure', indicator: 'Identify and use the letters य and ए correctly in words.' },
      { skillArea: 'listening', indicator: 'Listen to the specified passage and answer comprehension questions.' },
      { skillArea: 'speaking', indicator: 'Give an oral presentation based on a specified topic.' },
      { skillArea: 'information_literacy', indicator: 'Collect notices published by the school.' },
    ],
  },
  {
    day: 12, pdfPage: 99, printedPage: 97, unitCode: 'LIE', themeTitle: 'भुटको परिणाम',
    outcomes: [
      { skillArea: 'information_literacy', indicator: 'Collect different types of notices and information.' },
      { skillArea: 'writing', indicator: 'Present collected information and write a notice based on it.' },
    ],
  },
  {
    day: 1, pdfPage: 102, printedPage: 100, unitCode: 'MAHAVIR', themeTitle: 'समाजसेवी महावीर पुन',
    outcomes: [
      { skillArea: 'speaking', indicator: 'Understand and describe the given picture.' },
      { skillArea: 'speaking', indicator: 'Discuss the lesson topic and respond to related questions.' },
      { skillArea: 'reading', indicator: 'Read the specified biography paragraphs aloud with appropriate pace and pauses.' },
      { skillArea: 'vocabulary', indicator: 'Understand new biography words and use them in sentences.' },
      { skillArea: 'reading', indicator: 'Answer comprehension questions based on the biography.' },
    ],
  },
  {
    day: 2, pdfPage: 104, printedPage: 102, unitCode: 'MAHAVIR', themeTitle: 'समाजसेवी महावीर पुन',
    outcomes: [
      { skillArea: 'reading', indicator: 'Read the specified biography paragraphs aloud.' },
      { skillArea: 'vocabulary', indicator: 'Pronounce new words used in the biography accurately.' },
      { skillArea: 'vocabulary', indicator: 'Identify the meanings of new words in the biography and use them in sentences.' },
      { skillArea: 'reading', indicator: 'Answer comprehension questions based on the biography.' },
    ],
  },
  {
    day: 3, pdfPage: 105, printedPage: 103, unitCode: 'MAHAVIR', themeTitle: 'समाजसेवी महावीर पुन',
    outcomes: [
      { skillArea: 'reading', indicator: 'Read the specified biography paragraphs aloud with appropriate pace and pauses.' },
      { skillArea: 'vocabulary', indicator: 'Pronounce new words used in the biography accurately.' },
      { skillArea: 'vocabulary', indicator: 'Understand the meanings of new words in the biography and use them in sentences.' },
      { skillArea: 'reading', indicator: 'Answer comprehension questions based on the biography.' },
    ],
  },
  {
    day: 4, pdfPage: 106, printedPage: 104, unitCode: 'MAHAVIR', themeTitle: 'समाजसेवी महावीर पुन',
    outcomes: [
      { skillArea: 'vocabulary', indicator: 'Identify and use vocabulary from the biography text.' },
      { skillArea: 'language_structure', indicator: 'Identify and use abbreviated forms.' },
      { skillArea: 'reading', indicator: 'Identify the structure of the textbook biography.' },
    ],
  },
  {
    day: 5, pdfPage: 108, printedPage: 106, unitCode: 'MAHAVIR', themeTitle: 'समाजसेवी महावीर पुन',
    outcomes: [
      { skillArea: 'reading', indicator: 'Answer oral and written questions based on the biography.' },
      { skillArea: 'reading', indicator: 'Identify the main events in the biography and arrange them in chronological order.' },
    ],
  },
  {
    day: 6, pdfPage: 109, printedPage: 107, unitCode: 'MAHAVIR', themeTitle: 'समाजसेवी महावीर पुन',
    outcomes: [
      { skillArea: 'reading', indicator: 'Identify and note the main ideas and important information in the biography.' },
      { skillArea: 'reading', indicator: 'Identify and explain the message conveyed by the biography.' },
      { skillArea: 'writing', indicator: 'Construct questions based on the specified paragraph of the biography.' },
    ],
  },
  {
    day: 7, pdfPage: 111, printedPage: 109, unitCode: 'MAHAVIR', themeTitle: 'समाजसेवी महावीर पुन',
    outcomes: [
      { skillArea: 'speaking', indicator: 'Understand and describe a specified picture.' },
      { skillArea: 'reading', indicator: 'Read the specified paragraph silently and note its main points.' },
      { skillArea: 'reading', indicator: 'Read the specified paragraph rapidly within a given time.' },
    ],
  },
  {
    day: 8, pdfPage: 112, printedPage: 110, unitCode: 'MAHAVIR', themeTitle: 'समाजसेवी महावीर पुन',
    outcomes: [
      { skillArea: 'speaking', indicator: 'Describe the personality and contributions of a national figure.' },
      { skillArea: 'writing', indicator: 'Compose a guided biography using the points provided.' },
    ],
  },
  {
    day: 9, pdfPage: 114, printedPage: 112, unitCode: 'MAHAVIR', themeTitle: 'समाजसेवी महावीर पुन',
    outcomes: [
      { skillArea: 'writing', indicator: 'Write the specified paragraph from dictation.' },
      { skillArea: 'speaking', indicator: 'Use appropriate language to seek permission in a given situation.' },
    ],
  },
  {
    day: 10, pdfPage: 115, printedPage: 113, unitCode: 'MAHAVIR', themeTitle: 'समाजसेवी महावीर पुन',
    outcomes: [
      { skillArea: 'language_structure', indicator: 'Identify and correctly use past-tense verb forms in context.' },
    ],
  },
  {
    day: 11, pdfPage: 117, printedPage: 115, unitCode: 'MAHAVIR', themeTitle: 'समाजसेवी महावीर पुन',
    outcomes: [
      { skillArea: 'language_structure', indicator: 'Identify and correctly use words containing श, ष and स.' },
      { skillArea: 'listening', indicator: 'Participate in the specified listening and speaking activity.' },
      { skillArea: 'speaking', indicator: 'Prepare the information needed to write and present a personal profile.' },
    ],
  },
  {
    day: 12, pdfPage: 118, printedPage: 116, unitCode: 'MAHAVIR', themeTitle: 'समाजसेवी महावीर पुन',
    outcomes: [
      { skillArea: 'writing', indicator: 'Read and write a guided personal profile using a model.' },
      { skillArea: 'speaking', indicator: 'Prepare and present one’s own personal profile.' },
    ],
  },
  {
    day: 1, pdfPage: 121, printedPage: 119, unitCode: 'ASPARAGUS', themeTitle: 'कुरिलो खेती',
    outcomes: [
      { skillArea: 'speaking', indicator: 'Understand and describe the pictures provided in the lesson.' },
      { skillArea: 'speaking', indicator: 'Discuss the lesson topic and respond to related questions.' },
      { skillArea: 'reading', indicator: 'Read the specified paragraphs aloud with appropriate pace and pauses.' },
      { skillArea: 'vocabulary', indicator: 'Understand the meanings of new lesson words and use them in sentences.' },
      { skillArea: 'reading', indicator: 'Answer comprehension questions based on the lesson.' },
    ],
  },
  {
    day: 2, pdfPage: 123, printedPage: 121, unitCode: 'ASPARAGUS', themeTitle: 'कुरिलो खेती',
    outcomes: [
      { skillArea: 'reading', indicator: 'Read paragraphs three to six aloud with appropriate pace and pauses.' },
      { skillArea: 'vocabulary', indicator: 'Pronounce the specified lesson words accurately.' },
      { skillArea: 'vocabulary', indicator: 'Understand the meanings of new words and use them in sentences.' },
      { skillArea: 'reading', indicator: 'Answer comprehension questions based on the lesson.' },
    ],
  },
  {
    day: 3, pdfPage: 124, printedPage: 122, unitCode: 'ASPARAGUS', themeTitle: 'कुरिलो खेती',
    outcomes: [
      { skillArea: 'reading', indicator: 'Read paragraphs seven to ten aloud with appropriate pace and pauses.' },
      { skillArea: 'vocabulary', indicator: 'Pronounce the specified lesson words accurately.' },
      { skillArea: 'vocabulary', indicator: 'Understand the meanings of new words and use them in sentences.' },
      { skillArea: 'reading', indicator: 'Answer comprehension questions based on the lesson.' },
      { skillArea: 'reading', indicator: 'Identify the structure of the textbook essay.' },
    ],
  },
  {
    day: 4, pdfPage: 125, printedPage: 123, unitCode: 'ASPARAGUS', themeTitle: 'कुरिलो खेती',
    outcomes: [
      { skillArea: 'vocabulary', indicator: 'Understand and use vocabulary from the lesson.' },
      { skillArea: 'vocabulary', indicator: 'Identify, understand and use words related to local technologies and tools.' },
    ],
  },
  {
    day: 5, pdfPage: 128, printedPage: 126, unitCode: 'ASPARAGUS', themeTitle: 'कुरिलो खेती',
    outcomes: [
      { skillArea: 'reading', indicator: 'Read the specified paragraphs rapidly.' },
      { skillArea: 'reading', indicator: 'Identify the paragraph in which a specified sentence occurs.' },
      { skillArea: 'reading', indicator: 'Answer oral and written questions based on the essay.' },
    ],
  },
  {
    day: 6, pdfPage: 129, printedPage: 127, unitCode: 'ASPARAGUS', themeTitle: 'कुरिलो खेती',
    outcomes: [
      { skillArea: 'reading', indicator: 'Demonstrate comprehension of the essay and identify its main subject.' },
      { skillArea: 'reading', indicator: 'Understand and explain the message conveyed by the essay.' },
      { skillArea: 'writing', indicator: 'Construct questions based on the specified paragraphs.' },
      { skillArea: 'reading', indicator: 'Read the specified paragraphs silently.' },
    ],
  },
  {
    day: 7, pdfPage: 131, printedPage: 129, unitCode: 'ASPARAGUS', themeTitle: 'कुरिलो खेती',
    outcomes: [
      { skillArea: 'reading', indicator: 'Read the specified paragraphs silently and identify their main ideas.' },
      { skillArea: 'writing', indicator: 'Note the main points from the specified paragraphs.' },
      { skillArea: 'writing', indicator: 'Write a summary of the textbook essay using the main points.' },
    ],
  },
  {
    day: 8, pdfPage: 132, printedPage: 130, unitCode: 'ASPARAGUS', themeTitle: 'कुरिलो खेती',
    outcomes: [
      { skillArea: 'writing', indicator: 'Write a paragraph on the specified topic.' },
      { skillArea: 'speaking', indicator: 'Hold a conversation focused on a specified topic or problem.' },
    ],
  },
  {
    day: 9, pdfPage: 133, printedPage: 131, unitCode: 'ASPARAGUS', themeTitle: 'कुरिलो खेती',
    outcomes: [
      { skillArea: 'language_structure', indicator: 'Identify and correctly use present-tense verb forms in context.' },
    ],
  },
  {
    day: 10, pdfPage: 134, printedPage: 132, unitCode: 'ASPARAGUS', themeTitle: 'कुरिलो खेती',
    outcomes: [
      { skillArea: 'language_structure', indicator: 'Identify and correctly use the specified छ्य/क्ष letter patterns in words.' },
      { skillArea: 'listening', indicator: 'Listen to the specified passage and demonstrate comprehension of its content.' },
      { skillArea: 'speaking', indicator: 'Discuss the listening passage and answer questions based on its content.' },
      { skillArea: 'speaking', indicator: 'Describe orally the information heard in the passage.' },
      { skillArea: 'project', indicator: 'Complete the specified project task based on the lesson.' },
    ],
  },
  {
    day: 11, pdfPage: 136, printedPage: 134, unitCode: 'ASPARAGUS', themeTitle: 'कुरिलो खेती',
    outcomes: [
      { skillArea: 'project', indicator: 'Gather information about different occupations or businesses and write a paragraph based on the information collected.' },
    ],
  },
  {
    day: 1, pdfPage: 138, printedPage: 136, unitCode: 'PRIDE', themeTitle: 'घमण्डको फल',
    outcomes: [
      { skillArea: 'creative_expression', indicator: 'Compose a story from the given pictures and grasp its message.' },
      { skillArea: 'reading', indicator: 'Read the specified story paragraphs aloud with appropriate pace, rhythm and expression.' },
    ],
  },
  {
    day: 2, pdfPage: 140, printedPage: 138, unitCode: 'PRIDE', themeTitle: 'घमण्डको फल',
    outcomes: [
      { skillArea: 'reading', indicator: 'Read paragraphs four to seven aloud with appropriate pace, pauses and gestures.' },
      { skillArea: 'vocabulary', indicator: 'Pronounce the specified story words accurately.' },
      { skillArea: 'vocabulary', indicator: 'Understand the meanings of specified story words and use them in sentences.' },
      { skillArea: 'reading', indicator: 'Answer comprehension questions based on the specified story paragraphs.' },
    ],
  },
  {
    day: 3, pdfPage: 142, printedPage: 140, unitCode: 'PRIDE', themeTitle: 'घमण्डको फल',
    outcomes: [
      { skillArea: 'reading', indicator: 'Read the specified story paragraphs aloud with appropriate pace and expression.' },
      { skillArea: 'vocabulary', indicator: 'Pronounce the specified story words accurately.' },
      { skillArea: 'vocabulary', indicator: 'Understand the meanings of specified story words and use them in sentences.' },
      { skillArea: 'reading', indicator: 'Answer comprehension questions based on the story.' },
      { skillArea: 'reading', indicator: 'Identify the structure and sequence of events in the story.' },
    ],
  },
  {
    day: 4, pdfPage: 143, printedPage: 141, unitCode: 'PRIDE', themeTitle: 'घमण्डको फल',
    outcomes: [
      { skillArea: 'vocabulary', indicator: 'Understand and use vocabulary from the story.' },
      { skillArea: 'vocabulary', indicator: 'Distinguish inclusive (category) words from the words included within that category, and use them appropriately.' },
    ],
  },
  {
    day: 5, pdfPage: 146, printedPage: 144, unitCode: 'PRIDE', themeTitle: 'घमण्डको फल',
    outcomes: [
      { skillArea: 'writing', indicator: 'Write the specified story paragraphs from dictation.' },
      { skillArea: 'reading', indicator: 'Identify paragraphs and the sentences within each paragraph.' },
      { skillArea: 'writing', indicator: 'Describe a story character based on the text.' },
      { skillArea: 'reading', indicator: 'Read the specified paragraph silently and answer oral comprehension questions.' },
    ],
  },
  {
    day: 6, pdfPage: 147, printedPage: 145, unitCode: 'PRIDE', themeTitle: 'घमण्डको फल',
    outcomes: [
      { skillArea: 'reading', indicator: 'Arrange the events of the story in the correct sequence.' },
      { skillArea: 'writing', indicator: 'Construct questions based on the specified story paragraphs.' },
      { skillArea: 'writing', indicator: 'Compare the characters in the story and express a supported preference.' },
      { skillArea: 'writing', indicator: 'Write answers to questions based on the story.' },
    ],
  },
  {
    day: 7, pdfPage: 149, printedPage: 147, unitCode: 'PRIDE', themeTitle: 'घमण्डको फल',
    outcomes: [
      { skillArea: 'writing', indicator: 'Write a paragraph based on a specified topic.' },
      { skillArea: 'information_literacy', indicator: 'Find and identify facts or reasons related to a topic.' },
      { skillArea: 'speaking', indicator: 'Understand and describe a specified picture.' },
      { skillArea: 'speaking', indicator: 'Make inferences based on different topics and facts.' },
    ],
  },
  {
    day: 8, pdfPage: 151, printedPage: 149, unitCode: 'PRIDE', themeTitle: 'घमण्डको फल',
    outcomes: [
      { skillArea: 'language_structure', indicator: 'Identify and use future-tense verb forms in context.' },
    ],
  },
  {
    day: 9, pdfPage: 152, printedPage: 150, unitCode: 'PRIDE', themeTitle: 'घमण्डको फल',
    outcomes: [
      { skillArea: 'language_structure', indicator: 'Distinguish and correctly use chandrabindu and shirbindu in words.' },
      { skillArea: 'listening', indicator: 'Answer listening-comprehension questions based on Listening Text 1.' },
      { skillArea: 'speaking', indicator: 'Give an oral presentation based on a specified topic.' },
      { skillArea: 'project', indicator: 'Complete the specified project task and prepare a story for presentation.' },
    ],
  },
  {
    day: 10, pdfPage: 154, printedPage: 152, unitCode: 'PRIDE', themeTitle: 'घमण्डको फल',
    outcomes: [
      { skillArea: 'project', indicator: 'Compose and present a guided story based on the given points, with a coherent beginning, middle and ending.' },
    ],
  },
  {
    day: 1, pdfPage: 158, printedPage: 156, unitCode: 'RIVER', themeTitle: 'सानी नदी',
    outcomes: [
      { skillArea: 'speaking', indicator: 'Discuss pictures and the lesson topic, sharing relevant ideas.' },
      { skillArea: 'reading', indicator: 'Recite the specified stanzas of the poem with appropriate rhythm and pauses.' },
      { skillArea: 'reading', indicator: 'Identify the structure of the poem.' },
    ],
  },
  {
    day: 2, pdfPage: 159, printedPage: 157, unitCode: 'RIVER', themeTitle: 'सानी नदी',
    outcomes: [
      { skillArea: 'vocabulary', indicator: 'Pronounce the specified words from the poem accurately.' },
      { skillArea: 'vocabulary', indicator: 'Understand the meanings of new words and use them in sentences.' },
      { skillArea: 'reading', indicator: 'Answer comprehension questions based on the poem.' },
    ],
  },
  {
    day: 3, pdfPage: 160, printedPage: 158, unitCode: 'RIVER', themeTitle: 'सानी नदी',
    outcomes: [
      { skillArea: 'vocabulary', indicator: 'Understand and use vocabulary from the poem.' },
      { skillArea: 'vocabulary', indicator: 'Create new rhyming or structurally similar words by changing sounds.' },
      { skillArea: 'reading', indicator: 'Recite the poem with appropriate rhythm, pauses and expression.' },
      { skillArea: 'speaking', indicator: 'Pronounce the specified words accurately.' },
    ],
  },
  {
    day: 4, pdfPage: 162, printedPage: 160, unitCode: 'RIVER', themeTitle: 'सानी नदी',
    outcomes: [
      { skillArea: 'vocabulary', indicator: 'Identify the correct forms of words used in the poem.' },
      { skillArea: 'writing', indicator: 'Transcribe the specified stanza of the poem accurately and legibly.' },
      { skillArea: 'reading', indicator: 'Answer oral and written questions based on the poem.' },
    ],
  },
  {
    day: 5, pdfPage: 163, printedPage: 161, unitCode: 'RIVER', themeTitle: 'सानी नदी',
    outcomes: [
      { skillArea: 'writing', indicator: 'Reconstruct the poem by filling in omitted words.' },
      { skillArea: 'writing', indicator: 'Convert the stanzas of the poem into prose.' },
      { skillArea: 'writing', indicator: 'Explain and write the meaning of each stanza of the poem.' },
    ],
  },
  {
    day: 6, pdfPage: 166, printedPage: 164, unitCode: 'RIVER', themeTitle: 'सानी नदी',
    outcomes: [
      { skillArea: 'writing', indicator: 'Explain the meaning of a specified stanza of the poem.' },
      { skillArea: 'reading', indicator: 'Demonstrate understanding of the main subject of the poem.' },
      { skillArea: 'creative_expression', indicator: 'Present the poem’s subject through a drawing or other visual representation.' },
    ],
  },
  {
    day: 7, pdfPage: 167, printedPage: 165, unitCode: 'RIVER', themeTitle: 'सानी नदी',
    outcomes: [
      { skillArea: 'writing', indicator: 'Write the specified stanza of the poem from dictation.' },
      { skillArea: 'speaking', indicator: 'Make a polite request to an appropriate person about a topic or problem.' },
    ],
  },
  {
    day: 8, pdfPage: 169, printedPage: 167, unitCode: 'RIVER', themeTitle: 'सानी नदी',
    outcomes: [
      { skillArea: 'language_structure', indicator: 'Identify and use the imperfect and perfect aspects of verbs in context.' },
    ],
  },
  {
    day: 9, pdfPage: 170, printedPage: 168, unitCode: 'RIVER', themeTitle: 'सानी नदी',
    outcomes: [
      { skillArea: 'language_structure', indicator: 'Arrange words in the correct order to form meaningful sentences.' },
      { skillArea: 'language_structure', indicator: 'Identify and correctly use the fifth nasal consonants in words.' },
    ],
  },
  {
    day: 10, pdfPage: 172, printedPage: 170, unitCode: 'RIVER', themeTitle: 'सानी नदी',
    outcomes: [
      { skillArea: 'listening', indicator: 'Sing Listening Text 10 with appropriate rhythm.' },
      { skillArea: 'listening', indicator: 'Complete the specified listening-comprehension activities based on Listening Text 10.' },
      { skillArea: 'project', indicator: 'Collect a local folk song from the learner’s community.' },
    ],
  },
  {
    day: 11, pdfPage: 173, printedPage: 171, unitCode: 'RIVER', themeTitle: 'सानी नदी',
    outcomes: [
      { skillArea: 'listening', indicator: 'Listen to and identify a local folk song collected from the community.' },
      { skillArea: 'speaking', indicator: 'Sing a collected local folk song.' },
      { skillArea: 'writing', indicator: 'Write a collected local folk song clearly and legibly.' },
    ],
  },
  {
    day: 1, pdfPage: 175, printedPage: 173, unitCode: 'MUSEUM', themeTitle: 'नारायणहिटी दरबार सङ्ग्रहालय',
    outcomes: [
      { skillArea: 'speaking', indicator: 'Discuss the lesson topic after understanding the introductory text.' },
      { skillArea: 'speaking', indicator: 'Understand and describe the lesson-related picture.' },
      { skillArea: 'reading', indicator: 'Read the specified essay paragraphs aloud accurately with appropriate pace and pauses.' },
      { skillArea: 'vocabulary', indicator: 'Understand the meanings of new words and use them in sentences.' },
      { skillArea: 'reading', indicator: 'Answer comprehension questions based on the essay.' },
    ],
  },
  {
    day: 2, pdfPage: 177, printedPage: 175, unitCode: 'MUSEUM', themeTitle: 'नारायणहिटी दरबार सङ्ग्रहालय',
    outcomes: [
      { skillArea: 'reading', indicator: 'Read the specified essay paragraphs aloud fluently, with appropriate pace and pronunciation.' },
      { skillArea: 'vocabulary', indicator: 'Understand the meanings of new words and use them in sentences.' },
    ],
  },
  {
    day: 3, pdfPage: 180, printedPage: 178, unitCode: 'MUSEUM', themeTitle: 'नारायणहिटी दरबार सङ्ग्रहालय',
    outcomes: [
      { skillArea: 'reading', indicator: 'Read the specified essay paragraphs aloud accurately with appropriate pace and pauses.' },
      { skillArea: 'vocabulary', indicator: 'Pronounce specified words accurately.' },
      { skillArea: 'vocabulary', indicator: 'Understand the meanings of new words and use them in sentences.' },
      { skillArea: 'reading', indicator: 'Read the specified paragraphs silently and answer comprehension questions.' },
      { skillArea: 'reading', indicator: 'Identify the structure of the essay.' },
    ],
  },
  {
    day: 4, pdfPage: 182, printedPage: 180, unitCode: 'MUSEUM', themeTitle: 'नारायणहिटी दरबार सङ्ग्रहालय',
    outcomes: [
      { skillArea: 'vocabulary', indicator: 'Understand the meanings of words used in the essay and use them appropriately.' },
      { skillArea: 'vocabulary', indicator: 'Identify technical and terminological words, understand their meanings and use them.' },
      { skillArea: 'speaking', indicator: 'Describe a topic imaginatively using relevant details.' },
    ],
  },
  {
    day: 5, pdfPage: 184, printedPage: 182, unitCode: 'MUSEUM', themeTitle: 'नारायणहिटी दरबार सङ्ग्रहालय',
    outcomes: [
      { skillArea: 'reading', indicator: 'Read the specified essay paragraph aloud within the allotted time.' },
      { skillArea: 'speaking', indicator: 'Give oral answers to comprehension questions based on the essay.' },
      { skillArea: 'writing', indicator: 'Write answers to comprehension questions based on the essay.' },
    ],
  },
  {
    day: 6, pdfPage: 186, printedPage: 184, unitCode: 'MUSEUM', themeTitle: 'नारायणहिटी दरबार सङ्ग्रहालय',
    outcomes: [
      { skillArea: 'reading', indicator: 'Demonstrate understanding of the main subject of the essay.' },
      { skillArea: 'speaking', indicator: 'Summarize the essay and present its main ideas to the class.' },
      { skillArea: 'writing', indicator: 'Construct questions based on a specified essay paragraph.' },
      { skillArea: 'information_literacy', indicator: 'Understand information presented in a wall calendar and present relevant information.' },
    ],
  },
  {
    day: 7, pdfPage: 187, printedPage: 185, unitCode: 'MUSEUM', themeTitle: 'नारायणहिटी दरबार सङ्ग्रहालय',
    outcomes: [
      { skillArea: 'reading', indicator: 'Read a specified essay paragraph silently and identify its main ideas.' },
      { skillArea: 'writing', indicator: 'Record the main points from a specified paragraph.' },
      { skillArea: 'writing', indicator: 'Write a summary of the essay using the main points.' },
      { skillArea: 'speaking', indicator: 'Understand and describe a picture using relevant details.' },
    ],
  },
  {
    day: 8, pdfPage: 190, printedPage: 188, unitCode: 'MUSEUM', themeTitle: 'नारायणहिटी दरबार सङ्ग्रहालय',
    outcomes: [
      { skillArea: 'writing', indicator: 'Read a model news report and write a report following its structure.' },
      { skillArea: 'writing', indicator: 'Write a guided paragraph based on a specified topic and main points.' },
      { skillArea: 'speaking', indicator: 'Engage in a conversation focused on asking questions and expressing curiosity.' },
    ],
  },
  {
    day: 9, pdfPage: 192, printedPage: 190, unitCode: 'MUSEUM', themeTitle: 'नारायणहिटी दरबार सङ्ग्रहालय',
    outcomes: [
      { skillArea: 'language_structure', indicator: 'Identify and use case markers appropriately in sentences.' },
      { skillArea: 'language_structure', indicator: 'Identify and correctly use short-i and short-u vowel forms in words.' },
    ],
  },
  {
    day: 10, pdfPage: 193, printedPage: 191, unitCode: 'MUSEUM', themeTitle: 'नारायणहिटी दरबार सङ्ग्रहालय',
    outcomes: [
      { skillArea: 'listening', indicator: 'Listen to and understand the content of Listening Text 11.' },
      { skillArea: 'listening', indicator: 'Answer comprehension questions based on Listening Text 11.' },
      { skillArea: 'speaking', indicator: 'Discuss and present information based on the listening material.' },
      { skillArea: 'project', indicator: 'Collect information about a museum and present the main findings to the class.' },
    ],
  },
  {
    day: 1, pdfPage: 196, printedPage: 194, unitCode: 'NISAFF', themeTitle: 'निसाफ',
    outcomes: [
      { skillArea: 'speaking', indicator: 'Identify the context of the story and discuss it.' },
      { skillArea: 'reading', indicator: 'Read the story aloud within a measured time, observing appropriate pace, pauses and punctuation.' },
      { skillArea: 'vocabulary', indicator: 'Pronounce story vocabulary, understand its meanings and use the words in sentences.' },
    ],
  },
  {
    day: 2, pdfPage: 198, printedPage: 196, unitCode: 'NISAFF', themeTitle: 'निसाफ',
    outcomes: [
      { skillArea: 'reading', indicator: 'Read paragraphs seven through thirteen aloud with appropriate pace, pauses and expression.' },
      { skillArea: 'vocabulary', indicator: 'Pronounce story vocabulary, understand its meanings and use the words in sentences.' },
      { skillArea: 'listening', indicator: 'Understand the passage through listening and answer comprehension questions.' },
      { skillArea: 'speaking', indicator: 'Describe an event.' },
    ],
  },
  {
    day: 3, pdfPage: 200, printedPage: 198, unitCode: 'NISAFF', themeTitle: 'निसाफ',
    outcomes: [
      { skillArea: 'reading', indicator: 'Read paragraphs eight through fourteen aloud with appropriate pace, pauses and expression.' },
      { skillArea: 'speaking', indicator: 'Pronounce the specified story words correctly.' },
      { skillArea: 'vocabulary', indicator: 'Understand the meanings of new words and use them to construct sentences.' },
      { skillArea: 'reading', indicator: 'Read the specified paragraph silently and demonstrate comprehension.' },
    ],
  },
  {
    day: 4, pdfPage: 202, printedPage: 200, unitCode: 'NISAFF', themeTitle: 'निसाफ',
    outcomes: [
      { skillArea: 'reading', indicator: 'Identify the structure of the story.' },
      { skillArea: 'reading', indicator: 'Identify the events in the story.' },
      { skillArea: 'writing', indicator: 'Write a profile of the characters in the story.' },
    ],
  },
  {
    day: 5, pdfPage: 203, printedPage: 201, unitCode: 'NISAFF', themeTitle: 'निसाफ',
    outcomes: [
      { skillArea: 'writing', indicator: 'Write the specified text accurately from dictation.' },
      { skillArea: 'writing', indicator: 'Identify and note the main points from the story.' },
      { skillArea: 'writing', indicator: 'Write a summary of the story.' },
      { skillArea: 'writing', indicator: 'Write a message conveying the story’s main idea.' },
    ],
  },
  {
    day: 6, pdfPage: 205, printedPage: 203, unitCode: 'NISAFF', themeTitle: 'निसाफ',
    outcomes: [
      { skillArea: 'vocabulary', indicator: 'Identify lesson vocabulary, understand its meanings and use the words.' },
      { skillArea: 'vocabulary', indicator: 'Identify and use collective nouns.' },
      { skillArea: 'vocabulary', indicator: 'Identify and use onomatopoeic words.' },
    ],
  },
  {
    day: 7, pdfPage: 207, printedPage: 205, unitCode: 'NISAFF', themeTitle: 'निसाफ',
    outcomes: [
      { skillArea: 'speaking', indicator: 'Answer comprehension questions based on the lesson orally.' },
      { skillArea: 'writing', indicator: 'Write concise answers to questions based on the lesson.' },
      { skillArea: 'speaking', indicator: 'Present personal opinions based on the lesson content.' },
    ],
  },
  {
    day: 8, pdfPage: 208, printedPage: 206, unitCode: 'NISAFF', themeTitle: 'निसाफ',
    outcomes: [
      { skillArea: 'speaking', indicator: 'Describe a picture with attention to its context, subject matter, characters, setting and imagination.' },
      { skillArea: 'speaking', indicator: 'Use polite expressions of apology in an appropriate context.' },
    ],
  },
  {
    day: 9, pdfPage: 211, printedPage: 209, unitCode: 'NISAFF', themeTitle: 'निसाफ',
    outcomes: [
      { skillArea: 'writing', indicator: 'Complete dictation accurately.' },
      { skillArea: 'language_structure', indicator: 'Identify and use words containing long इकार and long उकार vowel marks.' },
    ],
  },
  {
    day: 10, pdfPage: 213, printedPage: 211, unitCode: 'NISAFF', themeTitle: 'निसाफ',
    outcomes: [
      { skillArea: 'listening', indicator: 'Answer comprehension questions based on Listening Text 12.' },
      { skillArea: 'writing', indicator: 'Write a directed story based on the specified instructions.' },
    ],
  },
  {
    day: 11, pdfPage: 214, printedPage: 212, unitCode: 'NISAFF', themeTitle: 'निसाफ',
    outcomes: [
      { skillArea: 'writing', indicator: 'Write a guided story using an appropriate title, relevant context and a meaningful conclusion.' },
      { skillArea: 'writing', indicator: 'Review and improve story content in response to feedback.' },
    ],
  },
  {
    day: 1, pdfPage: 217, printedPage: 215, unitCode: 'GHALEGAUN', themeTitle: 'घले गाउँ',
    outcomes: [
      { skillArea: 'speaking', indicator: 'Demonstrate understanding of the lesson content and discuss it.' },
      { skillArea: 'speaking', indicator: 'Understand and describe pictures related to the travel topic.' },
      { skillArea: 'reading', indicator: 'Read the specified paragraphs aloud with accurate pronunciation, appropriate pace and expression.' },
      { skillArea: 'vocabulary', indicator: 'Understand the meanings of new words and use them in sentences.' },
      { skillArea: 'reading', indicator: 'Answer comprehension questions based on the lesson.' },
    ],
  },
  {
    day: 2, pdfPage: 219, printedPage: 217, unitCode: 'GHALEGAUN', themeTitle: 'घले गाउँ',
    outcomes: [
      { skillArea: 'reading', indicator: 'Read the specified paragraphs aloud with appropriate pace, pauses and expression.' },
      { skillArea: 'vocabulary', indicator: 'Understand the meanings of new words and use them to construct sentences.' },
      { skillArea: 'reading', indicator: 'Answer comprehension questions based on the lesson.' },
    ],
  },
  {
    day: 3, pdfPage: 221, printedPage: 219, unitCode: 'GHALEGAUN', themeTitle: 'घले गाउँ',
    outcomes: [
      { skillArea: 'reading', indicator: 'Read the specified paragraphs aloud with appropriate pace and expression.' },
      { skillArea: 'vocabulary', indicator: 'Pronounce specified words correctly.' },
      { skillArea: 'vocabulary', indicator: 'Understand the meanings of new words and use them in sentences.' },
      { skillArea: 'reading', indicator: 'Read the specified paragraphs silently and answer comprehension questions.' },
    ],
  },
  {
    day: 4, pdfPage: 223, printedPage: 221, unitCode: 'GHALEGAUN', themeTitle: 'घले गाउँ',
    outcomes: [
      { skillArea: 'vocabulary', indicator: 'Understand the meanings of words used in the lesson and use them appropriately.' },
      { skillArea: 'vocabulary', indicator: 'Identify, understand and use vocabulary related to traditional measurement and currency.' },
      { skillArea: 'speaking', indicator: 'Present inferences, imagination and opinions based on the lesson content.' },
    ],
  },
  {
    day: 5, pdfPage: 225, printedPage: 223, unitCode: 'GHALEGAUN', themeTitle: 'घले गाउँ',
    outcomes: [
      { skillArea: 'reading', indicator: 'Read the specified paragraph silently and demonstrate comprehension.' },
      { skillArea: 'reading', indicator: 'Answer lesson-based comprehension questions orally.' },
      { skillArea: 'writing', indicator: 'Write concise answers to lesson-based comprehension questions.' },
    ],
  },
  {
    day: 6, pdfPage: 226, printedPage: 224, unitCode: 'GHALEGAUN', themeTitle: 'घले गाउँ',
    outcomes: [
      { skillArea: 'reading', indicator: 'Demonstrate understanding of the content of the travelogue.' },
      { skillArea: 'reading', indicator: 'Grasp the summary of the travelogue and present it to the class.' },
      { skillArea: 'writing', indicator: 'Construct questions from a specified paragraph and identify their answers.' },
      { skillArea: 'speaking', indicator: 'Describe the subject matter in a context-appropriate way.' },
    ],
  },
  {
    day: 7, pdfPage: 229, printedPage: 227, unitCode: 'GHALEGAUN', themeTitle: 'घले गाउँ',
    outcomes: [
      { skillArea: 'reading', indicator: 'Read the specified travelogue paragraph silently and note its main points.' },
      { skillArea: 'writing', indicator: 'Transcribe the specified travelogue paragraph accurately.' },
      { skillArea: 'speaking', indicator: 'Interpret a picture and describe it.' },
    ],
  },
  {
    day: 8, pdfPage: 231, printedPage: 229, unitCode: 'GHALEGAUN', themeTitle: 'घले गाउँ',
    outcomes: [
      { skillArea: 'speaking', indicator: 'Present one’s own journey in a clear sequence.' },
      { skillArea: 'writing', indicator: 'Write a description of a journey.' },
    ],
  },
  {
    day: 9, pdfPage: 232, printedPage: 230, unitCode: 'GHALEGAUN', themeTitle: 'घले गाउँ',
    outcomes: [
      { skillArea: 'language_structure', indicator: 'Identify and use singular and plural agreement in context.' },
      { skillArea: 'language_structure', indicator: 'Identify and correctly use halant and ajanta forms in words.' },
    ],
  },
  {
    day: 10, pdfPage: 234, printedPage: 232, unitCode: 'GHALEGAUN', themeTitle: 'घले गाउँ',
    outcomes: [
      { skillArea: 'listening', indicator: 'Listen to and understand Listening Text 13.' },
      { skillArea: 'listening', indicator: 'Answer comprehension questions based on Listening Text 13.' },
      { skillArea: 'speaking', indicator: 'Discuss and present information based on the listening material.' },
      { skillArea: 'creative_expression', indicator: 'Express personal ideas through a creative writing task.' },
    ],
  },

  {
    day: 1, pdfPage: 237, printedPage: 235, unitCode: 'JUNATARA', themeTitle: 'जुनतारा छुन',
    outcomes: [
      { skillArea: 'speaking', indicator: 'Observe and describe visuals related to the poem and its theme.' },
      { skillArea: 'reading', indicator: 'Recite the textbook poem with appropriate rhythm and expression.' },
      { skillArea: 'language_structure', indicator: 'Identify the structure and form of the textbook poem.' },
      { skillArea: 'vocabulary', indicator: 'Pronounce new words used in the poem accurately.' },
    ],
  },
  {
    day: 2, pdfPage: 238, printedPage: 236, unitCode: 'JUNATARA', themeTitle: 'जुनतारा छुन',
    outcomes: [
      { skillArea: 'vocabulary', indicator: 'Understand the meanings of words used in the poem and use them in sentences.' },
      { skillArea: 'reading', indicator: 'Read the poem and demonstrate contextual comprehension.' },
      { skillArea: 'writing', indicator: 'Convert selected rhythmic lines of the poem into prose.' },
    ],
  },
  {
    day: 3, pdfPage: 240, printedPage: 238, unitCode: 'JUNATARA', themeTitle: 'जुनतारा छुन',
    outcomes: [
      { skillArea: 'reading', indicator: 'Explain the meaning and central message of the poem in the learner’s own words.' },
      { skillArea: 'reading', indicator: 'Answer questions based on the ideas expressed in the poem.' },
    ],
  },
  {
    day: 4, pdfPage: 241, printedPage: 239, unitCode: 'JUNATARA', themeTitle: 'जुनतारा छुन',
    outcomes: [
      { skillArea: 'language_structure', indicator: 'Identify words in the poem that have the same sounds and similar structures.' },
      { skillArea: 'language_structure', indicator: 'Identify letters occurring in the stanzas of the poem.' },
    ],
  },
  {
    day: 5, pdfPage: 242, printedPage: 240, unitCode: 'JUNATARA', themeTitle: 'जुनतारा छुन',
    outcomes: [
      { skillArea: 'writing', indicator: 'Transcribe the specified stanza of the poem accurately.' },
      { skillArea: 'writing', indicator: 'Describe the meaning of the poem.' },
      { skillArea: 'speaking', indicator: 'Express an independent opinion based on the poem.' },
    ],
  },
  {
    day: 6, pdfPage: 244, printedPage: 242, unitCode: 'JUNATARA', themeTitle: 'जुनतारा छुन',
    outcomes: [
      { skillArea: 'writing', indicator: 'Take notes on the content of the specified poem.' },
      { skillArea: 'speaking', indicator: 'Present a self-introduction.' },
    ],
  },
  {
    day: 7, pdfPage: 245, printedPage: 243, unitCode: 'JUNATARA', themeTitle: 'जुनतारा छुन',
    outcomes: [
      { skillArea: 'language_structure', indicator: 'Identify and use grammatical person agreement in sentences.' },
    ],
  },
  {
    day: 8, pdfPage: 247, printedPage: 245, unitCode: 'JUNATARA', themeTitle: 'जुनतारा छुन',
    outcomes: [
      { skillArea: 'speaking', indicator: 'Participate in discussion and interaction on the specified topic.' },
      { skillArea: 'language_structure', indicator: 'Identify and use the different forms of the Nepali letter र in context.' },
    ],
  },

  {
    day: 9, pdfPage: 248, printedPage: 246, unitCode: 'JUNATARA', themeTitle: 'जुनतारा छुन',
    outcomes: [
      { skillArea: 'listening', indicator: 'Answer oral questions and participate in discussion based on the listening text.' },
      { skillArea: 'writing', indicator: 'Write dictated text accurately.' },
      { skillArea: 'creative_expression', indicator: 'Compose a poem based on a creative writing task.' },
    ],
  },
  {
    day: 10, pdfPage: 249, printedPage: 247, unitCode: 'JUNATARA', themeTitle: 'जुनतारा छुन',
    outcomes: [
      { skillArea: 'creative_expression', indicator: 'Compose an original poem.' },
    ],
  },

  {
    day: 1, pdfPage: 251, printedPage: 249, unitCode: 'SATHI', themeTitle: 'साथी',
    outcomes: [
      { skillArea: "speaking", indicator: "Identify the context of the story and discuss it." },
      { skillArea: "reading", indicator: "Read the specified story paragraphs aloud with appropriate pace, rhythm and attention to punctuation." },
      { skillArea: "vocabulary", indicator: "Pronounce lesson words, understand their meanings and use them in sentences." },
    ],
  },
  {
    day: 2, pdfPage: 253, printedPage: 251, unitCode: 'SATHI', themeTitle: 'साथी',
    outcomes: [
      { skillArea: "reading", indicator: "Read paragraphs eleven through twenty-three aloud with appropriate pace, rhythm and expression." },
      { skillArea: "vocabulary", indicator: "Pronounce lesson words, understand their meanings and use them in sentences." },
      { skillArea: "listening", indicator: "Understand the story through listening and answer comprehension questions." },
      { skillArea: "speaking", indicator: "Describe an event from the story." },
    ],
  },
  {
    day: 3, pdfPage: 255, printedPage: 253, unitCode: 'SATHI', themeTitle: 'साथी',
    outcomes: [
      { skillArea: 'reading', indicator: 'Read the specified paragraphs (24 to the end) aloud with appropriate pace, rhythm and expression.' },
      { skillArea: 'vocabulary', indicator: 'Pronounce specified lesson words correctly.' },
      { skillArea: 'vocabulary', indicator: 'Understand the meanings of new words and use them in sentences.' },
      { skillArea: 'reading', indicator: 'Read the specified paragraphs silently and answer comprehension questions.' },
    ],
  },
  {
    day: 4, pdfPage: 257, printedPage: 255, unitCode: 'SATHI', themeTitle: 'साथी',
    outcomes: [
      { skillArea: 'reading', indicator: 'Identify the structure and sequence of events in the story.' },
      { skillArea: 'reading', indicator: 'Identify the main events of the story.' },
      { skillArea: 'writing', indicator: 'Write profiles of the characters in the story.' },
    ],
  },
  {
    day: 5, pdfPage: 258, printedPage: 256, unitCode: 'SATHI', themeTitle: 'साथी',
    outcomes: [
      { skillArea: 'vocabulary', indicator: 'Identify and use inclusive and exclusive words appropriately.' },
      { skillArea: 'vocabulary', indicator: 'Identify and use kinship terms appropriately.' },
      { skillArea: 'vocabulary', indicator: 'Identify and use words denoting ornaments appropriately.' },
      { skillArea: 'vocabulary', indicator: 'Understand lesson vocabulary and use the words and their meanings in context.' },
    ],
  },

  {
    day: 6, pdfPage: 260, printedPage: 258, unitCode: 'SATHI', themeTitle: 'साथी',
    outcomes: [
      { skillArea: 'listening', indicator: 'Write dictated text accurately, observing spelling and orthographic conventions.' },
      { skillArea: 'writing', indicator: 'Identify and record the main points from a story passage.' },
      { skillArea: 'writing', indicator: 'Write a summary by selecting and organizing the main points.' },
      { skillArea: 'writing', indicator: 'Write a message conveying the central message of the story.' },
    ],
  },
  {
    day: 7, pdfPage: 262, printedPage: 260, unitCode: 'SATHI', themeTitle: 'साथी',
    outcomes: [
      { skillArea: 'reading', indicator: 'Identify the structure of the story.' },
      { skillArea: 'speaking', indicator: 'Answer questions orally based on the story.' },
      { skillArea: 'writing', indicator: 'Write concise answers to questions based on the story.' },
      { skillArea: 'writing', indicator: 'Formulate questions based on the story.' },
    ],
  },
  {
    day: 8, pdfPage: 263, printedPage: 261, unitCode: 'SATHI', themeTitle: 'साथी',
    outcomes: [
      { skillArea: 'reading', indicator: 'Interpret a picture and use its context to compose a story.' },
      { skillArea: 'speaking', indicator: 'Describe a personal experience with appropriate context and expression.' },
    ],
  },
  {
    day: 9, pdfPage: 265, printedPage: 263, unitCode: 'SATHI', themeTitle: 'साथी',
    outcomes: [
      { skillArea: "language_structure", indicator: "Identify and use honorific agreement appropriately." },
      { skillArea: "writing", indicator: "Transcribe the specified text accurately." },
      { skillArea: "language_structure", indicator: "Identify and use joined word forms (पदयोग)." },
      { skillArea: "language_structure", indicator: "Identify and use separated word forms (पदवियोग)." },
    ],
  },

  {
    day: 10, pdfPage: 268, printedPage: 266, unitCode: 'SATHI', themeTitle: 'साथी',
    outcomes: [
      { skillArea: "listening", indicator: "Answer comprehension questions based on Listening Text 15." },
      { skillArea: "writing", indicator: "Write a directed story based on the listening text and specified instructions." },
    ],
  },
  {
    day: 11, pdfPage: 269, printedPage: 267, unitCode: 'SATHI', themeTitle: 'साथी',
    outcomes: [
      { skillArea: "creative_expression", indicator: "Write a creative story." },
      { skillArea: "writing", indicator: "Rewrite the story by changing its characters." },
    ],
  },
];
const gradeFourNepaliTeacherGuideExpectedDayCounts: Record<string, number> = {
  GURU: 11,
  MURTI: 11,
  BOOK: 12,
  LETTER: 8,
  SPORTS: 9,
  LIE: 12,
  MAHAVIR: 12,
  ASPARAGUS: 11,
  PRIDE: 10,
  RIVER: 11,
  MUSEUM: 10,
  NISAFF: 11,
  GHALEGAUN: 10,
  JUNATARA: 10,
  SATHI: 11,
};

function validateGradeFourNepaliTeacherGuideRows(): void {
  const grouped = new Map<string, typeof gradeFourNepaliTeacherGuideRows>();

  for (const row of gradeFourNepaliTeacherGuideRows) {
    const unitCode = row.unitCode ?? 'GURU';
    if (!Number.isInteger(row.day) || row.day < 1) {
      throw new Error(`Invalid Grade 4 Nepali lesson day for unit ${unitCode}.`);
    }
    if (!Number.isInteger(row.pdfPage) || row.pdfPage < 0 ||
        !Number.isInteger(row.printedPage) || row.printedPage < 1) {
      throw new Error(`Invalid Grade 4 Nepali source page for ${unitCode} Day ${row.day}.`);
    }
    if (!Array.isArray(row.outcomes) || row.outcomes.length === 0) {
      throw new Error(`No learning outcomes recorded for ${unitCode} Day ${row.day}.`);
    }

    const dayIndicators = new Set<string>();
    for (const outcome of row.outcomes) {
      if (!outcome.skillArea?.trim() || !outcome.indicator?.trim()) {
        throw new Error(`Empty skill area or indicator in ${unitCode} Day ${row.day}.`);
      }
      const normalizedIndicator = outcome.indicator.trim().normalize('NFKC').toLocaleLowerCase();
      if (dayIndicators.has(normalizedIndicator)) {
        throw new Error(`Duplicate learning outcome in ${unitCode} Day ${row.day}: ${outcome.indicator}`);
      }
      dayIndicators.add(normalizedIndicator);
    }

    const unitRows = grouped.get(unitCode) ?? [];
    unitRows.push(row);
    grouped.set(unitCode, unitRows);
  }

  const expectedUnitCodes = Object.keys(gradeFourNepaliTeacherGuideExpectedDayCounts);
  const unexpectedUnitCodes = [...grouped.keys()].filter((unitCode) => !expectedUnitCodes.includes(unitCode));
  const missingUnitCodes = expectedUnitCodes.filter((unitCode) => !grouped.has(unitCode));
  if (unexpectedUnitCodes.length || missingUnitCodes.length) {
    throw new Error(`Invalid Grade 4 Nepali unit coverage. Missing: ${missingUnitCodes.join(', ') || 'none'}; unexpected: ${unexpectedUnitCodes.join(', ') || 'none'}.`);
  }

  let dailyRecordCount = 0;
  let outcomeCount = 0;
  for (const [unitCode, expectedDayCount] of Object.entries(gradeFourNepaliTeacherGuideExpectedDayCounts)) {
    const unitRows = grouped.get(unitCode) ?? [];
    if (unitRows.length !== expectedDayCount) {
      throw new Error(`Expected ${expectedDayCount} daily records for ${unitCode}; found ${unitRows.length}.`);
    }
    for (let index = 0; index < unitRows.length; index += 1) {
      const row = unitRows[index];
      if (row.day !== index + 1) {
        throw new Error(`Non-consecutive lesson days for ${unitCode}: expected Day ${index + 1}, found Day ${row.day}.`);
      }
      if (index > 0) {
        const previous = unitRows[index - 1];
        if (row.pdfPage <= previous.pdfPage || row.printedPage <= previous.printedPage) {
          throw new Error(`Non-increasing source page sequence for ${unitCode} Day ${row.day}.`);
        }
      }
      dailyRecordCount += 1;
      outcomeCount += row.outcomes.length;
    }
  }

  if (dailyRecordCount !== 159 || outcomeCount !== 426) {
    throw new Error(`Unexpected Grade 4 Nepali extraction totals: ${dailyRecordCount} daily records / ${outcomeCount} outcomes (expected 159 / 426).`);
  }
}

const gradeFourNepaliTeacherGuideLearningOutcomes = gradeFourNepaliTeacherGuideRows.flatMap((group) =>
  group.outcomes.map((outcome, index) => ({
    outcomeCode: 'CDC-G4-NEP-' + (group.unitCode ?? 'GURU') + '-D' + String(group.day).padStart(2, '0') + '-' + String(index + 1).padStart(2, '0'),
    sourceCode: 'CDC-NEPALI-TEACHER-GUIDE-G4-2080', sourceVersion: '2080',
    grade: 4, subjectCode: 'NEP', subjectName: 'Nepali',
    themeTitle: group.themeTitle ?? 'सबै मेरा गुरु', skillArea: outcome.skillArea,
    indicator: outcome.indicator,
    suggestedAssessmentTasks: ['Teacher-guided oral or written task based on the lesson outcome'],
    suggestedAssessmentTools: ['Teacher observation', 'Learner oral or written response'],
    sourceLocation: { pdfPage: group.pdfPage, printedPage: group.printedPage, section: ({ GURU: 'Unit 1: सबै मेरा गुरु', MURTI: 'Unit 2: सुनको मूर्ति', BOOK: 'Unit 3: मलाई पुस्तक मन पर्छ', LETTER: 'Unit 4: साथीलाई चिठी', SPORTS: 'Unit 5: खेलकुदको महत्व', LIE: 'Unit 6: भुटको परिणाम', MAHAVIR: 'Unit 7: समाजसेवी महावीर पुन', ASPARAGUS: 'Unit 8: कुरिलो खेती', PRIDE: 'Unit 9: घमण्डको फल', RIVER: 'Unit 10: सानी नदी', MUSEUM: 'Unit 11: नारायणहिटी दरबार सङ्ग्रहालय', NISAFF: 'Unit 12: निसाफ', GHALEGAUN: 'Unit 13: घले गाउँ', JUNATARA: 'Unit 14: जुनतारा छुन', SATHI: 'Unit 15: साथी' }[group.unitCode ?? 'GURU']) + '; Day ' + group.day + '; learning-outcome column; normalized English rendering' },
  })),
);

const gradeFiveNepaliLearningOutcomes = gradeFiveNepaliRows.flatMap((group) =>
  group.indicators.map((indicator, index) => ({
    outcomeCode: 'CDC-G5-NEP-P' + String(group.page).padStart(3, '0') + '-' + String(index + 1).padStart(2, '0'),
    sourceCode: 'CDC-STUDENT-ASSESSMENT-GUIDE-G4-5-2083', sourceVersion: '2083',
    grade: 5, subjectCode: 'NEP', subjectName: 'Nepali',
    themeTitle: group.theme, skillArea: ['listening', 'speaking', 'reading', 'writing', 'vocabulary', 'language_structure'][index],
    indicator, suggestedAssessmentTasks: ['Oral language task', 'Reading or writing task'],
    suggestedAssessmentTools: ['Observation checklist', 'Student work sample', 'Oral questions'],
    sourceLocation: { pdfPage: group.page, section: 'Grade 5 Nepali assessment form: ' + group.theme + '; first-pass transcription' },
  })),
);

const gradeTwoMathLearningOutcomes = [{"code":"FAMILY-001","theme":"म र मेरो परिवार","page":61,"text":"समान प्रकृतिका भाँडाहरूको अवलोकन गरी क्षमता तुलना गर्न।"},{"code":"FAMILY-002","theme":"म र मेरो परिवार","page":61,"text":"विभिन्न भाँडाहरूको क्षमताको अनुमान गर्न र अप्रामाणिक नापद्वारा नापेर पुष्टि गर्न।"},{"code":"DAILY-001","theme":"मेरो दैनिक जीवन","page":62,"text":"घडी हेरी घण्टा र मिनेटमा समय भन्न र लेख्न।"},{"code":"DAILY-002","theme":"मेरो दैनिक जीवन","page":62,"text":"क्यालेन्डर हेरी कुनै दिनको मिति (साल, महिना, गते र बार) भन्न र लेख्न।"},{"code":"COMMUNITY-001","theme":"हाम्रो समुदाय","page":63,"text":"तीन अङ्कसम्मका सङ्ख्याहरू तुलना गरी बढ्दो वा घट्दो क्रममा पढ्न र लेख्न।"},{"code":"COMMUNITY-002","theme":"हाम्रो समुदाय","page":63,"text":"तीन अङ्कसम्म बनेका सङ्ख्याहरूमा जोर र बिजोर सङ्ख्या पहिचान गर्न।"},{"code":"COMMUNITY-003","theme":"हाम्रो समुदाय","page":63,"text":"किलोग्राम र ग्रामको सम्बन्ध बताउन।"},{"code":"COMMUNITY-004","theme":"हाम्रो समुदाय","page":63,"text":"१०० ग्रामदेखि १ किलोग्रामसम्मका प्रमाणिक ढक प्रयोग गरी वरपरका वस्तुको तौल लिन।"},{"code":"SCHOOL-001","theme":"हाम्रो विद्यालय","page":64,"text":"लम्बाइको नापको प्रमाणिक एकाइ पहिचान गरी रुलरको प्रयोगबाट वस्तुको नाप सेन्टिमिटर र मिलिमिटर स्केलमा पढ्न।"},{"code":"SCHOOL-002","theme":"हाम्रो विद्यालय","page":64,"text":"विभिन्न वस्तुको लम्बाइ सेन्टिमिटर स्केलमा अनुमान गर्न, नाप्न र पुष्टि गर्न।"},{"code":"SCHOOL-003","theme":"हाम्रो विद्यालय","page":64,"text":"समान प्रकृतिका वर्गाकार वा आयताकार सतहको अवलोकन गरी धेरै र थोरै क्षेत्रफल तुलना गर्न।"},{"code":"SCHOOL-004","theme":"हाम्रो विद्यालय","page":64,"text":"गुणनलाई दोहोरिएको जोडको रूपमा व्यक्त गर्न।"},{"code":"SCHOOL-005","theme":"हाम्रो विद्यालय","page":65,"text":"सिङ्गो, आधा र एक चौथाइको अवधारणाका आधारमा वस्तुहरूको तुलना गर्न।"},{"code":"CREATION-001","theme":"मेरो सिर्जना","page":66,"text":"सिन्का, तार, बाँस, किला, बाँसका चोया र डोरीजस्ता ठोस वस्तु प्रयोग गरी त्रिभुज र चतुर्भुजका आकार बनाउन।"},{"code":"CREATION-002","theme":"मेरो सिर्जना","page":66,"text":"त्रिभुज, चतुर्भुज र वृत्तका आकार ट्रेस गर्न।"},{"code":"CREATION-003","theme":"मेरो सिर्जना","page":66,"text":"भुजा र कुनाका आधारमा त्रिभुज र चतुर्भुज पहिचान गरी तिनका भुजा र कुनाको सङ्ख्या बताउन।"},{"code":"COMMUNICATION-001","theme":"सञ्चार प्रविधि र बजार","page":67,"text":"रु. १००० सम्मका सिक्का तथा नोट चिन्न।"},{"code":"COMMUNICATION-002","theme":"सञ्चार प्रविधि र बजार","page":67,"text":"रुपान्तर गर्न नपर्ने मुद्रा सम्बन्धी जोड र घटाउ गर्न।"},{"code":"COMMUNICATION-003","theme":"सञ्चार प्रविधि र बजार","page":67,"text":"दिइएको तालिकाबाट जानकारी लिन र दिन।"},{"code":"COMMUNICATION-004","theme":"सञ्चार प्रविधि र बजार","page":67,"text":"दिइएको चित्रग्राफबाट सदस्यहरूको सङ्ख्या गनेर तालिकामा प्रस्तुत गर्न।"},{"code":"NUMBER-001","theme":"सङ्ख्याको ज्ञान","page":68,"text":"१००० सम्मका सङ्ख्यालाई देवनागरी सङ्ख्याङ्कन पद्धतिमा स्थानमान तालिकामा प्रस्तुत गर्न, स्थानमान भन्न, पढ्न र लेख्न।"},{"code":"NUMBER-002","theme":"सङ्ख्याको ज्ञान","page":68,"text":"१०० सम्मका सङ्ख्यालाई देवनागरी सङ्ख्याङ्कन पद्धतिअनुसार अक्षरमा पढ्न र लेख्न।"},{"code":"NUMBER-003","theme":"सङ्ख्याको ज्ञान","page":68,"text":"१००० सम्मका सङ्ख्यालाई हिन्दु-अरेबिक सङ्ख्याङ्कन पद्धतिमा स्थानमान तालिकामा प्रस्तुत गर्न, स्थानमान भन्न, पढ्न र लेख्न।"},{"code":"NUMBER-004","theme":"सङ्ख्याको ज्ञान","page":68,"text":"१०० सम्मका सङ्ख्यालाई हिन्दु-अरेबिक सङ्ख्याङ्कन पद्धतिअनुसार अक्षरमा पढ्न र लेख्न।"},{"code":"OPERATIONS-001","theme":"गणितका आधारभूत क्रिया","page":69,"text":"ठोस सामग्री, चित्र, स्थानमान तालिका र सङ्केत प्रयोग गरी हात नलाई वा हात लगाई योगफल १००० आउनेसम्मका सङ्ख्याहरूको जोड गर्न।"},{"code":"OPERATIONS-002","theme":"गणितका आधारभूत क्रिया","page":69,"text":"ठोस सामग्री, चित्र, स्थानमान तालिका र सङ्केत प्रयोग गरी तीन अङ्कसम्मका सङ्ख्याको सापटी लिनुपर्ने वा नपर्ने घटाउ गर्न।"},{"code":"OPERATIONS-003","theme":"गणितका आधारभूत क्रिया","page":69,"text":"१० सम्मको गुणन तालिका निर्माण गर्न।"},{"code":"OPERATIONS-004","theme":"गणितका आधारभूत क्रिया","page":69,"text":"१० सम्मको गुणन तालिकामा आधारित रहेर दुई अङ्कसम्मका सङ्ख्यालाई १० सम्मको सङ्ख्याले निःशेष भाग जाने भाग गर्न।"}].map((item) => ({
  outcomeCode: `CDC-G2-MATH-${item.code}`,
  sourceCode: 'CDC-STUDENT-ASSESSMENT-GUIDE-G1-3-2076',
  sourceVersion: '2076',
  grade: 2,
  subjectCode: 'MATH',
  subjectName: 'Mathematics',
  themeTitle: item.theme,
  skillArea: 'mathematical_reasoning',
  indicator: item.text,
  suggestedAssessmentTasks: ['मौखिक कार्य', 'लिखित कार्य', 'प्रयोगात्मक कार्य', 'अवलोकन'],
  suggestedAssessmentTools: ['रुजुसूची', 'विद्यार्थी कार्य नमुना', 'व्यावहारिक प्रदर्शन'],
  sourceLocation: { pdfPage: item.page, printedPage: item.page - 53, section: `Grade 2 Mathematics learning achievement assessment form: ${item.theme}; first-pass transcription` },
}));

const gradeThreeMathLearningOutcomes = [{"code":"DAILY-001","theme":"मेरो दैनिक जीवन","page":70,"text":"घडी हेरी घण्टा, मिनेट र सेकेन्डमा समय भन्न र लेख्न।"},{"code":"DAILY-002","theme":"मेरो दैनिक जीवन","page":70,"text":"वर्ष र महिना, महिना र हप्ता, हप्ता र दिन, दिन र घण्टा, घण्टा र मिनेट तथा मिनेट र सेकेन्डबीचको सम्बन्ध भन्न र लेख्न।"},{"code":"DAILY-003","theme":"मेरो दैनिक जीवन","page":70,"text":"कुनै काममा लागेको समय पत्ता लगाउन।"},{"code":"COMMUNITY-001","theme":"हाम्रो समुदाय","page":71,"text":"चार अङ्कसम्मका सङ्ख्याहरू तुलना गरी बढ्दो वा घट्दो क्रममा पढ्न र लेख्न।"},{"code":"COMMUNITY-002","theme":"हाम्रो समुदाय","page":71,"text":"स्थानीय सङ्ख्याङ्कन पद्धतिमा २० सम्म पढ्न र लेख्न।"},{"code":"COMMUNITY-003","theme":"हाम्रो समुदाय","page":71,"text":"आधा, एक चौथाइ, तीन चौथाइ, एक तिहाइ र दुई तिहाइलाई भिन्नको रूपमा लेख्न।"},{"code":"COMMUNITY-004","theme":"हाम्रो समुदाय","page":71,"text":"भिन्नहरूलाई सामग्री प्रयोग गरी देखाउन र चित्रबाट देखाइएका भिन्नहरू तुलना गर्न।"},{"code":"COMMUNITY-005","theme":"हाम्रो समुदाय","page":72,"text":"विभिन्न वस्तुको लम्बाइ मिटर वा सेन्टिमिटर स्केलमा अनुमान गर्न, नाप्न र पुष्टि गर्न।"},{"code":"CREATION-001","theme":"मेरो सिर्जना","page":73,"text":"दिइएको वस्तुको किनारा वा रेखाखण्डको नाप लिन र दिइएको नापको रेखाखण्ड कोर्न।"},{"code":"CREATION-002","theme":"मेरो सिर्जना","page":73,"text":"वरपर पाइने ठोस वस्तुमा बनेका कोणहरू देखाउन।"},{"code":"CREATION-003","theme":"मेरो सिर्जना","page":73,"text":"रुलरको प्रयोग गरी कोणहरू खिच्न, नाम लेख्न र सानो/ठूलो छुट्याउन।"},{"code":"CREATION-004","theme":"मेरो सिर्जना","page":73,"text":"समकोण पहिचान गर्न।"},{"code":"CREATION-005","theme":"मेरो सिर्जना","page":74,"text":"आयताकार र वर्गाकार सतह पहिचान गर्न।"},{"code":"COMMUNICATION-001","theme":"सञ्चार प्रविधि र बजार","page":75,"text":"रुपियाँलाई पैसामा र पैसालाई रुपियाँमा रूपान्तरण गर्न।"},{"code":"COMMUNICATION-002","theme":"सञ्चार प्रविधि र बजार","page":75,"text":"रुपियाँ र पैसासम्बन्धी रूपान्तरण गर्नुपर्ने र नपर्ने जोड तथा घटाउ गर्न।"},{"code":"COMMUNICATION-003","theme":"सञ्चार प्रविधि र बजार","page":75,"text":"लिटर र मिलिलिटरको सम्बन्ध बताउन।"},{"code":"COMMUNICATION-004","theme":"सञ्चार प्रविधि र बजार","page":75,"text":"विभिन्न क्षमताका भाँडाहरूको क्षमता लिटर र मिलिलिटर एकाइमा नाप्न।"},{"code":"COMMUNICATION-005","theme":"सञ्चार प्रविधि र बजार","page":75,"text":"लिटर र मिलिलिटरसँग सम्बन्धित जोड र घटाउ गर्न।"},{"code":"COMMUNICATION-006","theme":"सञ्चार प्रविधि र बजार","page":75,"text":"मिटर, सेन्टिमिटर र मिलिमिटरको सम्बन्ध बताउन।"}].map((item) => ({
  outcomeCode: `CDC-G3-MATH-${item.code}`,
  sourceCode: 'CDC-STUDENT-ASSESSMENT-GUIDE-G1-3-2076',
  sourceVersion: '2076',
  grade: 3,
  subjectCode: 'MATH',
  subjectName: 'Mathematics',
  themeTitle: item.theme,
  skillArea: 'mathematical_reasoning',
  indicator: item.text,
  suggestedAssessmentTasks: ['मौखिक कार्य', 'लिखित कार्य', 'प्रयोगात्मक कार्य', 'अवलोकन'],
  suggestedAssessmentTools: ['रुजुसूची', 'विद्यार्थी कार्य नमुना', 'व्यावहारिक प्रदर्शन'],
  sourceLocation: { pdfPage: item.page, printedPage: item.page - 53, section: `Grade 3 Mathematics learning achievement assessment form: ${item.theme}; first-pass transcription` },
}));

const gradeThreeMathAdditionalLearningOutcomes = [{"code":"MEASURE-001","theme":"सञ्चार प्रविधि र बजार","page":76,"text":"मिटरलाई सेन्टिमिटर र सेन्टिमिटरलाई मिलिमिटरमा रूपान्तरण गर्न।"},{"code":"MEASURE-002","theme":"सञ्चार प्रविधि र बजार","page":76,"text":"वस्तुहरूको तौल अनुमान गर्न, नाप्न र पुष्टि गर्न।"},{"code":"MEASURE-003","theme":"सञ्चार प्रविधि र बजार","page":76,"text":"किलोग्रामलाई ग्राममा रूपान्तरण गर्न।"},{"code":"MEASURE-004","theme":"सञ्चार प्रविधि र बजार","page":76,"text":"सङ्केतको प्रयोग गरी चित्रग्राफ बनाउन।"},{"code":"NUMBER-001","theme":"सङ्ख्याको ज्ञान","page":77,"text":"पाँच अङ्कसम्मका सङ्ख्यालाई देवनागरी र हिन्दु-अरेबिक सङ्ख्याङ्कन पद्धतिमा स्थानमान तालिकामा प्रस्तुत गर्न, स्थानमान भन्न, पढ्न र लेख्न।"},{"code":"NUMBER-002","theme":"सङ्ख्याको ज्ञान","page":77,"text":"१००० सम्मका सङ्ख्यालाई देवनागरी तथा हिन्दु-अरेबिक सङ्ख्याङ्कन पद्धतिअनुसार अक्षरमा पढ्न र लेख्न।"},{"code":"NUMBER-003","theme":"सङ्ख्याको ज्ञान","page":78,"text":"सङ्ख्याको ढाँचा पहिचान गर्न।"},{"code":"NUMBER-004","theme":"सङ्ख्याको ज्ञान","page":78,"text":"चार अङ्कसम्मका सङ्ख्यालाई =, > र < सङ्केत प्रयोग गरी तुलना गर्न।"},{"code":"OPERATIONS-001","theme":"गणितका आधारभूत क्रिया","page":79,"text":"स्थानमान तालिका र सङ्केत प्रयोग गरी योगफल १०,००० सम्म आउने चार अङ्कसम्मका सङ्ख्याहरूको जोड गर्न।"},{"code":"OPERATIONS-002","theme":"गणितका आधारभूत क्रिया","page":79,"text":"जोड र घटाउबीचको सम्बन्ध पहिचान गर्न।"},{"code":"OPERATIONS-003","theme":"गणितका आधारभूत क्रिया","page":79,"text":"स्थानमान तालिका र सङ्केत प्रयोग गरी तीन अङ्कसम्मका सङ्ख्याको सापटी लिनुपर्ने घटाउ गर्न।"},{"code":"OPERATIONS-004","theme":"गणितका आधारभूत क्रिया","page":79,"text":"तीन अङ्कसम्मको सङ्ख्यालाई दुई अङ्कको सङ्ख्याले गुणन गर्न।"},{"code":"OPERATIONS-005","theme":"गणितका आधारभूत क्रिया","page":79,"text":"तीन अङ्कसम्मको सङ्ख्यालाई १० सम्मको सङ्ख्याले भाग गरी शेष नआउने र शेष आउने भाग गर्न।"},{"code":"AREA-001","theme":"नाप","page":80,"text":"वर्ग कोठाहरूको सङ्ख्या गनेर वर्गाकार वा आयताकार समतलीय सतहको क्षेत्रफल पत्ता लगाउन।"}].map((item) => ({
  outcomeCode: `CDC-G3-MATH-${item.code}`,
  sourceCode: 'CDC-STUDENT-ASSESSMENT-GUIDE-G1-3-2076',
  sourceVersion: '2076',
  grade: 3,
  subjectCode: 'MATH',
  subjectName: 'Mathematics',
  themeTitle: item.theme,
  skillArea: 'mathematical_reasoning',
  indicator: item.text,
  suggestedAssessmentTasks: ['मौखिक कार्य', 'लिखित कार्य', 'प्रयोगात्मक कार्य', 'अवलोकन'],
  suggestedAssessmentTools: ['रुजुसूची', 'विद्यार्थी कार्य नमुना', 'व्यावहारिक प्रदर्शन'],
  sourceLocation: { pdfPage: item.page, printedPage: item.page - 53, section: `Grade 3 Mathematics learning achievement assessment form: ${item.theme}; first-pass transcription` },
}));

const gradeOneMathLearningOutcomes = [
  { code: 'G1-MATH-FAMILY-001', theme: 'म र मेरो परिवार', page: 54, indicator: 'स्थानका आधारमा वस्तुहरूलाई भित्र र बाहिर, अगाडि र पछाडि, तल र माथि, दायाँ र बायाँ तथा बीच, नजिक र टाढा छुट्याउन।' },
  { code: 'G1-MATH-FAMILY-002', theme: 'म र मेरो परिवार', page: 54, indicator: 'देवनागरी सङ्ख्याङ्कन पद्धतिमा १० सम्म गन्ती गर्न, पढ्न, लेख्न र तुलना गर्न।' },
  { code: 'G1-MATH-FAMILY-003', theme: 'म र मेरो परिवार', page: 54, indicator: 'देवनागरी सङ्ख्याङ्कन पद्धतिमा ११ देखि २० सम्म गन्ती गर्न, पढ्न, लेख्न र तुलना गर्न।' },
  { code: 'G1-MATH-FAMILY-004', theme: 'म र मेरो परिवार', page: 54, indicator: 'हिन्दु-अरेबिक सङ्ख्याङ्कन पद्धतिमा २० सम्म गन्ती गर्न, पढ्न, लेख्न र तुलना गर्न।' },
  { code: 'G1-MATH-DAILY-001', theme: 'मेरो दैनिक जीवन', page: 55, indicator: 'दैनिक क्रियाकलापहरूको समय बताउन।' },
  { code: 'G1-MATH-DAILY-002', theme: 'मेरो दैनिक जीवन', page: 55, indicator: 'हप्ताका दिनहरू क्रमसँग भन्न र लेख्न।' },
  { code: 'G1-MATH-COMMUNITY-001', theme: 'हाम्रो समुदाय', page: 56, indicator: 'देवनागरी सङ्ख्याङ्कन पद्धतिमा २१ देखि १०० सम्म गन्ती गर्न, पढ्न, लेख्न र तुलना गर्न।' },
  { code: 'G1-MATH-COMMUNITY-002', theme: 'हाम्रो समुदाय', page: 56, indicator: 'देवनागरी सङ्ख्याङ्कन पद्धतिमा एकदेखि बीससम्मका सङ्ख्या अक्षरमा पढ्न र लेख्न।' },
  { code: 'G1-MATH-COMMUNITY-003', theme: 'हाम्रो समुदाय', page: 56, indicator: 'ठोस वस्तुको प्रयोग गरी २० सम्मका सङ्ख्याहरूलाई जोर र बिजोर सङ्ख्यामा वर्गीकरण गर्न।' },
  { code: 'G1-MATH-COMMUNITY-004', theme: 'हाम्रो समुदाय', page: 56, indicator: 'ठोस सामग्री, चित्र र सङ्केत प्रयोग गरी योगफल १० आउने दुईवटा सङ्ख्याहरूको जोड गर्न।' },
  { code: 'G1-MATH-COMMUNITY-005', theme: 'हाम्रो समुदाय', page: 56, indicator: 'योगफल २० सम्म आउने तीनवटासम्म सङ्ख्याहरूको जोड गर्न।' },
  { code: 'G1-MATH-COMMUNITY-006', theme: 'हाम्रो समुदाय', page: 57, indicator: 'अप्रामाणिक नापको प्रयोग गरी ठोस वस्तुहरू नापेर अग्लो र होचो, लामो र छोटो छुट्याउन।' },
  { code: 'G1-MATH-SCHOOL-001', theme: 'हाम्रो विद्यालय', page: 58, indicator: 'पहिलोदेखि दसौँसम्मका स्थान पहिचान गर्न।' },
  { code: 'G1-MATH-SCHOOL-002', theme: 'हाम्रो विद्यालय', page: 58, indicator: 'ठोस सामग्री, चित्र र सङ्केत प्रयोग गरी हात नलगाई आउने र योगफल १०० सम्म आउने दुईवटा सङ्ख्याहरूको जोड गर्न।' },
  { code: 'G1-MATH-SCHOOL-003', theme: 'हाम्रो विद्यालय', page: 58, indicator: 'ठोस वस्तुको प्रयोग गरी १० सम्मका सङ्ख्याको घटाउ गर्न।' },
  { code: 'G1-MATH-SCHOOL-004', theme: 'हाम्रो विद्यालय', page: 58, indicator: 'ठोस वस्तुको प्रयोग गरी २० सम्मका सङ्ख्याको घटाउ गर्न।' },
  { code: 'G1-MATH-CREATION-001', theme: 'मेरो सिर्जना', page: 59, indicator: 'सिधा र वक्र रेखा पहिचान गर्न तथा सिधा रेखा र वक्र रेखा कोर्न।' },
  { code: 'G1-MATH-CREATION-002', theme: 'मेरो सिर्जना', page: 59, indicator: 'आफ्नो वरपर पाइने वस्तुमा भएका ज्यामितीय आकारहरू (त्रिभुज, चतुर्भुज र वृत्त) चिनाउन।' },
  { code: 'G1-MATH-COMMUNICATION-001', theme: 'सञ्चार प्रविधि र बजार', page: 60, indicator: 'चलनचल्ती रहेका नेपाली सिक्का तथा नोट चिन्न र तिनको प्रयोग गर्न।' },
  { code: 'G1-MATH-COMMUNICATION-002', theme: 'सञ्चार प्रविधि र बजार', page: 60, indicator: 'चित्रकथाबाट जानकारी लिन र दिन।' },
].map((item) => ({
  outcomeCode: `CDC-${item.code}`,
  sourceCode: 'CDC-STUDENT-ASSESSMENT-GUIDE-G1-3-2076',
  sourceVersion: '2076',
  grade: 1,
  subjectCode: 'MATH',
  subjectName: 'Mathematics',
  themeTitle: item.theme,
  skillArea: 'mathematical_reasoning',
  indicator: item.indicator,
  suggestedAssessmentTasks: ['अवलोकन', 'मौखिक प्रश्नोत्तर', 'लिखित कार्य', 'परियोजना कार्य'],
  suggestedAssessmentTools: ['रुजुसूची', 'मौखिक प्रश्नोत्तर', 'विद्यार्थी कार्य नमुना'],
  sourceLocation: {
    pdfPage: item.page,
    printedPage: item.page - 53,
    section: `Grade 1 Mathematics learning achievement assessment form: ${item.theme}`,
  },
}));
const assessmentScales = [
  {
    scaleCode: 'CDC-G45-LEARNING-OUTCOME-LEVEL-2083',
    sourceCode: 'CDC-STUDENT-ASSESSMENT-GUIDE-G4-5-2083',
    title: 'Learning outcome achievement level scale (1-4)',
    grades: [4,5], scaleType: 'learning_outcome_level',
    levels: [
      { level: 4, title: 'Level 4', description: 'Fourth level on the four-point learning-outcome achievement scale.' },
      { level: 3, title: 'Level 3', description: 'Third level on the four-point learning-outcome achievement scale.' },
      { level: 2, title: 'Level 2', description: 'Second level; provide additional formative support and reassess.' },
      { level: 1, title: 'Level 1', description: 'First level; identify learning difficulty, provide corrective or remedial support and reassess.' },
    ],
    calculationRule: 'Record each assessed learning outcome on a 1-4 scale. Achievement percentage = sum of achievement-level scores / (4 × number of assessed learning outcomes) × 100. Provide additional support and reassessment for outcomes at levels 1 or 2; do not leave learners behind at lower levels.',
    sourceLocation: { page: 14, section: 'Recording and interpreting learning outcome achievement' },
  },
  {
    scaleCode: 'CDC-G45-PERCENT-LETTER-GRADE-2083',
    sourceCode: 'CDC-STUDENT-ASSESSMENT-GUIDE-G4-5-2083',
    title: 'Achievement percentage to letter-grade scale',
    grades: [4,5], scaleType: 'percentage_grade',
    levels: [
      { minPercent: 90, maxPercent: 100, grade: 'A+', gpa: 4.0, title: 'Outstanding' },
      { minPercent: 80, maxPercent: 90, grade: 'A', gpa: 3.6, title: 'Excellent' },
      { minPercent: 70, maxPercent: 80, grade: 'B+', gpa: 3.2, title: 'Very Good' },
      { minPercent: 60, maxPercent: 70, grade: 'B', gpa: 2.8, title: 'Good' },
      { minPercent: 50, maxPercent: 60, grade: 'C+', gpa: 2.4, title: 'Satisfactory' },
      { minPercent: 40, maxPercent: 50, grade: 'C', gpa: 2.0, title: 'Acceptable' },
      { minPercent: 35, maxPercent: 40, grade: 'D', gpa: 1.6, title: 'Basic' },
      { minPercent: 0, maxPercent: 35, grade: 'NG', title: 'Not graded' },
    ],
    calculationRule: 'Use lower-inclusive and upper-exclusive percentage intervals except the top band, which includes 100. The guide prints the achievement bands and corresponding grade/GPA values.',
    sourceLocation: { page: 15, section: 'Achievement percentage to letter grade conversion' },
  },

  {
    scaleCode: 'CDC-G13-LEARNING-OUTCOME-LEVEL-2076',
    sourceCode: 'CDC-STUDENT-ASSESSMENT-GUIDE-G1-3-2076',
    title: 'Learning outcome achievement scale (1-4) with RA and AARC',
    grades: [1,2,3], scaleType: 'learning_outcome_level',
    levels: [
      { level: 1, title: 'Below basic', description: 'Student cannot perform the task and needs remedial class.' },
      { level: 2, title: 'Basic', description: 'Student can partly perform the task but still needs some remedial class.' },
      { level: 3, title: 'Proficient', description: 'Student can satisfactorily perform the task.' },
      { level: 4, title: 'Advanced', description: 'Student can perfectly perform the task.' },
    ],
    calculationRule: 'Record a 1-4 rating for each learning outcome at Regular Assessment (RA) and again after remedial support at Assessment After Remedial Class (AARC). The guide states that learners should achieve at least level 3 in each learning outcome to move ahead; outcomes below level 3 require support and reassessment. For an outcome-area percentage: sum of achievement-level scores × 100 / (4 × number of assessed learning outcomes).',
    sourceLocation: { page: 9, section: 'Achievement level and percentage calculation' },
  },
  {
    scaleCode: 'CDC-G13-PERCENT-LETTER-GRADE-2076',
    sourceCode: 'CDC-STUDENT-ASSESSMENT-GUIDE-G1-3-2076',
    title: 'Achievement percentage to letter-grade scale',
    grades: [1,2,3], scaleType: 'percentage_grade',
    levels: [
      { minPercent: 90, maxPercent: 100, grade: 'A*', title: 'Excellent' },
      { minPercent: 75, maxPercent: 90, grade: 'A', title: 'High' },
      { minPercent: 60, maxPercent: 75, grade: 'B', title: 'Good' },
      { minPercent: 45, maxPercent: 60, grade: 'C', title: 'Average' },
      { minPercent: 30, maxPercent: 45, grade: 'D', title: 'Weak' },
      { minPercent: 0, maxPercent: 30, grade: 'E', title: 'Very weak' },
    ],
    calculationRule: 'Use lower-inclusive and upper-exclusive percentage intervals except the top band, which includes 100. These bands belong to this Grades 1-3 guide and must not be substituted for the separate Grades 4-5 or higher-grade conversion scales.',
    sourceLocation: { page: 10, section: 'Achievement percentage and letter grade conversion' },
  },
];


const curriculumSubjectDefinitions = [
  { subjectCode: 'NEP', subjectName: 'Nepali', subjectNameNe: 'नेपाली', subjectType: 'compulsory' },
  { subjectCode: 'MATH', subjectName: 'Mathematics', subjectNameNe: 'गणित', subjectType: 'compulsory' },
  { subjectCode: 'SCI', subjectName: 'Science and Technology', subjectNameNe: 'विज्ञान तथा प्रविधि', subjectType: 'compulsory' },
  { subjectCode: 'SOC', subjectName: 'Social Studies and Human Value Education', subjectNameNe: 'सामाजिक अध्ययन तथा मानव मूल्य शिक्षा', subjectType: 'compulsory' },
  { subjectCode: 'HPE', subjectName: 'Health, Physical Education and Creative Arts', subjectNameNe: 'स्वास्थ्य, शारीरिक तथा सिर्जनात्मक कला', subjectType: 'compulsory' },
  { subjectCode: 'LOCAL', subjectName: 'Mother Tongue / Local Subject', subjectNameNe: 'मातृभाषा वा स्थानीय विषय', subjectType: 'local' },
];
const curriculumSubjectSeeds = [
  ...[4, 5].flatMap((grade) => curriculumSubjectDefinitions.map((subject) => ({
    educationLevel: 'BASIC', grade, ...subject,
    sourceCode: 'CDC-STUDENT-ASSESSMENT-GUIDE-G4-5-2083', sourceVersion: '2083',
    sourceLocation: { page: 4, section: 'Introduction: seven subject areas for Basic Level Grades 4-5' },
    notes: 'This source verifies the subject identity/list only. Credit hours, annual working hours, unit sequence and topic content are intentionally left blank until cross-checked against the corresponding approved curriculum subject section.',
  }))),
  {
    educationLevel: 'BASIC', grade: 4, subjectCode: 'ENG', subjectName: 'English',
    subjectType: 'compulsory', creditHours: 5, annualWorkingHours: 160,
    sourceCode: 'CDC-BASIC-CURRICULUM-G4-5-2078', sourceVersion: '2078',
    sourceLocation: { page: 45, section: 'English curriculum header: Grades 4-5, credit hours and annual working hours' },
    notes: 'The official curriculum states 5 credit hours and 160 annual working hours for the combined Grades 4-5 English curriculum; this grade-specific row supports filtering by grade and does not imply different grade-wise hour allocations.',
  },
  {
    educationLevel: 'BASIC', grade: 5, subjectCode: 'ENG', subjectName: 'English',
    subjectType: 'compulsory', creditHours: 5, annualWorkingHours: 160,
    sourceCode: 'CDC-BASIC-CURRICULUM-G4-5-2078', sourceVersion: '2078',
    sourceLocation: { page: 45, section: 'English curriculum header: Grades 4-5, credit hours and annual working hours' },
    notes: 'The official curriculum states 5 credit hours and 160 annual working hours for the combined Grades 4-5 English curriculum; this grade-specific row supports filtering by grade and does not imply different grade-wise hour allocations.',
  },
];

async function main() {
  const mode = process.argv.includes('--validate-only') ? 'validate-only' : process.argv.includes('--apply') ? 'apply' : process.argv.includes('--dry-run') ? 'dry-run' : undefined;
  if (!mode || process.argv.filter((arg) => ['--validate-only', '--apply', '--dry-run'].includes(arg)).length !== 1) {
    throw new Error('Usage: npm run seed:learning-activities -- --validate-only | --dry-run | --apply');
  }
  validateGradeFourNepaliTeacherGuideRows();
  if (mode === 'validate-only') {
    console.log('Grade 4 Nepali teacher-guide seed integrity: PASS (15 units, 159 daily records, 426 outcomes).');
    return;
  }
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is not configured.');
  await mongoose.connect(process.env.MONGODB_URI);
  const db = mongoose.connection.db;
  if (!db) throw new Error('MongoDB connection was not established.');

  const sourceCollection = db.collection('cdc_curriculum_sources');
  const activityCollection = db.collection('cdc_learning_activities');
  const schemeCollection = db.collection('cdc_assessment_schemes');
  const rubricCollection = db.collection('cdc_assessment_rubrics');
  const methodCollection = db.collection('cdc_assessment_methods');
  const scaleCollection = db.collection('cdc_assessment_scales');
  const outcomeCollection = db.collection('cdc_learning_outcomes');
  const curriculumSubjectCollection = db.collection('cdc_curriculum_subject_hierarchy');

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
  const methodDocs = assessmentMethods.map((item) => ({
    ...item, sourceId: sourceIds.get(item.sourceCode), isActive: true,
  }));
  const outcomeDocs = [...learningOutcomes, ...gradeTwoEnglishLearningOutcomes, ...gradeThreeEnglishLearningOutcomes, ...gradeFourFiveEnglishLearningOutcomes, ...gradeFourFiveMathLearningOutcomes, ...gradeFourFiveSocialStudiesLearningOutcomes, ...gradeFourFiveScienceLearningOutcomes, ...gradeFourFiveHpeLearningOutcomes, ...gradeFiveNepaliLearningOutcomes, ...gradeFourNepaliTeacherGuideLearningOutcomes, ...nepaliLearningOutcomes, ...nepaliDailyLifeLearningOutcomes, ...nepaliThemeLearningOutcomes, ...gradeTwoNepaliLearningOutcomes, ...gradeThreeNepaliLearningOutcomes, ...gradeOneMathLearningOutcomes, ...gradeTwoMathLearningOutcomes, ...gradeThreeMathLearningOutcomes, ...gradeThreeMathAdditionalLearningOutcomes].map((item) => ({ ...item, sourceId: sourceIds.get(item.sourceCode), isActive: true }));
  const scaleDocs = assessmentScales.map((item) => ({
    ...item, sourceId: sourceIds.get(item.sourceCode), isActive: true,
  }));
  const curriculumSubjectDocs = curriculumSubjectSeeds.map((item) => ({
    ...item, sourceId: sourceIds.get(item.sourceCode), isActive: true,
  }));

  // Fail closed before either preview or writes if a source reference or natural key is invalid.
  const outcomeCodes = outcomeDocs.map((item) => item.outcomeCode);
  if (outcomeCodes.some((code) => !code) || new Set(outcomeCodes).size !== outcomeCodes.length) {
    throw new Error('Duplicate or missing learning outcomeCode detected in seed data.');
  }
  const curriculumSubjectKeys = curriculumSubjectDocs.map((item) =>
    [item.educationLevel, item.grade, item.subjectCode, item.sourceVersion].join(':'),
  );
  if (curriculumSubjectKeys.some((key) => !key) || new Set(curriculumSubjectKeys).size !== curriculumSubjectKeys.length) {
    throw new Error('Duplicate or missing CDC curriculum subject natural key detected in seed data.');
  }
  if (curriculumSubjectDocs.some((item) =>
    item.grade < 0 || item.grade > 12 ||
    (item.grade === 0 && item.educationLevel !== 'ECED') ||
    ('creditHours' in item && typeof item.creditHours === 'number' && item.creditHours < 0) ||
    ('annualWorkingHours' in item && typeof item.annualWorkingHours === 'number' && item.annualWorkingHours < 0),
  )) {
    throw new Error('Invalid grade or negative credit/working hours detected in CDC curriculum subject seed.');
  }
  const schemeCodes = schemeDocs.map((item) => item.schemeCode);
  if (schemeCodes.some((code) => !code) || new Set(schemeCodes).size !== schemeCodes.length) {
    throw new Error('Duplicate or missing assessment schemeCode detected in seed data.');
  }
  for (const scheme of schemeDocs) {
    const componentTotal = scheme.components.reduce((sum, component) => sum + component.marks, 0);
    if (
      !Array.isArray(scheme.grades) || scheme.grades.length === 0 ||
      scheme.grades.some((grade) => !Number.isInteger(grade) || grade < 1 || grade > 12) ||
      componentTotal !== scheme.internalTotal ||
      scheme.internalTotal + scheme.externalTotal !== 100
    ) {
      throw new Error(`Invalid assessment scheme allocation or grade scope: ${scheme.schemeCode}`);
    }
  }
  const rubricCodes = rubricDocs.map((item) => item.rubricCode);
  if (rubricCodes.some((code) => !code) || new Set(rubricCodes).size !== rubricCodes.length) {
    throw new Error('Duplicate or missing assessment rubricCode detected in seed data.');
  }
  for (const rubric of rubricDocs) {
    const criteriaTotal = rubric.criteria.reduce((sum, criterion) => sum + criterion.maximum, 0);
    const hasCriterionConversions = rubric.criteria.some((criterion) => typeof criterion.reportedMaximum === 'number');
    const reportedCriteriaTotal = hasCriterionConversions
      ? rubric.criteria.reduce((sum, criterion) => sum + (criterion.reportedMaximum ?? criterion.maximum), 0)
      : rubric.rawMaximum * rubric.conversionMultiplier;
    if (
      !Array.isArray(rubric.grades) || rubric.grades.length === 0 ||
      rubric.grades.some((grade) => !Number.isInteger(grade) || grade < 1 || grade > 12) ||
      criteriaTotal !== rubric.rawMaximum || reportedCriteriaTotal !== rubric.reportedMaximum || rubric.reportedMaximum <= 0 || rubric.conversionMultiplier <= 0
    ) {
      throw new Error(`Invalid assessment rubric scope, maximum or conversion: ${rubric.rubricCode}`);
    }
  }
  const methodCodes = methodDocs.map((item) => item.methodCode);
  if (methodCodes.some((code) => !code) || new Set(methodCodes).size !== methodCodes.length) {
    throw new Error('Duplicate or missing assessment methodCode detected in seed data.');
  }
  if (methodDocs.some((item) =>
    !Array.isArray(item.grades) || item.grades.length === 0 ||
    item.grades.some((grade) => !Number.isInteger(grade) || grade < 1 || grade > 12),
  )) {
    throw new Error('Invalid grade scope detected in CDC assessment method seed.');
  }
  const requiredSourceDocs = [...activityDocs, ...schemeDocs, ...rubricDocs, ...methodDocs, ...outcomeDocs, ...scaleDocs, ...curriculumSubjectDocs];
  if (requiredSourceDocs.some((item) => !item.sourceId)) {
    throw new Error('A seeded record references a sourceCode that is not registered in the source manifest.');
  }

  const preview = {
    mode, sources: sources.length, activities: activityDocs.length,
    assessmentSchemes: schemeDocs.length, rubrics: rubricDocs.length,
    assessmentMethods: methodDocs.length, assessmentScales: scaleDocs.length,
    learningOutcomes: outcomeDocs.length,
    curriculumSubjects: curriculumSubjectDocs.length,
    byGrade: [1,2,3,4,5,9,11].map((grade) => ({ grade, activities: activityDocs.filter((item) => item.grades.includes(grade)).length, learningOutcomes: outcomeDocs.filter((item) => item.grade === grade).length })),
    learningOutcomesBySubject: [...new Set(outcomeDocs.map((item) => item.subjectCode))].sort().map((subjectCode) => ({ subjectCode, count: outcomeDocs.filter((item) => item.subjectCode === subjectCode).length })),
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
  for (const item of methodDocs) {
    await methodCollection.updateOne({ methodCode: item.methodCode }, { $setOnInsert: { ...item, createdAt: new Date(), updatedAt: new Date() } }, { upsert: true });
  }
  for (const item of outcomeDocs) {
    await outcomeCollection.updateOne({ outcomeCode: item.outcomeCode }, { $setOnInsert: { ...item, createdAt: new Date(), updatedAt: new Date() } }, { upsert: true });
  }
  for (const item of scaleDocs) {
    await scaleCollection.updateOne({ scaleCode: item.scaleCode }, { $setOnInsert: { ...item, createdAt: new Date(), updatedAt: new Date() } }, { upsert: true });
  }
  for (const item of curriculumSubjectDocs) {
    await curriculumSubjectCollection.updateOne(
      { educationLevel: item.educationLevel, grade: item.grade, subjectCode: item.subjectCode, sourceVersion: item.sourceVersion },
      { $setOnInsert: { ...item, createdAt: new Date(), updatedAt: new Date() } },
      { upsert: true },
    );
  }
  console.log('CDC learning activity master seed completed. Existing records were preserved.');
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
}).finally(async () => {
  await mongoose.disconnect();
});
