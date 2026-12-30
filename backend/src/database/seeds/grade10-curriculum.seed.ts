import mongoose from 'mongoose';

type LessonSeed = { title: string; titleNe: string; topics: string[]; topicsNe: string[] };
type UnitSeed = { title: string; titleNe: string; lessons: LessonSeed[] };
type SubjectSeed = { code: string; schoolSubjectCode: string; name: string; nameNe: string; units: UnitSeed[] };

// Curriculum structure is stored as reusable national reference data, not school-owned content.
// Unit and lesson titles follow CDC Grade 10 textbooks; topic labels are learning-content
// headings for question-bank mapping and should be checked against the current textbook edition.
const subjects: SubjectSeed[] = [
  {
    code: 'NEP', schoolSubjectCode: 'C10-NEP', name: 'Nepali', nameNe: 'नेपाली',
    units: [
      ['उज्यालो यात्रा','कविता',[ 'कविताको भाव', 'प्रतीक र बिम्ब', 'शब्दार्थ तथा सन्दर्भ' ]],
      ['घरझगडा','कथा',[ 'कथावस्तु', 'चरित्रचित्रण', 'कथाको सन्देश' ]],
      ['चिकित्सा विज्ञान र आयुर्वेद चिकित्सा','निबन्ध',[ 'आधुनिक चिकित्सा', 'आयुर्वेद चिकित्सा', 'तुलनात्मक अध्ययन' ]],
      ['यस्तो कहिल्यै नहोस्','मनोवाद',[ 'मनोवादको संरचना', 'भाव र मनोदशा', 'भाषाशैली' ]],
      ['लक्ष्मीप्रसाद देवकोटा','जीवनी',[ 'जीवन परिचय', 'साहित्यिक योगदान', 'व्यक्तित्व र कृतित्व' ]],
      ['अधिकार ठुलो कि कर्तव्य ठुलो ?','वादविवाद',[ 'तर्क प्रस्तुति', 'अधिकार र कर्तव्य', 'वादविवाद सीप' ]],
      ['शत्रु','कथा',[ 'कथावस्तु', 'द्वन्द्व र चरित्र', 'कथाको उद्देश्य' ]],
      ['नेपाली हाम्रो श्रम र सिप','कविता',[ 'श्रमको सम्मान', 'सीप र आत्मनिर्भरता', 'काव्य भाव' ]],
      ['मेरो देशको शिक्षा','निबन्ध',[ 'शिक्षाको उद्देश्य', 'शिक्षा प्रणाली', 'शिक्षा सुधार' ]],
      ['व्यावसायिक चिठी','चिठी',[ 'चिठीको ढाँचा', 'औपचारिक भाषा', 'व्यावसायिक पत्र लेखन' ]],
      ['कर्तव्य','कथा',[ 'कथावस्तु', 'नैतिक मूल्य', 'चरित्र र परिवेश' ]],
      ['पाब्लो पिकासो','जीवनी',[ 'जीवन परिचय', 'कलात्मक योगदान', 'जीवनबाट सिकाइ' ]],
      ['पल्नोस्','निबन्ध',[ 'विचार विश्लेषण', 'निबन्धको संरचना', 'भाषिक अभिव्यक्ति' ]],
      ['घरको माया','एकाङ्की',[ 'नाटकीय संरचना', 'संवाद र पात्र', 'पारिवारिक सम्बन्ध' ]],
      ['गाउँमाथि एउटा कविता','कविता',[ 'ग्रामीण जीवन', 'कविताको भाव', 'काव्य शिल्प' ]],
      ['आयाम','कथा',[ 'कथावस्तु', 'दृष्टिकोण', 'सन्देश र शैली' ]],
      ['सन्दुक रुइत','जीवनी',[ 'जीवन परिचय', 'चिकित्सकीय योगदान', 'सामाजिक सेवा' ]],
    ].map(([title, genre, topics]) => ({ title: String(title), titleNe: String(title), lessons: [{ title: String(title), titleNe: String(title), topics: [String(genre), ...(topics as string[])], topicsNe: [String(genre), ...(topics as string[])] }] })),
  },
  {
    code: 'ENG', schoolSubjectCode: 'C10-ENG', name: 'English', nameNe: 'अङ्ग्रेजी',
    units: [
      ['Current Affairs and Issues','समसामयिक विषय र मुद्दाहरू',['Reading comprehension','Vocabulary in context','Reported speech and communication']],
      ['Festivals and Celebrations','चाडपर्व र उत्सवहरू',['Cultural traditions','Reading for details','Reported questions']],
      ['Health and Wellness','स्वास्थ्य र आरोग्य',['Healthy lifestyle','Advice and suggestions','Reported commands']],
      ['Work and Leisure','काम र फुर्सद',['Work-life balance','Poetry and literary response','Modals and imperatives']],
      ['Science and Experiment','विज्ञान र प्रयोग',['Scientific explanation','Experiment and observation','Conditional sentences']],
      ['Food and Cuisine','खाना र पाककला',['Food cultures','Instructions and descriptions','Connectives of reason and result']],
      ['Cyber Security','साइबर सुरक्षा',['Internet safety','Digital citizenship','Modals and articles']],
      ['Hobbies and Interests','रुचि र अभिरुचि',['Hobbies and personal interests','Descriptive language','Passive voice']],
      ['History and Culture','इतिहास र संस्कृति',['Historical accounts','Cultural comparison','Past tenses']],
      ['Games and Sports','खेलकुद',['Sports and Olympic values','Data and comparison','Perfect tenses and passive voice']],
      ['Ethics and Morality','नैतिकता र सदाचार',['Moral choices','Narrative interpretation','Subject-verb agreement']],
      ['Nature and Development','प्रकृति र विकास',['Environment and infrastructure','Poetry appreciation','Future forms']],
      ['Population and Migration','जनसङ्ख्या र बसाइँसराइ',['Population trends','Migration and nature','Contrast connectors']],
      ['Travel and Adventure','यात्रा र साहसिकता',['Travel narratives','Weather and adventure','Question tags']],
      ['People and Places','व्यक्ति र स्थानहरू',['Biography and description','Places and landmarks','Relative clauses and prepositions']],
      ['Success and Celebration','सफलता र उत्सव',['Achievement and perseverance','Poetry and values','Prepositions and phrases']],
      ['Countries and Towns','देश र सहरहरू',['Comparing places','Narrative texts','Adjectives and adverbs']],
      ['Media and Entertainment','सञ्चारमाध्यम र मनोरञ्जन',['Media literacy','Stories and entertainment','Causative verbs and question word order']],
    ].map(([title, titleNe, topics]) => ({ title: String(title), titleNe: String(titleNe), lessons: [{ title: String(title), titleNe: String(titleNe), topics: topics as string[], topicsNe: topics as string[] }] })),
  },
  {
    code: 'MATH', schoolSubjectCode: 'C10-MATH', name: 'Mathematics', nameNe: 'गणित',
    units: [
      ['Sets','समूह',['Representation of sets','Types of sets','Set operations','Venn diagrams and applications']],
      ['Compound Interest','चक्रवृद्धि ब्याज',['Compound amount','Compound interest','Half-yearly and quarterly compounding']],
      ['Growth and Depreciation','वृद्धि र ह्रास',['Population growth','Compound growth','Depreciation and value reduction']],
      ['Currency and Exchange Rate','मुद्रा र विनिमय दर',['Foreign currency','Buying and selling rates','Currency conversion']],
      ['Area and Volume','क्षेत्रफल र आयतन',['Prism and cylinder','Pyramid and cone','Sphere and hemisphere','Combined solids']],
      ['Sequence and Series','अनुक्रम र श्रेणी',['Arithmetic sequence','Common difference','Arithmetic series','Sum of terms']],
      ['Quadratic Equation','वर्ग समीकरण',['Quadratic equations','Factorisation method','Completing the square','Quadratic formula']],
      ['Algebraic Fraction','बीजीय भिन्न',['Simplification','Multiplication and division','Addition and subtraction']],
      ['Indices','घाताङ्क',['Laws of indices','Zero and negative indices','Fractional indices']],
      ['Triangles and Quadrilaterals','त्रिभुज र चतुर्भुजहरू',['Similar triangles','Theorems of triangles','Properties of quadrilaterals']],
      ['Construction','रचना',['Geometrical construction','Construction of triangles','Practical construction problems']],
      ['Circle','वृत्त',['Angles in a circle','Cyclic quadrilaterals','Tangent properties']],
      ['Statistics','तथ्याङ्कशास्त्र',['Measures of central tendency','Quartiles and dispersion','Grouped data and interpretation']],
      ['Probability','सम्भाव्यता',['Random experiments','Events and sample space','Probability calculations']],
      ['Trigonometry','त्रिकोणमिति',['Trigonometric ratios','Angles of elevation and depression','Applications of trigonometry']],
    ].map(([title, titleNe, topics], i) => ({ title: String(title), titleNe: String(titleNe), lessons: [{ title: String(title), titleNe: String(titleNe), topics: topics as string[], topicsNe: topics as string[] }] })),
  },
  {
    code: 'SCI', schoolSubjectCode: 'C10-SCI', name: 'Science and Technology', nameNe: 'विज्ञान तथा प्रविधि',
    units: [
      ['Scientific Learning','वैज्ञानिक सिकाइ',['Scientific method','Observation and experimentation','Scientific communication']],
      ['Classification of Living Beings','जीवहरूको वर्गीकरण',['Basis of classification','Kingdom classification','Plant and animal groups']],
      ['Honey Bee','महुरी',['Social organisation','Life cycle','Economic and ecological importance']],
      ['Heredity','वंशाणुक्रम',['Heredity and variation','Genes and chromosomes','Mendelian concepts']],
      ['Physiological Structure and Life Process','शारीरिक संरचना तथा जीवन प्रक्रिया',['Human body systems','Life processes','Coordination and regulation']],
      ['Nature and Environment','प्रकृति तथा वातावरण',['Ecosystems','Environmental balance','Conservation and sustainability']],
      ['Motion and Force','बल तथा गति',['Motion','Newton laws','Work energy and power']],
      ['Pressure','चाप',['Pressure in solids and fluids','Atmospheric pressure','Applications of pressure']],
      ['Heat','ताप',['Temperature and heat','Expansion','Heat transfer']],
      ['Wave','तरङ्ग',['Wave properties','Sound waves','Wave applications']],
      ['Electricity and Magnetism','विद्युत् तथा चुम्बकत्व',['Electric circuits','Current voltage and resistance','Magnetism and electromagnetism']],
      ['Universe','ब्रह्माण्ड',['Solar system','Stars and galaxies','Earth and space exploration']],
      ['Information and Communication Technology','सूचना तथा सञ्चार प्रविधि',['Digital communication','Computer networks','ICT applications and safety']],
      ['Classification of Elements','तत्त्वहरूको वर्गीकरण',['Periodic table','Groups and periods','Properties of elements']],
      ['Chemical Reaction','रासायनिक प्रतिक्रिया',['Types of reactions','Balancing equations','Factors affecting reactions']],
      ['Gases','ग्यास',['Properties of gases','Gas laws','Applications of gases']],
      ['Metals and Non-metals','धातु तथा अधातु',['Physical properties','Chemical properties','Uses and extraction']],
      ['Hydrocarbon and its Compounds','हाइड्रोकार्बन तथा तिनका यौगिक',['Hydrocarbon classification','Saturated and unsaturated compounds','Uses and environmental effects']],
      ['Chemicals Used in Daily Life','दैनिक जीवनमा प्रयोग हुने रसायनहरू',['Household chemicals','Medicines and agrochemicals','Safe handling and environmental impact']],
    ].map(([title, titleNe, topics]) => ({ title: String(title), titleNe: String(titleNe), lessons: [{ title: String(title), titleNe: String(titleNe), topics: topics as string[], topicsNe: topics as string[] }] })),
  },
  {
    code: 'SOC', schoolSubjectCode: 'C10-SOC', name: 'Social Studies and Human Value Education', nameNe: 'सामाजिक अध्ययन तथा मानव मूल्य शिक्षा',
    units: [
      ['हामी र हाम्रो समाज','We and Our Society',['सामाजिकीकरण','हाम्रा पहिचान','विविधतामा एकता','हाम्रा राष्ट्रिय गौरव']],
      ['विकास र विकासका पूर्वाधार','Development and Its Infrastructures',['मानव विकास सूचकाङ्क','दिगो विकास','नेपालमा सङ्घीयता','राष्ट्रिय गौरवका आयोजनाहरू']],
      ['हाम्रा सामाजिक मूल्य र मान्यता','Our Social Values and Norms',['हाम्रा राष्ट्रिय सम्पदा','हाम्रा लोकगीत','नेपाली लोकबाजा','हाम्रा लोक तथा शास्त्रीय नृत्य','हाम्रा राष्ट्रिय दिवसहरू','अन्तर्राष्ट्रिय व्यक्तित्वहरू','विश्वबन्धुत्व र मानवता','हाम्रो सामाजिक दायित्व']],
      ['सामाजिक समस्या र समाधान','Social Problems and Solutions',['मानव बेचविखन : एक गम्भीर सामाजिक समस्या','यौन विकृति र विसङ्गति','घरेलु हिंसा','सामाजिक विकृतिका रूपमा भ्रष्टाचार','अन्धविश्वास हटाऔँ','सामाजिक समस्याको पहिचान र समस्या समाधान सिप','सामाजिक समस्या समाधानमा अन्तर्राष्ट्रिय सङ्घसंस्थाको भूमिका']],
      ['नागरिक चेतना','Civic Awareness',['व्यवस्थापिका','सङ्घीय कार्यपालिका','न्यायपालिका','राजनीतिक दल','निर्वाचन प्रक्रिया र नागरिकको भूमिका','मानव अधिकार','मानव अधिकार संरक्षणमा सङ्घसंस्थाको भूमिका','उपभोक्ता अधिकार']],
      ['हाम्रो पृथ्वी','Our Earth',['हावापानीमा प्रभाव पार्ने तत्त्वहरू','विश्वका हावापानीका प्रकारहरू','उष्ण मण्डल','समशीतोष्ण मण्डल','शीत प्रदेश','विश्वको हावापानी : धरातलीय विविधता र प्रभाव','उत्तर अमेरिका महादेश','दक्षिण अमेरिका महादेश','अफ्रिका महादेश','प्राकृतिक प्रकोप : भूकम्प','नक्सा कार्य','नक्सासम्बन्धी आधुनिक प्रविधि']],
      ['हाम्रो विगत','Our Past',['वि.सं. २००७ सालको क्रान्ति र दिल्ली सम्झौता','प्रजातान्त्रिक व्यवस्थाको एक दशक (वि.सं. २००७ देखि २०१७)','वि.सं. २०१७ देखि २०४६ सम्मका राजनीतिक घटनाहरू','वि.सं. २०४६ देखि वि.सं. २०६३ सम्मका प्रमुख राजनीतिक घटनाहरू','वि.सं. २०६३ देखि २०७९ सम्मका राजनीतिक घटनाक्रम','प्रथम विश्वयुद्ध : कारण र घटनाक्रम','प्रथम विश्वयुद्धका परिणाम','दोस्रो विश्वयुद्ध र यसका कारण','दोस्रो विश्वयुद्धका परिणाम र नेपालको भूमिका','स्थानीय क्षेत्रका ऐतिहासिक स्थलको पहिचान र संरक्षण']],
      ['आर्थिक क्रियाकलाप','Economic Activities',['ऊर्जा र विकास','पर्यटन प्रवर्धन','रोजगारी','वित्तीय शिक्षा','वित्तीय उपकरण','सहकारी','बचत र बिमा','राजस्व','आवधिक योजना']],
      ['हाम्रो अन्तर्राष्ट्रिय सम्बन्ध र सहयोग','Our International Relations and Cooperation',['नेपालको परराष्ट्र नीति','संयुक्त राष्ट्रसङ्घ','संयुक्त राष्ट्रसङ्घका विशिष्टीकृत संस्थाहरू','विश्वव्यापीकरण र स्थानीयकरण','सूचना तथा सञ्चार प्रविधि','समसामयिक घटना']],
      ['जनसङ्ख्या र यसको व्यवस्थापन','Population and Its Management',['नेपालको जनसङ्ख्याको आकार र वृद्धिदर','नेपालको जनसङ्ख्याको बनोट','जनसङ्ख्याको वितरण','पारिवारिक योजना र गुणस्तरीय जीवन','जनसङ्ख्या र वातावरणबिचको अन्तरसम्बन्ध','सामुदायिक स्वास्थ्य']],
    ].map(([titleNe, title, lessonNames]) => ({
      title: String(title), titleNe: String(titleNe),
      lessons: (lessonNames as string[]).map((lesson) => ({
        title: lesson, titleNe: lesson,
        topics: ['मुख्य अवधारणा', 'कारण तथा प्रभाव', 'उदाहरण र प्रयोग'],
        topicsNe: ['मुख्य अवधारणा', 'कारण तथा प्रभाव', 'उदाहरण र प्रयोग'],
      })),
    })),
  },

  {
    code: 'COMP', schoolSubjectCode: 'C10-COMP', name: 'Computer Science', nameNe: 'कम्प्युटर विज्ञान',
    units: [
      ['Computer Network and Communication','कम्प्युटर सञ्जाल तथा सञ्चार',['Telecommunication and terminology','Wired and wireless media','Networking devices and connectors','Network types and topologies','IP addressing and network architecture','Internet, intranet and extranet']],
      ['Database Management System','डाटाबेस व्यवस्थापन प्रणाली',['Database concepts and applications','Data types, tables, rows and columns','Primary and foreign keys','MySQL and database operations','DDL statements: CREATE, ALTER and DROP','DML statements: SELECT, INSERT, UPDATE and DELETE']],
      ['Multimedia','मल्टिमिडिया',['Concept and components of multimedia','Text and graphics','Image file formats and editing','Audio file formats and editing','Video file formats and editing','Animation and multimedia applications']],
      ['Programming in Python','पाइथनमा प्रोग्रामिङ',['Python environment and revision','User-defined functions','Turtle graphics','File handling','CSV files and Pandas','Data visualisation with Matplotlib']],
      ['AI and Contemporary Technologies','कृत्रिम बुद्धिमत्ता तथा समसामयिक प्रविधि',['Artificial intelligence and machine learning','AI applications and robotics','Generative AI tools','Ethics, bias, privacy and security in AI','Internet of Things and applications','Virtual and extended reality','Cloud computing','E-commerce, e-governance and e-education']],
    ].map(([title, titleNe, topics]) => ({ title: String(title), titleNe: String(titleNe), lessons: [{ title: String(title), titleNe: String(titleNe), topics: topics as string[], topicsNe: topics as string[] }] })),
  },
  {
    code: 'OMATH', schoolSubjectCode: 'C10-OMATH', name: 'Optional Mathematics', nameNe: 'ऐच्छिक गणित',
    units: [
      ['Algebra','बीजगणित',['Functions','Polynomials','Sequence and series','Linear programming','Quadratic equations and graphs']],
      ['Continuity','सातत्य',['Concept of continuity','Continuity of functions','Properties and applications']],
      ['Matrix','म्याट्रिक्स',['Types and order of matrices','Matrix operations','Determinants and applications']],
      ['Coordinate Geometry','निर्देशाङ्क ज्यामिति',['Coordinates and distance','Straight lines','Conic sections and applications']],
      ['Trigonometry','त्रिकोणमिति',['Trigonometric ratios and identities','Trigonometric equations','Applications of trigonometry']],
      ['Vector','सदिश',['Vectors and representation','Vector operations','Applications of vectors']],
      ['Transformation','रूपान्तरण',['Translation','Reflection','Rotation','Enlargement and combined transformations']],
      ['Statistics','तथ्याङ्कशास्त्र',['Statistical data and representation','Measures of central tendency','Measures of dispersion','Statistical interpretation']],
    ].map(([title, titleNe, topics]) => ({ title: String(title), titleNe: String(titleNe), lessons: [{ title: String(title), titleNe: String(titleNe), topics: topics as string[], topicsNe: topics as string[] }] })),
  },
  {
    code: 'HPE', schoolSubjectCode: 'C10-HPE', name: 'Health and Physical Education', nameNe: 'स्वास्थ्य तथा शारीरिक शिक्षा',
    units: [
      ['Human Body and Health','मानव शरीर तथा स्वास्थ्य',['Structure and functions of body systems','Personal health and hygiene','Health behaviour and life skills']],
      ['Community and Mental Health','समुदाय तथा मानसिक स्वास्थ्य',['Community health concepts','Mental and emotional health','Health services and community participation']],
      ['Nutrition and Food Security','पोषण तथा खाद्य सुरक्षा',['Balanced diet and nutrients','Nutrition across the life cycle','Food safety and food security']],
      ['Disease Prevention, Safety and First Aid','रोग रोकथाम, सुरक्षा तथा प्राथमिक उपचार',['Communicable and non-communicable diseases','Disease prevention and control','Accidents, safety and first aid']],
      ['Sexual and Reproductive Health','यौन तथा प्रजनन स्वास्थ्य',['Adolescent health','Reproductive system and health','Responsible relationships and safety']],
      ['Physical Fitness and Exercise','शारीरिक तन्दुरुस्ती तथा व्यायाम',['Components of physical fitness','Exercise principles and practice','Warm-up and cool-down']],
      ['Athletics and Adventure Activities','एथलेटिक्स तथा साहसिक क्रियाकलाप',['Track and field skills','Outdoor and adventure activities','Safety and teamwork']],
      ['Games and Sports','खेलकुद',['Fundamental skills and techniques','Rules and officiating','Teamwork, fair play and sportsmanship']],
      ['Yoga and Wellbeing','योग तथा समग्र स्वास्थ्य',['Yoga postures','Breathing and relaxation','Meditation and stress management']],
    ].map(([title, titleNe, topics]) => ({ title: String(title), titleNe: String(titleNe), lessons: [{ title: String(title), titleNe: String(titleNe), topics: topics as string[], topicsNe: topics as string[] }] })),
  },
];

