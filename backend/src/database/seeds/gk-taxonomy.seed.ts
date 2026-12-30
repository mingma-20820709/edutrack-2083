import mongoose, { Types } from 'mongoose';

type TaxonomyCategory = {
  slug: string;
  name: string;
  nameNepali: string;
  scope: 'NEPAL' | 'WORLD' | 'IQ';
  subcategories: Array<{ slug: string; name: string; nameNepali: string }>;
};

// Stable slugs make this seed repeatable. It only creates/updates taxonomy;
// it never inserts questions or knowledge claims.
const taxonomy: TaxonomyCategory[] = [
  { scope: 'NEPAL', slug: 'nepal-history', name: 'Nepal History', nameNepali: 'नेपालको इतिहास', subcategories: [
    { slug: 'ancient-nepal', name: 'Ancient Nepal', nameNepali: 'प्राचीन नेपाल' },
    { slug: 'medieval-nepal', name: 'Medieval Nepal', nameNepali: 'मध्यकालीन नेपाल' },
    { slug: 'modern-nepal', name: 'Modern Nepal', nameNepali: 'आधुनिक नेपाल' },
    { slug: 'kings-dynasties', name: 'Kings and Dynasties', nameNepali: 'राजा तथा वंशहरू' },
    { slug: 'prime-ministers-governments', name: 'Prime Ministers and Governments', nameNepali: 'प्रधानमन्त्री तथा सरकारहरू' },
    { slug: 'historical-events-movements', name: 'Historical Events and Movements', nameNepali: 'ऐतिहासिक घटना तथा आन्दोलनहरू' },
    { slug: 'treaties-agreements', name: 'Treaties and Agreements', nameNepali: 'सन्धि तथा सम्झौताहरू' },
    { slug: 'historical-dates-timelines', name: 'Historical Dates and Timelines', nameNepali: 'ऐतिहासिक मिति तथा समयरेखाहरू' },
  ]},
  { scope: 'NEPAL', slug: 'nepal-geography', name: 'Nepal Geography', nameNepali: 'नेपालको भूगोल', subcategories: [
    { slug: 'provinces-districts', name: 'Provinces and Districts', nameNepali: 'प्रदेश तथा जिल्लाहरू' },
    { slug: 'rivers-lakes', name: 'Rivers and Lakes', nameNepali: 'नदी तथा तालहरू' },
    { slug: 'mountains-himalayas', name: 'Mountains and Himalayas', nameNepali: 'पर्वत तथा हिमालहरू' },
    { slug: 'national-parks-conservation', name: 'National Parks and Conservation Areas', nameNepali: 'राष्ट्रिय निकुञ्ज तथा संरक्षण क्षेत्रहरू' },
    { slug: 'cities-headquarters', name: 'Cities and Headquarters', nameNepali: 'सहर तथा सदरमुकामहरू' },
    { slug: 'geographical-features', name: 'Geographical Features', nameNepali: 'भौगोलिक विशेषताहरू' },
    { slug: 'climate-natural-resources', name: 'Climate and Natural Resources', nameNepali: 'जलवायु तथा प्राकृतिक स्रोतहरू' },
    { slug: 'borders-locations', name: 'Borders and Locations', nameNepali: 'सीमाना तथा स्थानहरू' },
  ]},
  { scope: 'NEPAL', slug: 'nepal-governance', name: 'Constitution and Governance', nameNepali: 'संविधान तथा शासन व्यवस्था', subcategories: [
    { slug: 'constitution', name: 'Constitution', nameNepali: 'संविधान' },
    { slug: 'fundamental-rights-duties', name: 'Fundamental Rights and Duties', nameNepali: 'मौलिक हक तथा कर्तव्यहरू' },
    { slug: 'federal-provincial-local-government', name: 'Federal, Provincial and Local Government', nameNepali: 'संघीय, प्रदेश तथा स्थानीय सरकार' },
    { slug: 'parliament-judiciary', name: 'Parliament and Judiciary', nameNepali: 'संसद तथा न्यायपालिका' },
    { slug: 'constitutional-bodies', name: 'Constitutional Bodies', nameNepali: 'संवैधानिक निकायहरू' },
    { slug: 'elections-political-system', name: 'Elections and Political System', nameNepali: 'निर्वाचन तथा राजनीतिक प्रणाली' },
  ]},
  { scope: 'NEPAL', slug: 'nepal-science-technology', name: 'Science and Technology', nameNepali: 'विज्ञान तथा प्रविधि', subcategories: [
    { slug: 'nepali-scientists-inventors', name: 'Scientists and Inventors', nameNepali: 'वैज्ञानिक तथा आविष्कारकहरू' },
    { slug: 'nepali-discoveries', name: 'Discoveries and Innovations', nameNepali: 'खोज तथा नवीन आविष्कारहरू' },
    { slug: 'nepal-astronomy', name: 'Astronomy and Space', nameNepali: 'खगोल विज्ञान तथा अन्तरिक्ष' },
    { slug: 'nepal-information-technology', name: 'Information Technology', nameNepali: 'सूचना प्रविधि' },
    { slug: 'nepal-research-institutions', name: 'Research and Institutions', nameNepali: 'अनुसन्धान तथा संस्थाहरू' },
  ]},
  { scope: 'NEPAL', slug: 'nepal-economy', name: 'Economy and Development', nameNepali: 'अर्थतन्त्र तथा विकास', subcategories: [
    { slug: 'agriculture', name: 'Agriculture', nameNepali: 'कृषि' },
    { slug: 'industries-trade', name: 'Industries and Trade', nameNepali: 'उद्योग तथा व्यापार' },
    { slug: 'banking-finance', name: 'Banking and Finance', nameNepali: 'बैंकिङ तथा वित्त' },
    { slug: 'national-budget', name: 'National Budget', nameNepali: 'राष्ट्रिय बजेट' },
    { slug: 'economic-indicators', name: 'Economic Indicators', nameNepali: 'आर्थिक सूचकहरू' },
    { slug: 'tourism-economy', name: 'Tourism Economy', nameNepali: 'पर्यटन अर्थतन्त्र' },
  ]},
  { scope: 'NEPAL', slug: 'nepal-culture-heritage', name: 'Culture and Heritage', nameNepali: 'संस्कृति तथा सम्पदा', subcategories: [
    { slug: 'unesco-heritage-nepal', name: 'World Heritage Sites of Nepal', nameNepali: 'नेपालका विश्व सम्पदा स्थलहरू' },
    { slug: 'temples-monuments-nepal', name: 'Temples and Monuments', nameNepali: 'मन्दिर तथा स्मारकहरू' },
    { slug: 'festivals-traditions-nepal', name: 'Festivals and Traditions', nameNepali: 'चाडपर्व तथा परम्पराहरू' },
    { slug: 'ethnic-cultures', name: 'Ethnic Cultures', nameNepali: 'जातीय संस्कृतिहरू' },
    { slug: 'languages-scripts-nepal', name: 'Languages and Scripts', nameNepali: 'भाषा तथा लिपिहरू' },
    { slug: 'music-dance-nepal', name: 'Music and Dance', nameNepali: 'संगीत तथा नृत्य' },
    { slug: 'religious-heritage-nepal', name: 'Religious Heritage', nameNepali: 'धार्मिक सम्पदा' },
    { slug: 'arts-architecture-nepal', name: 'Arts and Architecture', nameNepali: 'कला तथा वास्तुकला' },
  ]},
  { scope: 'NEPAL', slug: 'nepal-literature-personalities', name: 'Literature and Personalities', nameNepali: 'साहित्य तथा व्यक्तित्वहरू', subcategories: [
    { slug: 'nepal-writers-poets', name: 'Writers and Poets', nameNepali: 'लेखक तथा कविहरू' },
    { slug: 'nepal-books-publications', name: 'Books and Publications', nameNepali: 'पुस्तक तथा प्रकाशनहरू' },
    { slug: 'nepal-historical-personalities', name: 'Historical Personalities', nameNepali: 'ऐतिहासिक व्यक्तित्वहरू' },
    { slug: 'nepal-national-leaders', name: 'National Leaders', nameNepali: 'राष्ट्रिय नेताहरू' },
    { slug: 'nepal-artists-musicians', name: 'Artists and Musicians', nameNepali: 'कलाकार तथा संगीतकारहरू' },
    { slug: 'nepal-social-reformers', name: 'Social Reformers', nameNepali: 'समाज सुधारकहरू' },
    { slug: 'nepal-awards-honours', name: 'Awards and Honours', nameNepali: 'पुरस्कार तथा सम्मानहरू' },
  ]},
  { scope: 'NEPAL', slug: 'nepal-sports', name: 'Sports', nameNepali: 'खेलकुद', subcategories: [
    { slug: 'nepal-cricket', name: 'Cricket', nameNepali: 'क्रिकेट' },
    { slug: 'nepal-football', name: 'Football', nameNepali: 'फुटबल' },
    { slug: 'nepal-volleyball', name: 'Volleyball', nameNepali: 'भलिबल' },
    { slug: 'nepal-national-games', name: 'National Games', nameNepali: 'राष्ट्रिय खेलकुद' },
    { slug: 'nepal-athletes-players', name: 'Athletes and Players', nameNepali: 'खेलाडीहरू' },
    { slug: 'nepal-tournaments-records', name: 'Tournaments and Records', nameNepali: 'प्रतियोगिता तथा कीर्तिमानहरू' },
  ]},
  { scope: 'NEPAL', slug: 'nepal-environment-biodiversity', name: 'Environment and Biodiversity', nameNepali: 'वातावरण तथा जैविक विविधता', subcategories: [
    { slug: 'nepal-flora-fauna', name: 'Flora and Fauna', nameNepali: 'वनस्पति तथा जीवजन्तु' },
    { slug: 'nepal-endangered-species', name: 'Endangered Species', nameNepali: 'लोपोन्मुख प्रजातिहरू' },
    { slug: 'nepal-national-parks', name: 'National Parks', nameNepali: 'राष्ट्रिय निकुञ्जहरू' },
    { slug: 'nepal-climate-environment', name: 'Climate and Environment', nameNepali: 'जलवायु तथा वातावरण' },
    { slug: 'nepal-conservation', name: 'Conservation', nameNepali: 'संरक्षण' },
    { slug: 'nepal-natural-disasters', name: 'Natural Disasters', nameNepali: 'प्राकृतिक विपद्हरू' },
  ]},
  { scope: 'NEPAL', slug: 'nepal-current-affairs', name: 'Current Affairs', nameNepali: 'समसामयिक घटना', subcategories: [
    { slug: 'nepal-national-events', name: 'National Events', nameNepali: 'राष्ट्रिय घटनाहरू' },
    { slug: 'nepal-government-appointments', name: 'Government Appointments', nameNepali: 'सरकारी नियुक्तिहरू' },
    { slug: 'nepal-current-awards', name: 'Awards and Honours', nameNepali: 'पुरस्कार तथा सम्मानहरू' },
    { slug: 'nepal-sports-news', name: 'National Sports News', nameNepali: 'राष्ट्रिय खेल समाचार' },
    { slug: 'nepal-current-science', name: 'Science and Technology News', nameNepali: 'विज्ञान तथा प्रविधि समाचार' },
    { slug: 'nepal-policies-programmes', name: 'Policies and Programmes', nameNepali: 'नीति तथा कार्यक्रमहरू' },
    { slug: 'nepal-important-days', name: 'Important Days', nameNepali: 'महत्त्वपूर्ण दिवसहरू' },
  ]},
  { scope: 'WORLD', slug: 'world-history', name: 'World History', nameNepali: 'विश्व इतिहास', subcategories: [
    { slug: 'ancient-civilizations', name: 'Ancient Civilizations', nameNepali: 'प्राचीन सभ्यताहरू' },
    { slug: 'medieval-world-history', name: 'Medieval History', nameNepali: 'मध्यकालीन इतिहास' },
    { slug: 'modern-world-history', name: 'Modern World History', nameNepali: 'आधुनिक विश्व इतिहास' },
    { slug: 'world-wars', name: 'World Wars', nameNepali: 'विश्वयुद्धहरू' },
    { slug: 'world-revolutions-movements', name: 'Revolutions and Movements', nameNepali: 'क्रान्ति तथा आन्दोलनहरू' },
    { slug: 'world-historical-leaders', name: 'Historical Leaders', nameNepali: 'ऐतिहासिक नेताहरू' },
    { slug: 'world-historical-dates', name: 'Historical Events and Dates', nameNepali: 'ऐतिहासिक घटना तथा मितिहरू' },
    { slug: 'world-treaties', name: 'Treaties and Agreements', nameNepali: 'सन्धि तथा सम्झौताहरू' },
  ]},
  { scope: 'WORLD', slug: 'world-geography', name: 'World Geography', nameNepali: 'विश्व भूगोल', subcategories: [
    { slug: 'continents-oceans', name: 'Continents and Oceans', nameNepali: 'महादेश तथा महासागरहरू' },
    { slug: 'countries-capitals', name: 'Countries and Capitals', nameNepali: 'देश तथा राजधानीहरू' },
    { slug: 'world-rivers-lakes', name: 'Rivers and Lakes', nameNepali: 'नदी तथा तालहरू' },
    { slug: 'world-mountains-deserts', name: 'Mountains and Deserts', nameNepali: 'पर्वत तथा मरुभूमिहरू' },
    { slug: 'islands-peninsulas', name: 'Islands and Peninsulas', nameNepali: 'टापु तथा प्रायद्वीपहरू' },
    { slug: 'seas-straits', name: 'Seas and Straits', nameNepali: 'समुद्र तथा जलडमरूमध्यहरू' },
    { slug: 'world-climate-resources', name: 'Climate and Natural Resources', nameNepali: 'जलवायु तथा प्राकृतिक स्रोतहरू' },
    { slug: 'world-borders-locations', name: 'Borders and Locations', nameNepali: 'सीमाना तथा स्थानहरू' },
  ]},
  { scope: 'WORLD', slug: 'world-politics-governance', name: 'Politics and Governance', nameNepali: 'विश्व राजनीति तथा शासन व्यवस्था', subcategories: [
    { slug: 'world-political-systems', name: 'Political Systems', nameNepali: 'राजनीतिक प्रणालीहरू' },
    { slug: 'constitutions-democracy', name: 'Constitutions and Democracy', nameNepali: 'संविधान तथा लोकतन्त्र' },
    { slug: 'world-leaders', name: 'World Leaders', nameNepali: 'विश्व नेताहरू' },
    { slug: 'international-relations', name: 'International Relations', nameNepali: 'अन्तर्राष्ट्रिय सम्बन्धहरू' },
    { slug: 'united-nations', name: 'United Nations', nameNepali: 'संयुक्त राष्ट्रसंघ' },
    { slug: 'international-organisations', name: 'International Organisations', nameNepali: 'अन्तर्राष्ट्रिय संगठनहरू' },
    { slug: 'world-treaties-diplomacy', name: 'Treaties and Diplomacy', nameNepali: 'सन्धि तथा कूटनीति' },
  ]},
  { scope: 'WORLD', slug: 'world-science-technology', name: 'Science and Technology', nameNepali: 'विश्व विज्ञान तथा प्रविधि', subcategories: [
    { slug: 'world-physics-chemistry', name: 'Physics and Chemistry', nameNepali: 'भौतिकशास्त्र तथा रसायनशास्त्र' },
    { slug: 'world-biology-medicine', name: 'Biology and Medicine', nameNepali: 'जीवविज्ञान तथा चिकित्सा' },
    { slug: 'astronomy-space', name: 'Astronomy and Space', nameNepali: 'खगोल विज्ञान तथा अन्तरिक्ष' },
    { slug: 'world-scientists-inventors', name: 'Scientists and Inventors', nameNepali: 'वैज्ञानिक तथा आविष्कारकहरू' },
    { slug: 'world-inventions-discoveries', name: 'Inventions and Discoveries', nameNepali: 'आविष्कार तथा खोजहरू' },
    { slug: 'artificial-intelligence', name: 'Artificial Intelligence', nameNepali: 'कृत्रिम बुद्धिमत्ता' },
    { slug: 'robotics-technology', name: 'Robotics and Technology', nameNepali: 'रोबोटिक्स तथा प्रविधि' },
  ]},
  { scope: 'WORLD', slug: 'world-economy-business', name: 'Economy and Business', nameNepali: 'विश्व अर्थतन्त्र तथा व्यवसाय', subcategories: [
    { slug: 'world-economy', name: 'World Economy', nameNepali: 'विश्व अर्थतन्त्र' },
    { slug: 'world-currencies', name: 'Currencies', nameNepali: 'मुद्राहरू' },
    { slug: 'world-banking-finance', name: 'Banking and Finance', nameNepali: 'बैंकिङ तथा वित्त' },
    { slug: 'international-trade', name: 'International Trade', nameNepali: 'अन्तर्राष्ट्रिय व्यापार' },
    { slug: 'multinational-companies', name: 'Multinational Companies', nameNepali: 'बहुराष्ट्रिय कम्पनीहरू' },
    { slug: 'economic-organisations', name: 'Economic Organisations', nameNepali: 'आर्थिक संगठनहरू' },
    { slug: 'business-personalities', name: 'Business Personalities', nameNepali: 'व्यावसायिक व्यक्तित्वहरू' },
  ]},
  { scope: 'WORLD', slug: 'world-culture-heritage', name: 'Culture and Heritage', nameNepali: 'विश्व संस्कृति तथा सम्पदा', subcategories: [
    { slug: 'world-heritage-sites', name: 'World Heritage Sites', nameNepali: 'विश्व सम्पदा स्थलहरू' },
    { slug: 'ancient-monuments', name: 'Ancient Monuments', nameNepali: 'प्राचीन स्मारकहरू' },
    { slug: 'world-religions-traditions', name: 'Religions and Traditions', nameNepali: 'धर्म तथा परम्पराहरू' },
    { slug: 'world-languages-scripts', name: 'Languages and Scripts', nameNepali: 'भाषा तथा लिपिहरू' },
    { slug: 'world-music-dance', name: 'Music and Dance', nameNepali: 'संगीत तथा नृत्य' },
    { slug: 'world-art-architecture', name: 'Art and Architecture', nameNepali: 'कला तथा वास्तुकला' },
    { slug: 'world-cultural-festivals', name: 'Cultural Festivals', nameNepali: 'सांस्कृतिक पर्वहरू' },
  ]},
  { scope: 'WORLD', slug: 'world-literature-personalities', name: 'Literature and Personalities', nameNepali: 'विश्व साहित्य तथा व्यक्तित्वहरू', subcategories: [
    { slug: 'world-authors-poets', name: 'Authors and Poets', nameNepali: 'लेखक तथा कविहरू' },
    { slug: 'world-books-publications', name: 'Books and Publications', nameNepali: 'पुस्तक तथा प्रकाशनहरू' },
    { slug: 'world-famous-personalities', name: 'Famous Personalities', nameNepali: 'प्रसिद्ध व्यक्तित्वहरू' },
    { slug: 'nobel-laureates', name: 'Nobel Laureates', nameNepali: 'नोबेल पुरस्कार विजेताहरू' },
    { slug: 'world-artists-musicians', name: 'Artists and Musicians', nameNepali: 'कलाकार तथा संगीतकारहरू' },
    { slug: 'world-social-reformers', name: 'Social Reformers', nameNepali: 'समाज सुधारकहरू' },
    { slug: 'world-awards-honours', name: 'Awards and Honours', nameNepali: 'पुरस्कार तथा सम्मानहरू' },
  ]},
  { scope: 'WORLD', slug: 'world-sports', name: 'Sports', nameNepali: 'विश्व खेलकुद', subcategories: [
    { slug: 'world-football', name: 'Football', nameNepali: 'फुटबल' },
    { slug: 'world-cricket', name: 'Cricket', nameNepali: 'क्रिकेट' },
    { slug: 'basketball', name: 'Basketball', nameNepali: 'बास्केटबल' },
    { slug: 'olympics', name: 'Olympics', nameNepali: 'ओलम्पिक खेलकुद' },
    { slug: 'athletics', name: 'Athletics', nameNepali: 'एथलेटिक्स' },
    { slug: 'tennis', name: 'Tennis', nameNepali: 'टेनिस' },
    { slug: 'world-sports-records', name: 'Records and Tournaments', nameNepali: 'कीर्तिमान तथा प्रतियोगिताहरू' },
  ]},
  { scope: 'WORLD', slug: 'world-environment-nature', name: 'Environment and Nature', nameNepali: 'विश्व वातावरण तथा प्रकृति', subcategories: [
    { slug: 'world-biodiversity', name: 'Biodiversity', nameNepali: 'जैविक विविधता' },
    { slug: 'world-endangered-species', name: 'Endangered Species', nameNepali: 'लोपोन्मुख प्रजातिहरू' },
    { slug: 'world-national-parks', name: 'National Parks', nameNepali: 'राष्ट्रिय निकुञ्जहरू' },
    { slug: 'climate-change', name: 'Climate Change', nameNepali: 'जलवायु परिवर्तन' },
    { slug: 'world-pollution', name: 'Pollution', nameNepali: 'प्रदूषण' },
    { slug: 'world-natural-disasters', name: 'Natural Disasters', nameNepali: 'प्राकृतिक विपद्हरू' },
    { slug: 'world-conservation', name: 'Conservation', nameNepali: 'संरक्षण' },
  ]},
  { scope: 'WORLD', slug: 'world-current-affairs', name: 'World Current Affairs', nameNepali: 'विश्व समसामयिक घटना', subcategories: [
    { slug: 'international-events', name: 'International Events', nameNepali: 'अन्तर्राष्ट्रिय घटनाहरू' },
    { slug: 'world-politics-news', name: 'World Politics', nameNepali: 'विश्व राजनीति' },
    { slug: 'global-appointments', name: 'Global Appointments', nameNepali: 'विश्वस्तरीय नियुक्तिहरू' },
    { slug: 'world-awards-news', name: 'Awards and Honours', nameNepali: 'पुरस्कार तथा सम्मानहरू' },
    { slug: 'world-sports-news', name: 'Sports News', nameNepali: 'खेल समाचार' },
    { slug: 'world-science-news', name: 'Science and Technology News', nameNepali: 'विज्ञान तथा प्रविधि समाचार' },
    { slug: 'summits-conferences', name: 'Summits and Conferences', nameNepali: 'शिखर सम्मेलन तथा गोष्ठीहरू' },
  ]},
  { scope: 'IQ', slug: 'iq-reasoning', name: 'IQ and Reasoning', nameNepali: 'बौद्धिक क्षमता तथा तर्कशक्ति', subcategories: [
    { slug: 'iq-verbal-reasoning', name: 'Verbal Reasoning', nameNepali: 'शाब्दिक तर्कशक्ति' },
    { slug: 'iq-numerical-reasoning', name: 'Numerical Reasoning', nameNepali: 'संख्यात्मक तर्कशक्ति' },
    { slug: 'iq-logical-reasoning', name: 'Logical Reasoning', nameNepali: 'तार्किक तर्कशक्ति' },
    { slug: 'iq-analytical-reasoning', name: 'Analytical Reasoning', nameNepali: 'विश्लेषणात्मक तर्कशक्ति' },
    { slug: 'iq-pattern-recognition', name: 'Pattern Recognition', nameNepali: 'ढाँचा पहिचान' },
    { slug: 'iq-spatial-reasoning', name: 'Spatial Reasoning', nameNepali: 'स्थानिक तर्कशक्ति' },
    { slug: 'iq-nonverbal-reasoning', name: 'Non-verbal Reasoning', nameNepali: 'अशाब्दिक तर्कशक्ति' },
    { slug: 'iq-puzzles-brainteasers', name: 'Puzzles and Brainteasers', nameNepali: 'पहेली तथा मस्तिष्क परीक्षण' },
  ]},
];

