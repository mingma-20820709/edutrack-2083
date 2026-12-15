import mongoose, { Types } from 'mongoose';
import { connectSeedDatabase } from './seed-config.js';

type SeedQuestion = {
  text: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
  topic: string;
  difficulty: 'easy' | 'medium' | 'hard';
};

function q(
  text: string,
  options: string[],
  correctIndex: number,
  explanation: string,
  topic: string,
  difficulty: SeedQuestion['difficulty'] = 'easy',
): SeedQuestion {
  if (options.length !== 4 || correctIndex < 0 || correctIndex > 3) {
    throw new Error('Every seeded MCQ must contain four options and a valid answer index.');
  }
  return {
    text,
    options,
    correctAnswer: options[correctIndex],
    explanation,
    topic,
    difficulty,
  };
}

const mathematicsQuestions: SeedQuestion[] = [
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

const nepaliQuestions: SeedQuestion[] = [
  q('Which word is a proper name? / व्यक्तिवाचक नाम कुन हो?', ['Kathmandu / काठमाडौं', 'city / सहर', 'river / नदी', 'mountain / पहाड'], 0, 'Kathmandu is the name of a particular place. / काठमाडौं एउटा निश्चित स्थानको नाम हो।', 'Nouns'),
  q('Which word names an action? / काम जनाउने शब्द कुन हो?', ['beautiful / सुन्दर', 'run / दौडनु', 'blue / नीलो', 'school / विद्यालय'], 1, 'Run expresses an action. / दौडनु काम जनाउने क्रियापद हो।', 'Verbs'),
  q('Which is the opposite of “दिन”? / “दिन” को विपरीतार्थी शब्द कुन हो?', ['बिहान', 'रात', 'दिउँसो', 'साँझ'], 1, 'The opposite of day is night. / दिनको विपरीत रात हो।', 'Opposite words'),
  q('Which word is a synonym of “खुसी”? / “खुसी” को पर्यायवाची कुन हो?', ['दुःखी', 'प्रसन्न', 'रिसाएको', 'थाकेको'], 1, 'प्रसन्न has a similar meaning to खुसी. / प्रसन्न र खुसीको अर्थ मिल्दोजुल्दो हुन्छ।', 'Synonyms'),
  q('Which of these is a vowel (स्वर वर्ण)? / तलका मध्ये स्वर वर्ण कुन हो?', ['क', 'त', 'अ', 'म'], 2, 'अ is a vowel. / अ स्वर वर्ण हो।', 'Nepali alphabet'),
  q('Which punctuation mark ends a question? / प्रश्नको अन्त्यमा कुन चिह्न राखिन्छ?', ['पूर्णविराम (।)', 'प्रश्नवाचक (?)', 'अल्पविराम (,)', 'विस्मयादिबोधक (!)'], 1, 'A question ends with a question mark. / प्रश्नको अन्त्यमा प्रश्नवाचक चिह्न राखिन्छ।', 'Punctuation'),
  q('What is the plural form of “किताब”? / “किताब” को बहुवचन कुन हो?', ['किताबले', 'किताबहरू', 'किताबी', 'किताबको'], 1, 'किताबहरू is the plural form. / किताबहरूको प्रयोग बहुवचन जनाउन हुन्छ।', 'Singular and plural'),
  q('Which word is an adjective? / विशेषण कुन हो?', ['दौडन्छ', 'राम्रो', 'घर', 'खेल्नु'], 1, 'राम्रो describes a quality. / राम्रोले गुण जनाउँछ।', 'Adjectives'),
  q('Which word is a pronoun? / सर्वनाम कुन हो?', ['राम', 'ऊ', 'विद्यालय', 'कलम'], 1, 'ऊ is used instead of a person’s name. / ऊ नामको सट्टा प्रयोग हुने सर्वनाम हो।', 'Pronouns'),
  q('Which is a complete sentence? / पूर्ण वाक्य कुन हो?', ['रातो फूल', 'घर अगाडि', 'सीता विद्यालय जान्छिन्।', 'सुन्दर पहाड'], 2, 'It expresses a complete thought. / यसले पूरा अर्थ व्यक्त गर्छ।', 'Sentences'),
  q('Which word is a conjunction? / संयोजक शब्द कुन हो?', ['र', 'म', 'घर', 'राम्रो'], 0, 'र joins words or clauses. / र ले शब्द वा वाक्यांश जोड्छ।', 'Conjunctions'),
  q('Which word describes a person? / व्यक्तिको गुण जनाउने शब्द कुन हो?', ['इमानदार', 'किताब', 'खानु', 'आज'], 0, 'इमानदार describes a person’s quality. / इमानदारले व्यक्तिको गुण जनाउँछ।', 'Adjectives'),
  q('What is the respectful form of “तिमी”? / “तिमी” को आदरार्थी रूप कुन हो?', ['तँ', 'तपाईं', 'ऊ', 'म'], 1, 'तपाईं is the respectful form. / तपाईं आदरार्थी सम्बोधन हो।', 'Respectful language'),
  q('Which word means “water”? / “पानी” को अंग्रेजी अर्थ कुन हो?', ['Fire', 'Water', 'Earth', 'Air'], 1, 'पानी means water. / पानीको अंग्रेजी अर्थ Water हो।', 'Vocabulary'),
  q('Which is a collective noun? / समूह जनाउने शब्द कुन हो?', ['टोली', 'बालक', 'ढुंगा', 'कलम'], 0, 'टोली names a group. / टोलीले समूह जनाउँछ।', 'Nouns'),
  q('Which word is correctly spelled? / सही हिज्जे भएको शब्द कुन हो?', ['बिद्यालय', 'विद्यालय', 'बिध्यालय', 'बिद्यालाय'], 1, 'विद्यालय is the correct spelling. / विद्यालय सही हिज्जे हो।', 'Spelling'),
  q('Which is a greeting in Nepali? / नेपाली अभिवादन कुन हो?', ['नमस्कार', 'विदा', 'दुःख', 'धन्यवाद छैन'], 0, 'नमस्कार is a greeting. / नमस्कार अभिवादन हो।', 'Communication'),
  q('Which word shows past time? / भूतकाल जनाउने वाक्य कुन हो?', ['म खेल्छु।', 'म खेल्नेछु।', 'मैले खेलेँ।', 'म खेल्दैछु।'], 2, 'मैले खेलेँ expresses an action already completed. / मैले खेलेँ भूतकाल हो।', 'Tenses'),
  q('Which one is a question word? / प्रश्नवाचक शब्द कुन हो?', ['किन', 'राम्रो', 'छिटो', 'हरियो'], 0, 'किन is used to ask a reason. / किन कारण सोध्न प्रयोग हुन्छ।', 'Question words'),
  q('What is the main idea of a paragraph called? / अनुच्छेदको मुख्य विचारलाई के भनिन्छ?', ['शीर्षक मात्र', 'मूल भाव', 'हिज्जे', 'वर्ण'], 1, 'The main idea is the central meaning. / मुख्य विचारलाई मूल भाव भनिन्छ।', 'Reading comprehension', 'medium'),
];

const englishQuestions: SeedQuestion[] = [
  q('Which word is a noun? / संज्ञा शब्द कुन हो?', ['quickly / छिटो', 'teacher / शिक्षक', 'run / दौडनु', 'beautiful / सुन्दर'], 1, 'A noun names a person, place, animal or thing. / Noun ले व्यक्ति, स्थान, जनावर वा वस्तुको नाम जनाउँछ।', 'Parts of speech'),
  q('Which word is a verb? / क्रिया जनाउने शब्द कुन हो?', ['jump / उफ्रनु', 'green / हरियो', 'table / मेच', 'happy / खुसी'], 0, 'Jump expresses an action. / Jump ले काम जनाउँछ।', 'Verbs'),
  q('What is the plural of “child”? / Child को बहुवचन कुन हो?', ['childs', 'children', 'childes', 'childrens'], 1, 'The plural of child is children. / Child को बहुवचन children हो।', 'Plurals'),
  q('Choose the correct article: “___ apple”. / “___ apple” मा सही article छान्नुहोस्।', ['a', 'an', 'thee', 'no article'], 1, 'An is used before a vowel sound. / स्वर ध्वनिभन्दा अघि An प्रयोग हुन्छ।', 'Articles'),
  q('What is the past tense of “go”? / Go को भूतकाल कुन हो?', ['goed', 'gone', 'went', 'going'], 2, 'The past tense of go is went. / Go को भूतकाल Went हो।', 'Tenses'),
  q('Which word is an adjective? / विशेषण कुन हो?', ['soft / नरम', 'sleep / सुत्नु', 'book / किताब', 'they / उनीहरू'], 0, 'Soft describes a quality. / Soft ले गुण जनाउँछ।', 'Adjectives'),
  q('Which pronoun can replace “Mina”? / Mina को सट्टा कुन सर्वनाम प्रयोग हुन्छ?', ['he', 'she', 'it', 'they'], 1, 'She replaces a singular female name. / She एक महिलाको नामको सट्टा प्रयोग हुन्छ।', 'Pronouns'),
  q('Choose the opposite of “early”. / Early को विपरीतार्थी कुन हो?', ['soon', 'late', 'fast', 'first'], 1, 'Late is the opposite of early. / Late, Early को विपरीत हो।', 'Antonyms'),
  q('Which sentence is a question? / प्रश्नवाचक वाक्य कुन हो?', ['I am fine.', 'Where are you going?', 'Please sit down.', 'What a day!'], 1, 'A question asks for information and ends with a question mark. / प्रश्नले जानकारी सोध्छ।', 'Sentence types'),
  q('Which punctuation mark ends a statement? / साधारण कथनको अन्त्यमा कुन चिह्न राखिन्छ?', ['Full stop (.)', 'Question mark (?)', 'Comma (,)', 'Colon (:)'], 0, 'A statement normally ends with a full stop. / कथनको अन्त्यमा पूर्णविराम राखिन्छ।', 'Punctuation'),
  q('Choose the correct spelling. / सही हिज्जे छान्नुहोस्।', ['becaus', 'because', 'becose', 'beacause'], 1, 'Because is the correct spelling. / Because सही हिज्जे हो।', 'Spelling'),
  q('Which is a preposition? / सम्बन्धबोधक शब्द कुन हो?', ['under', 'sing', 'blue', 'happy'], 0, 'Under shows a position or relationship. / Under ले स्थान वा सम्बन्ध जनाउँछ।', 'Prepositions'),
  q('What is the opposite of “empty”? / Empty को विपरीत कुन हो?', ['full', 'wide', 'small', 'light'], 0, 'Full is the opposite of empty. / Full, Empty को विपरीत हो।', 'Antonyms'),
  q('Choose the correct sentence. / सही वाक्य छान्नुहोस्।', ['She are kind.', 'She is kind.', 'She am kind.', 'She be kind.'], 1, 'She takes the verb is. / She सँग Is प्रयोग हुन्छ।', 'Grammar'),
  q('What is the plural of “box”? / Box को बहुवचन कुन हो?', ['boxs', 'boxies', 'boxes', 'boxen'], 2, 'The plural of box is boxes. / Box को बहुवचन Boxes हो।', 'Plurals'),
  q('Which word is an adverb in “He runs quickly”? / “He runs quickly” मा क्रियाविशेषण कुन हो?', ['He', 'runs', 'quickly', 'none'], 2, 'Quickly describes how he runs. / Quickly ले दौडने तरिका जनाउँछ।', 'Adverbs'),
  q('Choose the correct comparative form of “tall”. / Tall को तुलनात्मक रूप कुन हो?', ['tallest', 'more tall', 'taller', 'talling'], 2, 'Taller is the comparative form. / Taller तुलनात्मक रूप हो।', 'Degrees of comparison'),
  q('Which word begins with a consonant sound? / व्यञ्जन ध्वनिबाट सुरु हुने शब्द कुन हो?', ['apple', 'elephant', 'umbrella', 'book'], 3, 'Book begins with the consonant sound /b/. / Book व्यञ्जन ध्वनि /b/ बाट सुरु हुन्छ।', 'Sounds'),
  q('Choose the correct present continuous sentence. / वर्तमान निरन्तर कालको सही वाक्य कुन हो?', ['They play now.', 'They are playing now.', 'They played now.', 'They plays now.'], 1, 'Are playing describes an action happening now. / अहिले भइरहेको काम जनाउँछ।', 'Tenses'),
  q('What does “honest” mean? / Honest को अर्थ के हो?', ['truthful / सत्य बोल्ने', 'lazy / अल्छी', 'noisy / हल्ला गर्ने', 'careless / लापरवाह'], 0, 'Honest means truthful. / Honest को अर्थ सत्य बोल्ने हो।', 'Vocabulary'),
];

const scienceQuestions: SeedQuestion[] = [
  q('Which part of a plant absorbs water? / बिरुवाको कुन भागले पानी सोस्छ?', ['Flower / फूल', 'Root / जरा', 'Fruit / फल', 'Leaf / पात'], 1, 'Roots absorb water from the soil. / जराले माटोबाट पानी सोस्छ।', 'Plants'),
  q('Which part of a plant mainly makes food? / बिरुवाले मुख्य रूपमा कुन भागमा खाना बनाउँछ?', ['Leaf / पात', 'Root / जरा', 'Stem / डाँठ', 'Flower / फूल'], 0, 'Leaves use sunlight to make food. / पातले सूर्यको प्रकाश प्रयोग गरी खाना बनाउँछ।', 'Plants'),
  q('Which is a source of light? / प्रकाशको स्रोत कुन हो?', ['Moon / चन्द्रमा', 'Sun / सूर्य', 'Stone / ढुंगा', 'Book / किताब'], 1, 'The Sun produces its own light. / सूर्यले आफ्नै प्रकाश दिन्छ।', 'Light'),
  q('Which state of matter has a fixed shape? / कुन पदार्थको निश्चित आकार हुन्छ?', ['Solid / ठोस', 'Liquid / तरल', 'Gas / ग्यास', 'Vapour only / बाफ मात्र'], 0, 'A solid has a fixed shape. / ठोस पदार्थको निश्चित आकार हुन्छ।', 'Matter'),
  q('What does water become when it freezes? / पानी जम्दा के बन्छ?', ['Steam / बाफ', 'Ice / बरफ', 'Air / हावा', 'Salt / नुन'], 1, 'Water freezes into ice. / पानी जमेर बरफ बन्छ।', 'Water'),
  q('Which gas do humans need for breathing? / मानिसलाई श्वास फेर्न कुन ग्यास चाहिन्छ?', ['Oxygen / अक्सिजन', 'Carbon dioxide / कार्बन डाइअक्साइड', 'Helium / हिलियम', 'Smoke / धुवाँ'], 0, 'Humans breathe in oxygen. / मानिसले अक्सिजन लिन्छन्।', 'Air'),
  q('Which animal is a herbivore? / शाकाहारी जनावर कुन हो?', ['Tiger / बाघ', 'Cow / गाई', 'Eagle / चील', 'Snake / सर्प'], 1, 'A cow mainly eats plants. / गाईले मुख्य रूपमा वनस्पति खान्छ।', 'Animals'),
  q('Which animal lays eggs? / अण्डा पार्ने जनावर कुन हो?', ['Cat / बिरालो', 'Dog / कुकुर', 'Hen / पोथी कुखुरा', 'Cow / गाई'], 2, 'A hen lays eggs. / पोथी कुखुराले अण्डा पार्छ।', 'Animals'),
  q('Which organ pumps blood around the body? / शरीरभरि रगत पम्प गर्ने अंग कुन हो?', ['Lungs / फोक्सो', 'Heart / मुटु', 'Stomach / पेट', 'Brain / मस्तिष्क'], 1, 'The heart pumps blood. / मुटुले रगत पम्प गर्छ।', 'Human body'),
  q('Which sense organ helps us hear? / सुन्न कुन ज्ञानेन्द्रियले मद्दत गर्छ?', ['Eyes / आँखा', 'Ears / कान', 'Nose / नाक', 'Tongue / जिब्रो'], 1, 'Ears help us hear sounds. / कानले आवाज सुन्न मद्दत गर्छ।', 'Human body'),
  q('What is the main natural source of energy for Earth? / पृथ्वीका लागि मुख्य प्राकृतिक ऊर्जाको स्रोत कुन हो?', ['Sun / सूर्य', 'Moon / चन्द्रमा', 'Cloud / बादल', 'Mountain / पहाड'], 0, 'The Sun provides light and heat energy. / सूर्यले प्रकाश र ताप ऊर्जा दिन्छ।', 'Energy'),
  q('Which material is attracted by a magnet? / चुम्बकले कुन पदार्थलाई तान्छ?', ['Iron / फलाम', 'Wood / काठ', 'Plastic / प्लास्टिक', 'Paper / कागज'], 0, 'Iron is attracted by magnets. / फलाम चुम्बकतर्फ आकर्षित हुन्छ।', 'Magnets'),
  q('Which is a renewable source of energy? / नवीकरणीय ऊर्जाको स्रोत कुन हो?', ['Sunlight / घाम', 'Coal / कोइला', 'Petrol / पेट्रोल', 'Diesel / डिजेल'], 0, 'Sunlight is naturally replenished. / सूर्यको प्रकाश निरन्तर प्राप्त हुन्छ।', 'Energy'),
  q('What do bees collect from flowers? / माहुरीले फूलबाट के संकलन गर्छ?', ['Nectar / रस', 'Sand / बालुवा', 'Stone / ढुंगा', 'Water only / पानी मात्र'], 0, 'Bees collect nectar from flowers. / माहुरीले फूलबाट रस संकलन गर्छ।', 'Living things'),
  q('Which practice helps prevent soil erosion? / माटोको क्षय रोक्न कुन काम उपयोगी हुन्छ?', ['Cutting trees / रूख काट्ने', 'Planting trees / रूख रोप्ने', 'Burning grass / घाँस जलाउने', 'Leaving soil bare / माटो खाली छोड्ने'], 1, 'Tree roots hold soil together. / रूखका जराले माटो समातेर राख्छन्।', 'Environment'),
  q('Which of these is a liquid? / तरल पदार्थ कुन हो?', ['Stone / ढुंगा', 'Milk / दूध', 'Air / हावा', 'Wood / काठ'], 1, 'Milk flows and takes the shape of its container. / दूध बग्छ र भाँडाको आकार लिन्छ।', 'Matter'),
  q('What causes day and night? / दिन र रात हुनुको कारण के हो?', ['Earth rotates / पृथ्वी घुम्नु', 'Moon disappears / चन्द्रमा हराउनु', 'Clouds move / बादल सर्नु', 'Sun gets smaller / सूर्य सानो हुनु'], 0, 'Earth rotates on its axis. / पृथ्वी आफ्नो अक्षमा घुम्छ।', 'Earth and space'),
  q('Which is a clean way to manage kitchen waste? / भान्साको कुहिने फोहोर व्यवस्थापन गर्ने राम्रो उपाय कुन हो?', ['Make compost / कम्पोस्ट मल बनाउने', 'Throw into river / नदीमा फाल्ने', 'Burn plastic / प्लास्टिक जलाउने', 'Leave on road / सडकमा छोड्ने'], 0, 'Composting turns organic waste into useful manure. / कम्पोस्टले कुहिने फोहोरलाई मल बनाउँछ।', 'Environment'),
  q('Which vitamin is commonly made in our skin with sunlight? / घामको सहायताले छालामा कुन भिटामिन बन्न मद्दत हुन्छ?', ['Vitamin A', 'Vitamin B', 'Vitamin C', 'Vitamin D'], 3, 'Sunlight helps the body make vitamin D. / घामले शरीरमा भिटामिन D बन्न मद्दत गर्छ।', 'Health', 'medium'),
  q('What should we do before eating? / खाना खानुअघि के गर्नुपर्छ?', ['Wash hands / हात धुने', 'Touch dirty objects / फोहोर वस्तु छुने', 'Skip cleaning / सफा नगर्ने', 'Play with soil / माटोसँग खेल्ने'], 0, 'Washing hands helps prevent illness. / हात धुँदा रोग फैलिनबाट जोगिन्छ।', 'Health'),
];

const socialStudiesQuestions: SeedQuestion[] = [
  q('What is the capital city of Nepal? / नेपालको राजधानी कुन हो?', ['Pokhara / पोखरा', 'Kathmandu / काठमाडौं', 'Biratnagar / विराटनगर', 'Dharan / धरान'], 1, 'Kathmandu is the capital of Nepal. / काठमाडौं नेपालको राजधानी हो।', 'Nepal'),
  q('Where was Gautama Buddha born? / गौतम बुद्धको जन्मस्थल कहाँ हो?', ['Lumbini / लुम्बिनी', 'Janakpur / जनकपुर', 'Gorkha / गोरखा', 'Patan / पाटन'], 0, 'Gautama Buddha was born in Lumbini. / गौतम बुद्धको जन्म लुम्बिनीमा भएको हो।', 'Culture and heritage'),
  q('Which is the national flower of Nepal? / नेपालको राष्ट्रिय फूल कुन हो?', ['Rose / गुलाब', 'Rhododendron / लालीगुराँस', 'Lotus / कमल', 'Sunflower / सूर्यमुखी'], 1, 'Rhododendron is Nepal’s national flower. / लालीगुराँस नेपालको राष्ट्रिय फूल हो।', 'National symbols'),
  q('Which mountain is the highest in the world? / संसारको सबैभन्दा अग्लो हिमाल कुन हो?', ['Annapurna / अन्नपूर्ण', 'Mount Everest / सगरमाथा', 'Manaslu / मनास्लु', 'Dhaulagiri / धौलागिरि'], 1, 'Mount Everest is the highest mountain above sea level. / सगरमाथा समुद्री सतहबाट सबैभन्दा अग्लो हिमाल हो।', 'Geography'),
  q('Which direction does a compass needle usually point toward? / कम्पासको सुईले सामान्यतया कुन दिशा देखाउँछ?', ['North / उत्तर', 'South / दक्षिण', 'East / पूर्व', 'West / पश्चिम'], 0, 'A compass helps identify direction and its north end points north. / कम्पासले दिशा देखाउँछ।', 'Maps and directions'),
  q('Who leads a rural municipality in Nepal? / नेपालमा गाउँपालिकाको नेतृत्व कसले गर्छ?', ['Mayor / नगर प्रमुख', 'Chairperson / अध्यक्ष', 'Chief District Officer / प्रमुख जिल्ला अधिकारी', 'Ward secretary / वडा सचिव'], 1, 'A rural municipality is led by a chairperson. / गाउँपालिकाको नेतृत्व अध्यक्षले गर्छन्।', 'Local government'),
  q('What does a map help us do? / नक्साले हामीलाई के गर्न मद्दत गर्छ?', ['Find places / स्थान पत्ता लगाउन', 'Cook food / खाना पकाउन', 'Measure weight / तौल नाप्न', 'Grow plants / बिरुवा उमार्न'], 0, 'A map represents places and helps us locate them. / नक्साले स्थान पहिचान गर्न मद्दत गर्छ।', 'Maps'),
  q('Which is a public property? / सार्वजनिक सम्पत्ति कुन हो?', ['Community park / सार्वजनिक उद्यान', 'Private toy / निजी खेलौना', 'Personal bag / व्यक्तिगत झोला', 'Home cupboard / घरको दराज'], 0, 'A community park is shared by the public. / सार्वजनिक उद्यान सबैका लागि साझा हुन्छ।', 'Civic duties'),
  q('Which festival is widely celebrated as the festival of lights in Nepal? / नेपालमा उज्यालोको पर्वका रूपमा कुन चाड मनाइन्छ?', ['Tihar / तिहार', 'Holi / होली', 'Maghe Sankranti / माघे सङ्क्रान्ति', 'Teej / तीज'], 0, 'Tihar is also known as the festival of lights. / तिहारलाई उज्यालोको पर्व भनिन्छ।', 'Festivals'),
  q('Which document helps identify a citizen? / नागरिकको पहिचानका लागि कुन कागजात प्रयोग हुन्छ?', ['Citizenship certificate / नागरिकता प्रमाणपत्र', 'Shopping bill / किनमेल रसिद', 'Bus ticket / बस टिकट', 'Notebook / कापी'], 0, 'A citizenship certificate is an official identity document. / नागरिकता प्रमाणपत्र आधिकारिक पहिचान कागजात हो।', 'Citizenship'),
  q('What should we do when using a public library book? / सार्वजनिक पुस्तकालयको किताब प्रयोग गर्दा के गर्नुपर्छ?', ['Return it on time / समयमा फिर्ता गर्ने', 'Tear pages / पाना च्यात्ने', 'Keep it forever / सधैँ आफूसँग राख्ने', 'Write on every page / सबै पानामा लेख्ने'], 0, 'Returning books on time helps everyone use the library. / समयमा किताब फिर्ता गर्दा सबैले प्रयोग गर्न पाउँछन्।', 'Public services'),
  q('Which place is a heritage site in Kathmandu Valley? / काठमाडौं उपत्यकाको सम्पदा स्थल कुन हो?', ['Pashupatinath / पशुपतिनाथ', 'Rara Lake / रारा ताल', 'Tilicho Lake / तिलिचो ताल', 'Koshi Tappu / कोशी टप्पु'], 0, 'Pashupatinath is a major heritage site in Kathmandu. / पशुपतिनाथ काठमाडौंको प्रमुख सम्पदा स्थल हो।', 'Heritage'),
  q('Which is a responsibility of a good citizen? / असल नागरिकको जिम्मेवारी कुन हो?', ['Follow laws / कानुन पालना गर्ने', 'Damage public property / सार्वजनिक सम्पत्ति बिगार्ने', 'Throw litter / फोहोर फाल्ने', 'Ignore others / अरूलाई बेवास्ता गर्ने'], 0, 'Citizens should follow laws and respect others. / नागरिकले कानुन पालना र अरूको सम्मान गर्नुपर्छ।', 'Citizenship'),
  q('Which natural resource is essential for drinking? / पिउनका लागि आवश्यक प्राकृतिक स्रोत कुन हो?', ['Clean water / स्वच्छ पानी', 'Plastic / प्लास्टिक', 'Petrol / पेट्रोल', 'Smoke / धुवाँ'], 0, 'Clean water is essential for life. / स्वच्छ पानी जीवनका लागि आवश्यक छ।', 'Natural resources'),
  q('Which is a means of communication? / सञ्चारको माध्यम कुन हो?', ['Radio / रेडियो', 'Hammer / हथौडा', 'Spade / कोदालो', 'Plate / थाल'], 0, 'A radio shares news and information. / रेडियोले समाचार र सूचना दिन्छ।', 'Communication'),
  q('What should pedestrians use to cross a busy road? / व्यस्त सडक पार गर्दा पैदलयात्रीले के प्रयोग गर्नुपर्छ?', ['Zebra crossing / जेब्रा क्रसिङ', 'Road middle / सडकको बीच', 'Divider / डिभाइडर', 'Vehicle lane / सवारी लेन'], 0, 'A zebra crossing is the marked place for pedestrians. / जेब्रा क्रसिङ पैदलयात्रीका लागि बनाइएको हुन्छ।', 'Road safety'),
  q('Which activity helps keep a community clean? / समुदाय सफा राख्न कुन काम उपयोगी हुन्छ?', ['Proper waste disposal / फोहोरको उचित व्यवस्थापन', 'Throwing waste in rivers / नदीमा फोहोर फाल्ने', 'Blocking drains / नाली थुन्ने', 'Burning all rubbish / सबै फोहोर जलाउने'], 0, 'Proper waste disposal keeps public places clean. / फोहोरको उचित व्यवस्थापनले वातावरण सफा राख्छ।', 'Community health'),
  q('Which is a landform? / स्थलरूप कुन हो?', ['Valley / उपत्यका', 'Telephone / टेलिफोन', 'Road sign / सडक सङ्केत', 'Clock / घडी'], 0, 'A valley is a natural landform. / उपत्यका प्राकृतिक स्थलरूप हो।', 'Geography'),
  q('What does a national flag represent? / राष्ट्रिय झण्डाले के जनाउँछ?', ['A country / देश', 'A single family / एउटा परिवार', 'A shop / पसल', 'A school class / कक्षा'], 0, 'A national flag is a symbol of a country. / राष्ट्रिय झण्डा देशको प्रतीक हो।', 'National symbols'),
  q('Why should we respect different cultures? / फरक संस्कृतिको सम्मान किन गर्नुपर्छ?', ['To live peacefully together / मिलेर शान्तिपूर्वक बस्न', 'To create conflict / झगडा गर्न', 'To exclude people / मानिसलाई हटाउन', 'To stop traditions / परम्परा रोक्न'], 0, 'Respect helps people live together peacefully. / सम्मानले समाजमा सद्भाव कायम राख्छ।', 'Social harmony'),
];

const questionBank: Array<{ subject: string; questions: SeedQuestion[] }> = [
  { subject: 'Mathematics', questions: mathematicsQuestions },
  { subject: 'Nepali', questions: nepaliQuestions },
  { subject: 'English', questions: englishQuestions },
  { subject: 'Science and Environment', questions: scienceQuestions },
  { subject: 'Social Studies', questions: socialStudiesQuestions },
];

function parseArgs() {
  const args = process.argv.slice(2);
  const mode = args[0];
  const schoolId = args[1];
  if (
    !['--dry-run', '--apply'].includes(mode)
    || !schoolId
    || args.length !== 2
    || !Types.ObjectId.isValid(schoolId)
  ) {
    throw new Error('Usage: npm run seed:subject-questions -- --dry-run|--apply <school-id>');
  }
  return { mode: mode === '--apply' ? 'apply' as const : 'dry-run' as const, schoolId: new Types.ObjectId(schoolId) };
}

async function main() {
  const { mode, schoolId } = parseArgs();
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is not configured.');
  const db = await connectSeedDatabase(uri);

  const [school, academicYears] = await Promise.all([
    db.collection('schools').findOne(
      { _id: schoolId, isActive: true },
      { projection: { name: 1 } },
    ),
    db.collection('academic_years').find({
      schoolId,
      isCurrent: true,
      status: 'active',
    }).toArray(),
  ]);
  if (!school) throw new Error('Active school not found.');
  if (academicYears.length !== 1) {
    throw new Error('School must have exactly one current active academic year.');
  }
  const academicYear = academicYears[0];

  const expectedClass4Sections = ['Mount Everest', 'Annapurna'];
  const classes = await db.collection('schoolclasses').find({
    schoolId,
    academicYear: academicYear.name,
    className: 'Class 4',
    isActive: true,
  }).toArray();
  const actualSections = new Set(classes.map((schoolClass) => String(schoolClass.section)));
  if (
    classes.length !== expectedClass4Sections.length
    || expectedClass4Sections.some((section) => !actualSections.has(section))
  ) {
    throw new Error('Class 4 must have the two active named sections Mount Everest and Annapurna.');
  }
  const classIds = classes.map((item) => item._id);

  const questionsCollection = db.collection('quiz_questions');
  const curriculumQuestionsCollection = db.collection('questions');
  const topicsCollection = db.collection('topics');
  const allPending: Array<Record<string, unknown>> = [];
  const allCurriculumPending: Array<Record<string, unknown>> = [];
  const topicsToCreate: Array<Record<string, unknown>> = [];
  const summaryBySubject: Array<{
    subject: string;
    questionCountInBatch: number;
    alreadyPresent: number;
    toInsert: number;
    teacherUserId: string;
  }> = [];

  const allBatchTexts = new Set<string>();
  for (const set of questionBank) {
    if (set.questions.length !== 20) {
      throw new Error(`The ${set.subject} bank must contain exactly 20 questions.`);
    }
    for (const question of set.questions) {
      if (!question.options.includes(question.correctAnswer)) {
        throw new Error(`A ${set.subject} question has a correct answer not present in its options.`);
      }
      const key = `${set.subject}:${question.text}`;
      if (allBatchTexts.has(key)) throw new Error(`Duplicate question in the ${set.subject} batch.`);
      allBatchTexts.add(key);
    }

    const subject = await db.collection('subjects').findOne({
      schoolId,
      isActive: true,
      name: set.subject,
      classIds: { $all: classIds },
    });
    if (!subject) {
      throw new Error(`Active Class 4 subject "${set.subject}" is missing or not assigned to both sections.`);
    }

    const assignments = await db.collection('teacherassignments').find({
      schoolId,
      academicYearId: academicYear._id,
      classId: { $in: classIds },
      subjectId: subject._id,
      isActive: true,
    }).toArray();
    if (assignments.length !== classIds.length) {
      throw new Error(`Every Class 4 section needs an active ${set.subject} teacher allocation.`);
    }

    let creatorUserId: Types.ObjectId | undefined;
    for (const assignment of assignments) {
      const teacher = await db.collection('teachers').findOne({
        _id: assignment.teacherId,
        schoolId,
        isActive: true,
      }, { projection: { userId: 1 } });
      if (!teacher?.userId) {
        throw new Error(`The ${set.subject} teacher profile is missing or inactive.`);
      }
      const user = await db.collection('users').findOne({
        _id: teacher.userId,
        schoolId,
        role: 'teacher',
        isActive: true,
      }, { projection: { _id: 1 } });
      if (!user) throw new Error(`The ${set.subject} teacher account is missing or inactive.`);
      creatorUserId ??= new Types.ObjectId(user._id);
    }
    if (!creatorUserId) throw new Error(`Could not resolve a ${set.subject} question owner.`);

    const existingQuizQuestions = await questionsCollection.find({
      schoolId,
      category: 'subject_wise',
      subject: set.subject,
      classLevel: 'Class 4',
    }, { projection: { text: 1 } }).toArray();
    const existingQuizTexts = new Set(existingQuizQuestions.map((item) => String(item.text)));
    const pendingQuizQuestions = set.questions.filter((item) => !existingQuizTexts.has(item.text));

    const existingCurriculumQuestions = await curriculumQuestionsCollection.find({
      schoolId,
      subjectId: subject._id,
      questionText: { $in: set.questions.map((item) => item.text) },
    }, { projection: { questionText: 1 } }).toArray();
    const existingCurriculumTexts = new Set(
      existingCurriculumQuestions.map((item) => String(item.questionText)),
    );
    const pendingCurriculumQuestions = set.questions.filter(
      (item) => !existingCurriculumTexts.has(item.text),
    );

    const existingTopics = await topicsCollection.find({
      schoolId,
      subjectId: subject._id,
      isActive: true,
    }, { projection: { _id: 1, title: 1, order: 1 } }).toArray();
    const topicIdByTitle = new Map(
      existingTopics.map((topic) => [String(topic.title), topic._id as Types.ObjectId]),
    );
    const now = new Date();
    for (const topicTitle of new Set(pendingCurriculumQuestions.map((item) => item.topic))) {
      if (topicIdByTitle.has(topicTitle)) continue;
      const topicId = new Types.ObjectId();
      topicIdByTitle.set(topicTitle, topicId);
      topicsToCreate.push({
        _id: topicId,
        schoolId,
        subjectId: subject._id,
        title: topicTitle,
        description: `Seeded Class 4 ${set.subject} topic.`,
        order: topicIdByTitle.size,
        isActive: true,
        createdAt: now,
        updatedAt: now,
      });
    }

    summaryBySubject.push({
      subject: set.subject,
      questionCountInBatch: set.questions.length,
      quizAlreadyPresent: set.questions.length - pendingQuizQuestions.length,
      quizToInsert: pendingQuizQuestions.length,
      curriculumAlreadyPresent: set.questions.length - pendingCurriculumQuestions.length,
      curriculumToInsert: pendingCurriculumQuestions.length,
      teacherUserId: creatorUserId.toString(),
    });

    allPending.push(...pendingQuizQuestions.map((item) => ({
      schoolId,
      text: item.text,
      type: 'mcq',
      options: item.options.map((text) => ({ text, isCorrect: text === item.correctAnswer })),
      correctAnswer: item.correctAnswer,
      explanation: item.explanation,
      category: 'subject_wise',
      subject: set.subject,
      classLevel: 'Class 4',
      topic: item.topic,
      difficulty: item.difficulty,
      language: 'bilingual',
      marks: 1,
      negativeMarks: 0,
      timeLimitSeconds: 30,
      visibility: 'school_wide',
      isApproved: true,
      approvalStatus: 'approved',
      approvedBy: creatorUserId,
      approvedAt: now,
      createdBy: creatorUserId,
      createdAt: now,
      updatedAt: now,
    })));

    allCurriculumPending.push(...pendingCurriculumQuestions.map((item) => {
      const correctIndex = item.options.indexOf(item.correctAnswer);
      const correctOptionKey = ['A', 'B', 'C', 'D'][correctIndex];
      return {
        schoolId,
        questionCode: `${String(subject.code)}-SEED-${String(set.questions.indexOf(item) + 1).padStart(3, '0')}`,
        subjectId: subject._id,
        topicId: topicIdByTitle.get(item.topic),
        classIds,
        questionType: 'mcq',
        questionText: item.text,
        options: item.options.map((text, index) => ({
          key: ['A', 'B', 'C', 'D'][index],
          text,
        })),
        answerKey: {
          correctOptionKey,
          correctAnswer: item.correctAnswer,
        },
        explanation: item.explanation,
        difficulty: item.difficulty,
        marks: 1,
        negativeMarks: 0,
        tags: [set.subject, item.topic, 'bilingual', 'Class 4'],
        estimatedMinutes: 1,
        status: 'published',
        isRandomizable: true,
        version: 1,
        createdBy: creatorUserId,
        createdAt: now,
        updatedAt: now,
      };
    }));
  }

  const totalQuestionCount = questionBank.reduce((sum, item) => sum + item.questions.length, 0);
  if (totalQuestionCount !== 100) {
    throw new Error(`Question bank must contain exactly 100 bilingual questions; found ${totalQuestionCount}.`);
  }

  const summary = {
    mode,
    database: db.databaseName,
    school: school.name,
    academicYear: academicYear.name,
    class: 'Class 4',
    sections: expectedClass4Sections,
    totalQuestionsInBatch: totalQuestionCount,
    quizQuestionsToInsert: allPending.length,
    curriculumQuestionsToInsert: allCurriculumPending.length,
    topicDocumentsToCreate: topicsToCreate.length,
    subjects: summaryBySubject,
    collections: ['quiz_questions', 'questions', 'topics'],
  };
  console.log(JSON.stringify(summary, null, 2));

  if (mode === 'apply') {
    if (topicsToCreate.length) {
      await topicsCollection.insertMany(topicsToCreate, { ordered: false });
    }
    if (allCurriculumPending.length) {
      await curriculumQuestionsCollection.insertMany(allCurriculumPending, { ordered: false });
    }
    if (allPending.length) {
      await questionsCollection.insertMany(allPending, { ordered: false });
    }
    console.log(
      `Inserted ${allCurriculumPending.length} curriculum questions and ${allPending.length} quiz questions.`,
    );
  }
}

main().catch((error: unknown) => {
  console.error('Subject question seed failed:', error instanceof Error ? error.message : 'Unknown error');
  process.exitCode = 1;
}).finally(async () => {
  await mongoose.disconnect();
});