function args() {
  const mode = process.argv[2];
  if (!['--validate-only', '--dry-run', '--apply'].includes(mode) || process.argv.length !== 3) {
    throw new Error('Usage: npm run seed:grade10-curriculum -- --validate-only | --dry-run | --apply');
  }
  return mode;
}

async function main() {
  const mode = args();
  const version = 'CDC-GRADE-10-REFERENCE-2082';
  const source = 'Curriculum Development Centre (CDC), Nepal';
  const sourceMetadata: Record<string, {
    sourceCode: string; sourceTitle: string; sourceTitleNe: string;
    sourceEdition: string; sourceType: string; sourceUrl: string; verificationStatus: string;
  }> = {
    NEP: { sourceCode: 'CDC-GRADE-10-NEP-2082', sourceTitle: 'Nepali Textbook, Grade 10', sourceTitleNe: 'नेपाली पाठ्यपुस्तक, कक्षा १०', sourceEdition: '2082 textbook listing', sourceType: 'textbook_reference', sourceUrl: 'https://moecdc.gov.np/content/596/nepali-class---10/', verificationStatus: 'unit_headings_reference_topics_curated' },
    ENG: { sourceCode: 'CDC-GRADE-10-ENG-2082', sourceTitle: 'English Textbook, Grade 10', sourceTitleNe: 'अङ्ग्रेजी पाठ्यपुस्तक, कक्षा १०', sourceEdition: '2082 textbook listing', sourceType: 'textbook_reference', sourceUrl: 'https://moecdc.gov.np/content/590/english-class---10/', verificationStatus: 'unit_headings_reference_topics_curated' },
    MATH: { sourceCode: 'CDC-GRADE-10-MATH-2082', sourceTitle: 'Mathematics Textbook, Grade 10', sourceTitleNe: 'गणित पाठ्यपुस्तक, कक्षा १०', sourceEdition: '2023 translated textbook; CDC listing', sourceType: 'textbook_reference', sourceUrl: 'https://moecdc.gov.np/content/44/', verificationStatus: 'unit_headings_reference_topics_curated' },
    SCI: { sourceCode: 'CDC-GRADE-10-SCI-2082', sourceTitle: 'Science and Technology Textbook, Grade 10', sourceTitleNe: 'विज्ञान तथा प्रविधि पाठ्यपुस्तक, कक्षा १०', sourceEdition: '2023 textbook; CDC 2082 listing', sourceType: 'textbook_reference', sourceUrl: 'https://moecdc.gov.np/content/592/science-and-technology-class---x/', verificationStatus: 'unit_headings_reference_topics_curated' },
    SOC: { sourceCode: 'CDC-GRADE-10-SOC-2082', sourceTitle: 'Social Studies Textbook, Grade 10', sourceTitleNe: 'सामाजिक अध्ययन पाठ्यपुस्तक, कक्षा १०', sourceEdition: '2082 textbook listing', sourceType: 'textbook_reference', sourceUrl: 'https://moecdc.gov.np/content/591/social-studies-class---10/', verificationStatus: 'chapter_headings_reference_topics_curated' },
    COMP: { sourceCode: 'CDC-GRADE-10-COMP-2082', sourceTitle: 'Computer Science Curriculum, Grades 9-10', sourceTitleNe: 'कम्प्युटर विज्ञान पाठ्यक्रम, कक्षा ९-१०', sourceEdition: 'CDC Computer Science Grade 9-10 curriculum; 2082 textbook listing', sourceType: 'curriculum_reference', sourceUrl: 'https://moecdc.gov.np/storage/gallery/1726386456.pdf', verificationStatus: 'grade_10_learning_areas_transcribed_topics_curated' },
    OMATH: { sourceCode: 'CDC-GRADE-10-OMATH-2082', sourceTitle: 'Optional Mathematics Textbook, Grade 10', sourceTitleNe: 'ऐच्छिक गणित पाठ्यपुस्तक, कक्षा १०', sourceEdition: '2076 textbook; CDC 2082 translated edition listing', sourceType: 'textbook_reference', sourceUrl: 'https://moecdc.gov.np/storage/gallery/1751018986.pdf', verificationStatus: 'unit_headings_transcribed_topics_curated' },
    HPE: { sourceCode: 'CDC-GRADE-10-HPE-2082', sourceTitle: 'Health and Physical Education Curriculum, Grades 9-10', sourceTitleNe: 'स्वास्थ्य तथा शारीरिक शिक्षा पाठ्यक्रम, कक्षा ९-१०', sourceEdition: '2082 secondary level curriculum (Grades 9-10)', sourceType: 'curriculum_reference', sourceUrl: 'https://www.moecdc.gov.np/content/488/health-and-physical-education-syllabus--2082-secondary/', verificationStatus: 'curriculum_aligned_outline_requires_syllabus_crosscheck' },
  };

  const sourceDocs = subjects.map((subject) => {
    const meta = sourceMetadata[subject.code];
    if (!meta) throw new Error('Missing source metadata for Grade 10 subject: ' + subject.code);
    return {
      sourceCode: meta.sourceCode,
      title: meta.sourceTitle,
      titleNe: meta.sourceTitleNe,
      issuingAuthority: 'Curriculum Development Centre, Government of Nepal',
      documentType: meta.sourceType,
      curriculumVersion: version,
      officialUrl: meta.sourceUrl,
      verificationStatus: 'official_listing_only',
      verificationNote: 'Official source/listing is registered. The seeded unit, lesson and topic labels are curated curriculum mappings and have not been certified as a complete or verbatim transcription of the source.',
      sourceDocumentReference: meta.sourceEdition,
      isActive: true,
    };
  });

  const now = new Date();
  const unitRows: Record<string, any>[] = [];
  const lessonRows: Record<string, any>[] = [];
  const topicRows: Record<string, any>[] = [];
  const subjectRows: Record<string, any>[] = [];

  for (const subject of subjects) {
    const meta = sourceMetadata[subject.code];
    subjectRows.push({
      educationLevel: 'SECONDARY',
      grade: 10,
      subjectCode: subject.code,
      subjectName: subject.name,
      subjectNameNe: subject.nameNe,
      subjectType: ['COMP', 'OMATH'].includes(subject.code) ? 'optional' : 'compulsory',
      curriculumLevel: 'Secondary Education',
      notes: 'School mapping code: ' + subject.schoolSubjectCode + '. Source headings and topic mappings retain the verification status shown on this record.',
      sourceCode: meta.sourceCode,
      sourceVersion: version,
      verificationStatus: meta.verificationStatus,
      sourceLocation: { section: 'Grade 10 subject identity', note: meta.sourceEdition },
      isActive: true,
    });

    subject.units.forEach((unit, unitIndex) => {
      const unitCode = 'G10-' + subject.code + '-U' + String(unitIndex + 1).padStart(2, '0');
      const unitSourceLocation = {
        section: 'Unit ' + String(unitIndex + 1) + ': ' + unit.title,
        note: 'Unit title follows the registered CDC reference; topic labels are curated mappings pending page-by-page source verification.',
      };
      unitRows.push({
        unitCode,
        subjectCode: subject.code,
        unitNumber: unitIndex + 1,
        title: unit.title,
        titleNe: unit.titleNe,
        sourceCode: meta.sourceCode,
        sourceVersion: version,
        educationLevel: 'SECONDARY',
        grade: 10,
        verificationStatus: meta.verificationStatus,
        sourceLocation: unitSourceLocation,
        competencyCodes: [],
        isActive: true,
      });

      unit.lessons.forEach((lesson, lessonIndex) => {
        const lessonCode = unitCode + '-L' + String(lessonIndex + 1).padStart(2, '0');
        lessonRows.push({
          lessonCode,
          unitCode,
          subjectCode: subject.code,
          lessonNumber: lessonIndex + 1,
          title: lesson.title,
          titleNe: lesson.titleNe,
          sourceCode: meta.sourceCode,
          sourceVersion: version,
          educationLevel: 'SECONDARY',
          grade: 10,
          verificationStatus: meta.verificationStatus,
          sourceLocation: {
            section: 'Unit ' + String(unitIndex + 1) + ' / Lesson ' + String(lessonIndex + 1) + ': ' + lesson.title,
            note: 'The current reference outline models one lesson grouping per unit; confirm the detailed lesson breakdown against the current textbook edition.',
          },
          isActive: true,
        });

        lesson.topics.forEach((topic, topicIndex) => {
          const topicCode = lessonCode + '-T' + String(topicIndex + 1).padStart(2, '0');
          topicRows.push({
            topicCode,
            unitCode,
            lessonCode,
            subjectCode: subject.code,
            topicNumber: topicIndex + 1,
            title: topic,
            titleNe: lesson.topicsNe[topicIndex] ?? topic,
            contentDescription: 'Curated learning and question-bank mapping label; not a certified verbatim textbook excerpt.',
            keywords: [topic],
            sourceCode: meta.sourceCode,
            sourceVersion: version,
            educationLevel: 'SECONDARY',
            grade: 10,
            verificationStatus: meta.verificationStatus,
            sourceLocation: {
              section: 'Unit ' + String(unitIndex + 1) + ' / Lesson ' + String(lessonIndex + 1) + ' / Topic ' + String(topicIndex + 1),
              note: meta.sourceEdition,
            },
            isActive: true,
          });
        });
      });
    });
  }

  const legacyCollections: { name: string; key: string; rows: Record<string, any>[] }[] = [
    { name: 'curriculum_units', key: 'code', rows: unitRows.map((row) => ({
      code: row.unitCode, curriculumVersion: version, classLevel: '10', subjectCode: row.subjectCode,
      subjectName: subjects.find((s) => s.code === row.subjectCode)?.name,
      subjectNameNe: subjects.find((s) => s.code === row.subjectCode)?.nameNe,
      schoolSubjectCode: subjects.find((s) => s.code === row.subjectCode)?.schoolSubjectCode,
      ...sourceMetadata[subjects.find((s) => s.code === row.subjectCode)!.code],
      title: row.title, titleNe: row.titleNe, order: row.unitNumber, source, scope: 'national', isActive: true,
    })) },
    { name: 'curriculum_lessons', key: 'code', rows: lessonRows.map((row) => ({
      code: row.lessonCode, unitCode: row.unitCode, curriculumVersion: version, classLevel: '10',
      subjectCode: row.subjectCode, schoolSubjectCode: subjects.find((s) => s.code === row.subjectCode)?.schoolSubjectCode,
      ...sourceMetadata[row.subjectCode], title: row.title, titleNe: row.titleNe,
      order: row.lessonNumber, source, scope: 'national', isActive: true,
    })) },
    { name: 'curriculum_topics', key: 'code', rows: topicRows.map((row) => ({
      code: row.topicCode, lessonCode: row.lessonCode, unitCode: row.unitCode, curriculumVersion: version,
      classLevel: '10', subjectCode: row.subjectCode, schoolSubjectCode: subjects.find((s) => s.code === row.subjectCode)?.schoolSubjectCode,
      ...sourceMetadata[row.subjectCode], title: row.title, titleNe: row.titleNe,
      order: row.topicNumber, source, scope: 'national', isActive: true,
    })) },
  ];

  const normalizedCollections = [
    { name: 'cdc_curriculum_subject_hierarchy', key: 'subjectCode', rows: subjectRows },
    { name: 'cdc_curriculum_units', key: 'unitCode', rows: unitRows },
    { name: 'cdc_curriculum_lessons', key: 'lessonCode', rows: lessonRows },
    { name: 'cdc_curriculum_topics', key: 'topicCode', rows: topicRows },
  ];

  const assertUnique = (name: string, values: string[]) => {
    if (values.some((value) => !value) || new Set(values).size !== values.length) {
      throw new Error('Duplicate or missing ' + name + ' detected in Grade 10 seed.');
    }
  };
  assertUnique('sourceCode', sourceDocs.map((row) => row.sourceCode));
  assertUnique('subjectCode', subjectRows.map((row) => row.subjectCode));
  assertUnique('unitCode', unitRows.map((row) => row.unitCode));
  assertUnique('lessonCode', lessonRows.map((row) => row.lessonCode));
  assertUnique('topicCode', topicRows.map((row) => row.topicCode));

  const unitCodes = new Set(unitRows.map((row) => row.unitCode));
  const lessonCodes = new Set(lessonRows.map((row) => row.lessonCode));
  if (lessonRows.some((row) => !unitCodes.has(row.unitCode))) {
    throw new Error('Grade 10 lesson references an unknown unitCode.');
  }
  if (topicRows.some((row) => !unitCodes.has(row.unitCode) || !lessonCodes.has(row.lessonCode))) {
    throw new Error('Grade 10 topic references an unknown unitCode or lessonCode.');
  }
  if (subjects.length !== 8 || unitRows.length !== 101 || lessonRows.length !== 165 || topicRows.length !== 537) {
    throw new Error('Grade 10 seed inventory changed: expected 8 subjects, 101 units, 165 lessons and 537 topics.');
  }
  if (subjects.some((subject) => subject.units.length === 0 || subject.units.some((unit) => unit.lessons.length === 0 || unit.lessons.some((lesson) => lesson.topics.length === 0)))) {
    throw new Error('Grade 10 seed contains a subject, unit or lesson without child curriculum rows.');
  }

  const inventory = {
    subjects: subjects.map((subject) => ({
      subjectCode: subject.code, schoolSubjectCode: subject.schoolSubjectCode, subjectName: subject.name,
      units: subject.units.length, lessons: subject.units.reduce((sum, unit) => sum + unit.lessons.length, 0),
      topics: subject.units.reduce((sum, unit) => sum + unit.lessons.reduce((lessonSum, lesson) => lessonSum + lesson.topics.length, 0), 0),
      verificationStatus: sourceMetadata[subject.code].verificationStatus,
    })),
    totals: { subjects: subjectRows.length, units: unitRows.length, lessons: lessonRows.length, topics: topicRows.length },
  };

  const expectedBySubject: Record<string, { units: number; lessons: number; topics: number }> = {
    NEP: { units: 17, lessons: 17, topics: 68 },
    ENG: { units: 18, lessons: 18, topics: 54 },
    MATH: { units: 15, lessons: 15, topics: 49 },
    SCI: { units: 19, lessons: 19, topics: 57 },
    SOC: { units: 10, lessons: 74, topics: 222 },
    COMP: { units: 5, lessons: 5, topics: 32 },
    OMATH: { units: 8, lessons: 8, topics: 28 },
    HPE: { units: 9, lessons: 9, topics: 27 },
  };
  for (const expected of Object.entries(expectedBySubject)) {
    const actual = inventory.subjects.find((subject) => subject.subjectCode === expected[0]);
    if (!actual || actual.units !== expected[1].units || actual.lessons !== expected[1].lessons || actual.topics !== expected[1].topics) {
      throw new Error('Grade 10 subject inventory mismatch for ' + expected[0] + '.');
    }
  }
  if (inventory.subjects.length !== Object.keys(expectedBySubject).length) {
    throw new Error('Grade 10 subject code set does not match the expected CDC reference inventory.');
  }

  if (mode === '--validate-only') {
    console.log(JSON.stringify({
      mode: 'validate-only',
      sourceRecords: sourceDocs.length,
      inventory,
      hierarchyIntegrity: 'PASS',
      databaseConnection: 'not opened',
    }, null, 2));
    return;
  }

  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is not configured.');
  await mongoose.connect(process.env.MONGODB_URI);
  const db = mongoose.connection.db;
  if (!db) throw new Error('Database connection was not established.');

  const sourceCol = db.collection('cdc_curriculum_sources');
  const subjectCol = db.collection('cdc_curriculum_subject_hierarchy');
  const cdcUnitsCol = db.collection('cdc_curriculum_units');
  const cdcLessonsCol = db.collection('cdc_curriculum_lessons');
  const cdcTopicsCol = db.collection('cdc_curriculum_topics');
  const unitsCol = db.collection('curriculum_units');
  const lessonsCol = db.collection('curriculum_lessons');
  const topicsCol = db.collection('curriculum_topics');

  const sourceIds = new Map<string, mongoose.Types.ObjectId>();
  for (const sourceDoc of sourceDocs) {
    const existing = await sourceCol.findOne({ sourceCode: sourceDoc.sourceCode }, { projection: { _id: 1 } });
    sourceIds.set(sourceDoc.sourceCode, existing?._id ?? new mongoose.Types.ObjectId());
  }

  const attachSourceIds = (rows: Record<string, any>[]): Record<string, any>[] => rows.map((row): Record<string, any> => {
    const sourceId = sourceIds.get(row.sourceCode);
    if (!sourceId) throw new Error('Missing sourceId for Grade 10 source: ' + row.sourceCode);
    return { ...row, sourceId };
  });
  const normalizedSubjectDocs = attachSourceIds(subjectRows);
  const normalizedUnitDocs = attachSourceIds(unitRows);
  const normalizedLessonDocs = attachSourceIds(lessonRows);
  const normalizedTopicDocs = attachSourceIds(topicRows);

  const existingCounts = await Promise.all([
    ...legacyCollections.map(async ({ name, key, rows, }) => ({
      collection: name, planned: rows.length,
      existing: await db.collection(name).countDocuments({ [key]: { $in: rows.map((row) => row[key]) } }),
    })),
    ...[
      { name: 'cdc_curriculum_subject_hierarchy', key: 'subjectCode', rows: normalizedSubjectDocs },
      { name: 'cdc_curriculum_units', key: 'unitCode', rows: normalizedUnitDocs },
      { name: 'cdc_curriculum_lessons', key: 'lessonCode', rows: normalizedLessonDocs },
      { name: 'cdc_curriculum_topics', key: 'topicCode', rows: normalizedTopicDocs },
    ].map(async ({ name, key, rows }) => ({
      collection: name, planned: rows.length,
      existing: await db.collection(name).countDocuments({ [key]: { $in: rows.map((row) => row[key]) } }),
    })),
  ]);

  console.log(JSON.stringify({
    mode: mode.slice(2),
    curriculumVersion: version,
    sourceRecords: {
      planned: sourceDocs.length,
      existing: await sourceCol.countDocuments({ sourceCode: { $in: sourceDocs.map((row) => row.sourceCode) } }),
    },
    inventory,
    collections: existingCounts,
    note: 'The normalized CDC hierarchy is seeded alongside the legacy browser collections for compatibility. Existing unrelated records are preserved; source verification remains explicitly conservative.',
  }, null, 2));

  if (mode === '--apply') {
    for (const sourceDoc of sourceDocs) {
      await sourceCol.updateOne(
        { sourceCode: sourceDoc.sourceCode },
        { $setOnInsert: { ...sourceDoc, _id: sourceIds.get(sourceDoc.sourceCode), createdAt: now, updatedAt: now } },
        { upsert: true },
      );
    }

    for (const row of normalizedSubjectDocs) {
      await subjectCol.updateOne(
        { educationLevel: row.educationLevel, grade: row.grade, subjectCode: row.subjectCode, sourceVersion: row.sourceVersion },
        { $set: { ...row, updatedAt: now }, $setOnInsert: { createdAt: now } },
        { upsert: true },
      );
    }

    const normalizedWrites = [
      { col: cdcUnitsCol, rows: normalizedUnitDocs, key: 'unitCode' },
      { col: cdcLessonsCol, rows: normalizedLessonDocs, key: 'lessonCode' },
      { col: cdcTopicsCol, rows: normalizedTopicDocs, key: 'topicCode' },
    ];
    for (const { col, rows, key } of normalizedWrites) {
      if (rows.length) await col.bulkWrite(rows.map((row) => ({
        updateOne: {
          filter: { [key]: row[key] },
          update: { $set: { ...row, updatedAt: now }, $setOnInsert: { createdAt: now } },
          upsert: true,
        },
      })), { ordered: false });
    }

    for (const { name, key, rows } of legacyCollections) {
      const col = db.collection(name);
      if (rows.length) await col.bulkWrite(rows.map((row) => ({
        updateOne: {
          filter: { [key]: row[key] },
          update: { $set: { ...row, updatedAt: now }, $setOnInsert: { createdAt: now } },
          upsert: true,
        },
      })), { ordered: false });
      await col.createIndex({ [key]: 1 }, { unique: true });
      await col.createIndex({ curriculumVersion: 1, classLevel: 1, subjectCode: 1, order: 1 });
    }

    await subjectCol.createIndex({ educationLevel: 1, grade: 1, subjectCode: 1, sourceVersion: 1 }, { unique: true });
    await cdcUnitsCol.createIndex({ unitCode: 1 }, { unique: true });
    await cdcLessonsCol.createIndex({ lessonCode: 1 }, { unique: true });
    await cdcTopicsCol.createIndex({ topicCode: 1 }, { unique: true });
    await cdcUnitsCol.createIndex({ educationLevel: 1, grade: 1, subjectCode: 1, unitNumber: 1 });
    await cdcLessonsCol.createIndex({ educationLevel: 1, grade: 1, subjectCode: 1, unitCode: 1, lessonNumber: 1 });
    await cdcTopicsCol.createIndex({ educationLevel: 1, grade: 1, subjectCode: 1, unitCode: 1, lessonCode: 1, topicNumber: 1 });

    console.log('CDC Grade 10 hierarchy seeded into normalized and legacy collections. No records outside this Grade 10 source mapping were deleted.');
  }
}

main().catch((error: unknown) => {
  console.error('Grade 10 curriculum seed failed:', error instanceof Error ? error.message : error);
  process.exitCode = 1;
}).finally(async () => { await mongoose.disconnect(); });