const topicsBySubcategory: Record<string, Array<{ slug: string; name: string; nameNepali: string }>> = {
  'iq-verbal-reasoning': [
    { slug: 'iq-analogies', name: 'Analogies', nameNepali: 'सादृश्यता' },
    { slug: 'iq-classification', name: 'Classification and Odd One Out', nameNepali: 'वर्गीकरण तथा फरक वस्तु' },
    { slug: 'iq-word-relations', name: 'Word Relationships', nameNepali: 'शब्द सम्बन्ध' },
    { slug: 'iq-coding-decoding', name: 'Coding and Decoding', nameNepali: 'सांकेतिक भाषा' },
  ],
  'iq-numerical-reasoning': [
    { slug: 'iq-number-series', name: 'Number Series', nameNepali: 'संख्या श्रृङ्खला' },
    { slug: 'iq-missing-numbers', name: 'Missing Numbers', nameNepali: 'हराएका संख्याहरू' },
    { slug: 'iq-mathematical-operations', name: 'Mathematical Operations', nameNepali: 'गणितीय संक्रियाहरू' },
    { slug: 'iq-quantitative-comparison', name: 'Quantitative Comparison', nameNepali: 'परिमाणात्मक तुलना' },
  ],
  'iq-logical-reasoning': [
    { slug: 'iq-statements-conclusions', name: 'Statements and Conclusions', nameNepali: 'कथन तथा निष्कर्ष' },
    { slug: 'iq-syllogisms', name: 'Syllogisms', nameNepali: 'न्यायवाक्य' },
    { slug: 'iq-blood-relations', name: 'Family and Relationship Problems', nameNepali: 'पारिवारिक तथा नाता सम्बन्ध' },
    { slug: 'iq-direction-sense', name: 'Direction Sense', nameNepali: 'दिशा ज्ञान' },
  ],
  'iq-analytical-reasoning': [
    { slug: 'iq-seating-arrangements', name: 'Seating Arrangements', nameNepali: 'बसाइ व्यवस्थापन' },
    { slug: 'iq-order-ranking', name: 'Order and Ranking', nameNepali: 'क्रम तथा श्रेणी' },
    { slug: 'iq-calendar-clock', name: 'Calendar and Clock', nameNepali: 'पात्रो तथा घडी' },
    { slug: 'iq-condition-based-puzzles', name: 'Condition-based Puzzles', nameNepali: 'सर्तमा आधारित पहेली' },
  ],
  'iq-pattern-recognition': [
    { slug: 'iq-figure-series', name: 'Figure Series', nameNepali: 'आकृति श्रृङ्खला' },
    { slug: 'iq-missing-patterns', name: 'Missing Patterns', nameNepali: 'हराएका ढाँचाहरू' },
    { slug: 'iq-matrix-reasoning', name: 'Matrix Reasoning', nameNepali: 'म्याट्रिक्स तर्क' },
  ],
  'iq-spatial-reasoning': [
    { slug: 'iq-mirror-images', name: 'Mirror Images', nameNepali: 'ऐना प्रतिबिम्ब' },
    { slug: 'iq-water-images', name: 'Water Images', nameNepali: 'पानीमा देखिने प्रतिबिम्ब' },
    { slug: 'iq-paper-folding-cutting', name: 'Paper Folding and Cutting', nameNepali: 'कागज पट्याउने तथा काट्ने' },
    { slug: 'iq-rotation-views', name: 'Rotation and Different Views', nameNepali: 'घुमाइ तथा विभिन्न दृश्य' },
  ],
  'iq-nonverbal-reasoning': [
    { slug: 'iq-figure-classification', name: 'Figure Classification', nameNepali: 'आकृति वर्गीकरण' },
    { slug: 'iq-figure-completion', name: 'Figure Completion', nameNepali: 'आकृति पूरा गर्ने' },
    { slug: 'iq-embedded-figures', name: 'Embedded Figures', nameNepali: 'लुकेका आकृतिहरू' },
    { slug: 'iq-cube-dice', name: 'Cubes and Dice', nameNepali: 'घन तथा पासा' },
  ],
  'iq-puzzles-brainteasers': [
    { slug: 'iq-matchstick-puzzles', name: 'Matchstick Puzzles', nameNepali: 'सलाईका काँटीका पहेली' },
    { slug: 'iq-sequence-puzzles', name: 'Sequence Puzzles', nameNepali: 'क्रम पहेली' },
    { slug: 'iq-lateral-thinking', name: 'Lateral Thinking', nameNepali: 'अलग सोचाइका पहेली' },
  ],
  'modern-nepal': [
    { slug: 'nepal-unification', name: 'Unification of Nepal', nameNepali: 'नेपालको एकीकरण' },
    { slug: 'rana-period', name: 'Rana Period', nameNepali: 'राणा शासनकाल' },
    { slug: 'democracy-movements', name: 'Democracy Movements', nameNepali: 'प्रजातान्त्रिक आन्दोलनहरू' },
    { slug: 'federal-republic-transition', name: 'Federal Democratic Republic', nameNepali: 'संघीय लोकतान्त्रिक गणतन्त्र' },
  ],
  'kings-dynasties': [
    { slug: 'kirat-licchavi-dynasties', name: 'Kirat and Licchavi Dynasties', nameNepali: 'किराँत तथा लिच्छवि वंश' },
    { slug: 'malla-dynasty', name: 'Malla Dynasty', nameNepali: 'मल्ल वंश' },
    { slug: 'shah-dynasty', name: 'Shah Dynasty', nameNepali: 'शाह वंश' },
  ],
  'historical-events-movements': [
    { slug: 'sugauli-treaty', name: 'Treaty of Sugauli', nameNepali: 'सुगौली सन्धि' },
    { slug: '1951-democratic-change', name: 'Political Change of 1951', nameNepali: 'वि.सं. २००७ को राजनीतिक परिवर्तन' },
    { slug: '1990-democracy-movement', name: 'People’s Movement of 1990', nameNepali: 'वि.सं. २०४६ को जनआन्दोलन' },
    { slug: '2006-peoples-movement', name: 'People’s Movement of 2006', nameNepali: 'वि.सं. २०६२/६३ को जनआन्दोलन' },
  ],
  'provinces-districts': [
    { slug: 'nepal-seven-provinces', name: 'Seven Provinces', nameNepali: 'सात प्रदेश' },
    { slug: 'district-headquarters', name: 'Districts and Headquarters', nameNepali: 'जिल्ला तथा सदरमुकाम' },
    { slug: 'local-government-structure', name: 'Local Government Structure', nameNepali: 'स्थानीय तहको संरचना' },
  ],
  'rivers-lakes': [
    { slug: 'koshi-river-system', name: 'Koshi River System', nameNepali: 'कोशी नदी प्रणाली' },
    { slug: 'gandaki-river-system', name: 'Gandaki River System', nameNepali: 'गण्डकी नदी प्रणाली' },
    { slug: 'karnali-river-system', name: 'Karnali River System', nameNepali: 'कर्णाली नदी प्रणाली' },
    { slug: 'major-lakes-nepal', name: 'Major Lakes of Nepal', nameNepali: 'नेपालका प्रमुख तालहरू' },
  ],
  'mountains-himalayas': [
    { slug: 'eight-thousanders', name: 'Eight-thousand-metre Peaks', nameNepali: 'आठ हजार मिटरभन्दा अग्ला हिमाल' },
    { slug: 'mountain-ranges-nepal', name: 'Mountain Ranges', nameNepali: 'हिमशृङ्खलाहरू' },
    { slug: 'mountain-base-camps', name: 'Mountain Base Camps', nameNepali: 'हिमालका आधार शिविरहरू' },
  ],
  'countries-capitals': [
    { slug: 'asian-countries-capitals', name: 'Asian Countries and Capitals', nameNepali: 'एसियाली देश तथा राजधानीहरू' },
    { slug: 'european-countries-capitals', name: 'European Countries and Capitals', nameNepali: 'युरोपेली देश तथा राजधानीहरू' },
    { slug: 'african-countries-capitals', name: 'African Countries and Capitals', nameNepali: 'अफ्रिकी देश तथा राजधानीहरू' },
    { slug: 'americas-countries-capitals', name: 'Countries of the Americas', nameNepali: 'अमेरिकी महादेशका देशहरू' },
    { slug: 'oceania-countries-capitals', name: 'Oceania Countries and Capitals', nameNepali: 'ओसिनियाका देश तथा राजधानीहरू' },
  ],
  'world-wars': [
    { slug: 'world-war-one', name: 'First World War', nameNepali: 'प्रथम विश्वयुद्ध' },
    { slug: 'world-war-two', name: 'Second World War', nameNepali: 'दोस्रो विश्वयुद्ध' },
    { slug: 'post-war-world-order', name: 'Post-war World Order', nameNepali: 'युद्धपछिको विश्व व्यवस्था' },
  ],
  'ancient-civilizations': [
    { slug: 'mesopotamia', name: 'Mesopotamian Civilization', nameNepali: 'मेसोपोटामिया सभ्यता' },
    { slug: 'ancient-egypt', name: 'Ancient Egypt', nameNepali: 'प्राचीन इजिप्ट' },
    { slug: 'indus-valley', name: 'Indus Valley Civilization', nameNepali: 'सिन्धु घाटी सभ्यता' },
    { slug: 'ancient-china-greece-rome', name: 'China, Greece and Rome', nameNepali: 'चीन, ग्रिस तथा रोम' },
  ],
};

function parseMode(): '--dry-run' | '--apply' {
  const args = process.argv.slice(2);
  if (args.length !== 1 || !['--dry-run', '--apply'].includes(args[0])) {
    throw new Error('Usage: npm run seed:gk-taxonomy -- --dry-run | --apply');
  }
  return args[0] as '--dry-run' | '--apply';
}

function validateTaxonomyDefinition() {
  const nodes: Array<{ slug: string; name: string; nameNepali: string; scope: string; kind: string }> = [];
  for (const category of taxonomy) {
    nodes.push({ ...category, kind: 'category' });
    for (const subcategory of category.subcategories) {
      nodes.push({ ...subcategory, scope: category.scope, kind: 'subcategory' });
      for (const topic of topicsBySubcategory[subcategory.slug] ?? []) {
        nodes.push({ ...topic, scope: category.scope, kind: 'topic' });
      }
    }
  }
  const seen = new Set<string>();
  const duplicates: string[] = [];
  for (const node of nodes) {
    if (seen.has(node.slug)) duplicates.push(node.slug);
    seen.add(node.slug);
  }
  const knownSubcategories = new Set(taxonomy.flatMap((category) => category.subcategories.map((item) => item.slug)));
  const orphanTopicGroups = Object.keys(topicsBySubcategory).filter((slug) => !knownSubcategories.has(slug));
  const incompleteNames = nodes.filter((node) => !node.slug.trim() || !node.name.trim() || !node.nameNepali.trim());
  const invalidScopes = taxonomy.filter((category) => !['NEPAL', 'WORLD', 'IQ'].includes(category.scope));
  if (duplicates.length || orphanTopicGroups.length || incompleteNames.length || invalidScopes.length) {
    throw new Error(`Invalid GK taxonomy definition: ${JSON.stringify({
      duplicateSlugs: [...new Set(duplicates)],
      orphanTopicGroups,
      incompleteNames: incompleteNames.map((node) => ({ slug: node.slug, kind: node.kind })),
      invalidScopes: invalidScopes.map((node) => node.slug),
    })}`);
  }
  return { nodes: nodes.length, uniqueSlugs: seen.size, duplicateSlugs: 0, orphanTopicGroups: 0, bilingualNamesComplete: true };
}

async function main() {
  const definitionAudit = validateTaxonomyDefinition();
  const mode = parseMode();
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is not configured.');
  await mongoose.connect(process.env.MONGODB_URI);
  const db = mongoose.connection.db;
  if (!db) throw new Error('Database connection was not established.');

  const collection = db.collection('gk_categories');
  const existing = await collection.find({ scope: 'global' }, { projection: { _id: 1, slug: 1 } }).toArray();
  const idsBySlug = new Map(existing.map((item) => [item.slug, item._id]));
  const now = new Date();
  const rootOps: any[] = [];
  const childOps: any[] = [];
  const topicOps: any[] = [];
  let subcategoryCount = 0;
  let topicCount = 0;

  for (const [index, category] of taxonomy.entries()) {
    const rootId = idsBySlug.get(category.slug) ?? new Types.ObjectId();
    rootOps.push({
      updateOne: {
        filter: { scope: 'global', slug: category.slug },
        update: {
          $set: { scope: 'global', knowledgeScope: category.scope, name: category.name, nameNepali: category.nameNepali, slug: category.slug, parentId: null, isActive: true, sortOrder: index * 10 },
          $setOnInsert: { _id: rootId, isSystem: true, createdAt: now },
        },
        upsert: true,
      },
    });
    for (const [childIndex, child] of category.subcategories.entries()) {
      subcategoryCount += 1;
      const childId = idsBySlug.get(child.slug) ?? new Types.ObjectId();
      childOps.push({
        updateOne: {
          filter: { scope: 'global', slug: child.slug },
          update: {
            $set: { scope: 'global', knowledgeScope: category.scope, name: child.name, nameNepali: child.nameNepali, slug: child.slug, parentId: rootId, isActive: true, sortOrder: childIndex * 10 },
            $setOnInsert: { _id: childId, isSystem: true, createdAt: now },
          },
          upsert: true,
        },
      });
      for (const [topicIndex, topic] of (topicsBySubcategory[child.slug] ?? []).entries()) {
        topicCount += 1;
        topicOps.push({
          updateOne: {
            filter: { scope: 'global', slug: topic.slug },
            update: {
              $set: { scope: 'global', knowledgeScope: category.scope, name: topic.name, nameNepali: topic.nameNepali, slug: topic.slug, parentId: childId, isActive: true, sortOrder: topicIndex * 10 },
              $setOnInsert: { isSystem: true, createdAt: now },
            },
            upsert: true,
          },
        });
      }
    }
  }

  const slugs = taxonomy.flatMap((category) => [
    category.slug,
    ...category.subcategories.flatMap((item) => [item.slug, ...(topicsBySubcategory[item.slug] ?? []).map((topic) => topic.slug)]),
  ]);
  const taxonomyCoverage = Object.fromEntries((['NEPAL', 'WORLD', 'IQ'] as const).map((scope) => {
    const scopedCategories = taxonomy.filter((category) => category.scope === scope);
    const scopedSubcategories = scopedCategories.flatMap((category) => category.subcategories);
    const missingTopicGroups = scopedSubcategories.filter((subcategory) => !(topicsBySubcategory[subcategory.slug]?.length));
    return [scope, {
      categories: scopedCategories.length,
      subcategories: scopedSubcategories.length,
      subcategoriesWithTopics: scopedSubcategories.length - missingTopicGroups.length,
      subcategoriesWithoutTopics: missingTopicGroups.length,
      topics: scopedSubcategories.reduce((count, subcategory) => count + (topicsBySubcategory[subcategory.slug]?.length ?? 0), 0),
      missingTopicSubcategories: missingTopicGroups.map((subcategory) => ({ slug: subcategory.slug, name: subcategory.name })),
    }];
  }));
  const knownSubcategorySlugs = new Set(taxonomy.flatMap((category) => category.subcategories.map((item) => item.slug)));
  const orphanTopicGroups = Object.keys(topicsBySubcategory).filter((slug) => !knownSubcategorySlugs.has(slug));
  const existingSeeded = await collection.countDocuments({ scope: 'global', slug: { $in: slugs } });
  console.log(JSON.stringify({
    mode: mode === '--apply' ? 'apply' : 'dry-run',
    scopes: ['NEPAL', 'WORLD', 'IQ'],
    definitionAudit,
    categories: taxonomy.length,
    subcategories: subcategoryCount,
    topics: topicCount,
    taxonomyCoverage,
    orphanTopicGroups,
    totalNodes: taxonomy.length + subcategoryCount + topicCount,
    alreadyPresent: existingSeeded,
    estimatedCreates: Math.max(taxonomy.length + subcategoryCount + topicCount - existingSeeded, 0),
    note: 'Idempotent by stable slug. Only taxonomy nodes are written; no facts or questions are generated.',
  }, null, 2));

  if (mode === '--apply') {
    await collection.bulkWrite(rootOps, { ordered: false });
    await collection.bulkWrite(childOps, { ordered: false });
    if (topicOps.length) await collection.bulkWrite(topicOps, { ordered: false });
    console.log('Independent GK Nepal/World/IQ taxonomy seeded.');
  }
}

main().catch((error: unknown) => {
  console.error('GK taxonomy seed failed:', error instanceof Error ? error.message : error);
  process.exitCode = 1;
}).finally(async () => {
  await mongoose.disconnect();
});
