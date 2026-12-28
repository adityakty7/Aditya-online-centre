import type { DigitalService } from '../types';

type Pair = [string, string];
type Item = [string, string, string];

const aadhaar: Item = ['aadhaar-card', 'Aadhaar card', 'आधार कार्ड'];
const linked: Item = ['linked-aadhaar', 'Aadhaar linked to your mobile for OTP', 'ओटीपी के लिए मोबाइल से जुड़ा आधार कार्ड'];
const pan: Item = ['pan-card', 'PAN card', 'पैन कार्ड'];
const photo: Item = ['passport-photo', 'Passport-size photo', 'पासपोर्ट आकार की फोटो'];
const bank: Item = ['bank-passbook', 'Bank passbook', 'बैंक पासबुक'];
const school: Item[] = [
  ['10th-marksheet', 'Class 10 marksheet', '10वीं की अंकतालिका'],
  ['12th-marksheet', 'Class 12 marksheet', '12वीं की अंकतालिका'],
];
const village: Item[] = [
  ['district', 'District', 'जिला'], ['anchal', 'Anchal (circle)', 'अंचल'], ['mauza', 'Mauza', 'मौजा'],
];
const land: Item = ['land_details', 'Jamabandi / Khata-Khesra details', 'जमाबंदी या खाता-खेसरा का विवरण'];
const shop: Item = ['shop_name', 'Shop name', 'दुकान का नाम'];
const halfHour: Pair = ['30 Mins', '30 मिनट'];
const quick: Pair = ['15–30 Mins', '15–30 मिनट'];
const short: Pair = ['20–30 Mins', '20–30 मिनट'];
const hour: Pair = ['1 Hour', '1 घंटा'];
const longer: Pair = ['1–2 Hours', '1–2 घंटे'];
const certificates = 'bihar_certificates_ration';
const records = 'bihar_land_records';
const education = 'scholarship_admission';

// Keep information to prepare separate from uploads. OTPs belong only on the official portal.
function service(
  slug: string, category: string, priceInr: number, [estimatedTimeEn, estimatedTimeHi]: Pair,
  [titleEn, titleHi]: Pair, [descEn, descHi]: Pair, docs: Item[], fields: Item[] = [],
): DigitalService {
  // These are assistance requests. Originals stay with the applicant.
  docs=docs.filter(([key])=>!['aadhaar-card','couple-aadhaar','linked-aadhaar','bank-passbook',
    'bank-cheque','dbt-bank','pan-card','witness-ids','pmjay-family','medical-proof'].includes(key));
  const documentRequirementsJson = JSON.stringify(docs.map(([key, labelEn, labelHi]) => ({
    docId: 'doc-' + key, labelEn, labelHi, required: false,
    instructionsEn:'Optional for initial guidance. Cover private numbers before uploading.',
    instructionsHi:'पहली सहायता के लिए वैकल्पिक। निजी नंबर ढककर ही फ़ाइल जोड़ें।',
    allowedFormats: ['pdf', 'jpg', 'png'], maxSizeKb: 500,
  })));
  const customFieldsJson = JSON.stringify(fields.map(([id, labelEn, labelHi]) => ({
    id, labelEn, labelHi, required: true, type: 'text',
  })));
  return {
    id: 'srv-' + slug, category, titleEn, titleHi, descEn, descHi, priceInr,
    estimatedTimeEn, estimatedTimeHi, documentRequirementsJson, customFieldsJson,
    requiredDocs: docs.length
      ? [1, 2].map(i => docs.map(d => d[i]).join(', ')).join('||')
      : 'No files needed||किसी फ़ाइल की ज़रूरत नहीं है',
    instructionsEn: 'Enter OTPs and sensitive details yourself on the official portal. Never send them on WhatsApp.',
    instructionsHi: 'ओटीपी और निजी जानकारी आधिकारिक पोर्टल पर खुद भरें। इन्हें WhatsApp पर न भेजें।',
    isActive: true, featured: false, updatedAt: '2026-12-19T00:00:00Z',
  };
}

export const biharServices: DigitalService[] = [
  service('bihar-character', certificates, 99, ['7–15 Working Days', '7–15 कार्यदिवस'],
    ['Bihar Character Certificate (Acharan Praman Patra)', 'बिहार आचरण प्रमाण पत्र (चरित्र प्रमाण पत्र)'],
    ['Get help applying through the official Bihar RTPS / Home Department portal.',
     'बिहार के आधिकारिक आरटीपीएस या गृह विभाग पोर्टल पर आवेदन में सहायता।'],
    [aadhaar, photo, ['address-proof', 'Current address proof', 'वर्तमान पते का प्रमाण']],
    [['witnesses', 'Details of 2 local witnesses', '2 स्थानीय गवाहों का विवरण']]),
  service('bihar-marriage', certificates, 99, ['15 Working Days', '15 कार्यदिवस'],
    ['Bihar Marriage Certificate', 'बिहार विवाह प्रमाण पत्र'],
    ['Prepare your marriage registration application with wedding and witness proofs.',
     'विवाह के प्रमाण और गवाहों के दस्तावेज़ों के साथ विवाह पंजीकरण का आवेदन तैयार कराएँ।'],
    [['couple-aadhaar', 'Aadhaar cards of bride and groom', 'वर और वधू के आधार कार्ड'],
     ['couple-photos', 'Passport-size photos of both', 'दोनों की पासपोर्ट आकार की फोटो'],
     ['wedding', 'Wedding proof or affidavit', 'विवाह का प्रमाण या शपथ पत्र'],
     ['witness-ids', 'IDs of 2 witnesses', '2 गवाहों के पहचान पत्र']]),
  service('disability-udid', certificates, 99, ['Depends on medical assessment', 'चिकित्सा जाँच पर निर्भर'],
    ['Disability Certificate & UDID Card', 'दिव्यांगता प्रमाण पत्र और यूडीआईडी कार्ड'],
    ['Get help with the UDID application. The medical authority decides eligibility.',
     'UDID आवेदन में सहायता लें। पात्रता का निर्णय चिकित्सा प्राधिकारी करते हैं।'],
    [['recent-photo','Photo taken within six months','छह महीने के अंदर की फोटो']],
    [['request','New certificate, renewal or update?','नया प्रमाण पत्र, नवीनीकरण या सुधार?']]),
  service('bihar-bhu-lagan', records, 49, quick,
    ['Online Bhu-Lagan (Zameen Rasid)', 'ऑनलाइन भू-लगान (ज़मीन की रसीद)'],
    ['Check land rent dues and get a receipt after payment. Confirm the total after checking your dues.',
     'बकाया भू-लगान जाँचें और भुगतान के बाद रसीद पाएँ। बकाया देखकर कुल राशि तय होगी।'], [], [...village, land]),
  service('bihar-jamabandi', records, 49, quick,
    ['Jamabandi / Khata-Khesra Print', 'जमाबंदी या खाता-खेसरा का प्रिंट'],
    ['Locate and print your Bihar land record by owner or plot details.',
     'रैयत या भूखंड के विवरण से बिहार का भूमि रिकॉर्ड खोजकर प्रिंट लें।'], [],
    [...village, ['raiyat', 'Raiyat name or khata/plot number', 'रैयत का नाम या खाता/प्लॉट नंबर']]),
  service('bihar-bhu-naksha', records, 60, halfHour,
    ['Bhu-Naksha (Village Land Map Print)', 'भू-नक्शा (गाँव के भूमि मानचित्र का प्रिंट)'],
    ['Find your plot on the village map and get a printed copy.',
     'गाँव के नक्शे में अपना भूखंड खोजें और उसकी प्रति प्रिंट कराएँ।'], [],
    [...village, ['plot', 'Plot or khesra number', 'प्लॉट या खेसरा नंबर']]),
  service('bihar-land-survey', records, 99, longer,
    ['Bihar Land Survey (DLRS) Form & Vanshavali Typing', 'बिहार भूमि सर्वेक्षण (DLRS) फ़ॉर्म और वंशावली टाइपिंग'],
    ['Prepare the land survey form and type the family tree from your records.',
     'अपने दस्तावेज़ों के आधार पर भूमि सर्वेक्षण फ़ॉर्म तैयार कराएँ और वंशावली टाइप कराएँ।'],
    [['khatiyan', 'Khatiyan or sale deed copy', 'खतियान या बिक्री विलेख की प्रति'], aadhaar],
    [['ancestry', 'Family tree with ancestor details', 'पूर्वजों समेत परिवार की वंशावली']]),
  service('bihar-bscc', education, 149, ['1–2 Hours (Filing)', '1–2 घंटे (आवेदन भरने में)'],
    ['Bihar Student Credit Card (BSCC – ₹4 Lakh Loan)', 'बिहार स्टूडेंट क्रेडिट कार्ड (BSCC – ₹4 लाख का ऋण)'],
    ['File your application for an education loan of up to ₹4 lakh. Approval depends on eligibility.',
     '₹4 लाख तक के शिक्षा ऋण के लिए आवेदन भरवाएँ। स्वीकृति पात्रता पर निर्भर है।'],
    [...school, ['admission-fees', 'Admission letter and fee structure', 'प्रवेश पत्र और शुल्क विवरण'], aadhaar, pan, bank, photo]),
  service('bihar-kyp-sha', education, 49, hour,
    ['Kushal Yuva Program (KYP) & Swayam Sahayata Bhatta (SHA)', 'कुशल युवा कार्यक्रम (KYP) और स्वयं सहायता भत्ता (SHA)'],
    ['Check eligibility and apply for skills training or the Bihar self-help allowance.',
     'कौशल प्रशिक्षण या बिहार स्वयं सहायता भत्ते की पात्रता जाँचें और आवेदन करें।'],
    [...school, ['residence-cert', 'Residence certificate', 'निवास प्रमाण पत्र'], aadhaar, bank, photo]),
  service('digilocker-apaar', education, 49, quick,
    ['DigiLocker & APAAR ID Setup', 'डिजिलॉकर और अपार आईडी बनवाएँ'],
    ['Set up DigiLocker and get help linking your APAAR student ID. Enter the OTP yourself.',
     'डिजिलॉकर खाता बनाने और अपार विद्यार्थी आईडी जोड़ने में सहायता लें। ओटीपी खुद भरें।'],
    [linked], [['request','DigiLocker or APAAR help?','डिजिलॉकर या अपार सहायता?']]),
  service('bihar-farmer-id', 'kisan_agriculture', 149, ['30–60 Mins (Enrolment)', '30–60 मिनट (नामांकन में)'],
    ['Bihar Farmer ID / Kisan Pehchaan Patra (AgriStack)', 'बिहार किसान पहचान पत्र (एग्रीस्टैक किसान आईडी)'],
    ['Enrol for a Bihar Farmer ID in AgriStack using your land details.',
     'जमीन के विवरण से एग्रीस्टैक में बिहार किसान आईडी के लिए नामांकन कराएँ।'], [linked], [land]),
  service('bihar-dbt-kisan', 'kisan_agriculture', 60, halfHour,
    ['DBT Agriculture Bihar Registration (13-Digit Kisan ID)', 'डीबीटी कृषि बिहार पंजीकरण (13 अंकों की किसान आईडी)'],
    ['Register on the Bihar agriculture DBT portal for a 13-digit farmer registration number.',
     '13 अंकों की किसान पंजीकरण संख्या के लिए बिहार कृषि विभाग के डीबीटी पोर्टल पर पंजीकरण कराएँ।'],
    [aadhaar, ['dbt-bank', 'DBT-linked bank passbook', 'डीबीटी से जुड़े बैंक खाते की पासबुक']],
    [['mobile', 'Active mobile number', 'चालू मोबाइल नंबर']]),
  service('pm-kisan', 'kisan_agriculture', 149, halfHour,
    ['PM-KISAN New Registration, e-KYC & Status Check', 'पीएम-किसान नया पंजीकरण, ई-केवाईसी और स्थिति की जाँच'],
    ['Register for PM-KISAN, complete e-KYC or check your status. Enter the mobile OTP yourself.',
     'पीएम-किसान में पंजीकरण कराएँ, ई-केवाईसी पूरी करें या स्थिति जाँचें। मोबाइल पर आया ओटीपी खुद भरें।'],
    [aadhaar, ['land-copy', 'Land khata-khesra copy', 'जमीन के खाता-खेसरा की प्रति'], bank]),
  service('passport-appointment', 'passport_utilities', 180, longer,
    ['New Passport Application / Reissue & Appointment', 'नया पासपोर्ट, दोबारा जारी कराने का आवेदन और अपॉइंटमेंट'],
    ['Fill out a new passport or reissue application and book an available appointment.',
     'नए पासपोर्ट या पासपोर्ट दोबारा जारी कराने का फ़ॉर्म भरवाएँ और उपलब्ध समय पर अपॉइंटमेंट लें।'],
    [aadhaar, pan, ['ecnr', 'Class 10 marksheet for ECNR', 'ईसीएनआर के लिए 10वीं की अंकतालिका'],
     ['birth-passport', 'Birth proof or old passport', 'जन्म का प्रमाण या पुराना पासपोर्ट']]),
  service('nbpdcl-electricity', 'passport_utilities', 60, ['30–60 Mins', '30–60 मिनट'],
    ['NBPDCL Bihar Electricity Bill, New Connection & Name Change', 'एनबीपीडीसीएल बिहार बिजली बिल, नया कनेक्शन और नाम परिवर्तन'],
    ['Check your NBPDCL bill or apply for a new connection or name change. Confirm the total against your bill or application.',
     'एनबीपीडीसीएल का बिल जाँचें या नए कनेक्शन या नाम परिवर्तन के लिए आवेदन करें। बिल या आवेदन देखकर कुल राशि तय होगी।'], [],
    [['request','Bill, new connection or name change?','बिल, नया कनेक्शन या नाम बदलना है?']]),
  service('travel-ticket', 'passport_utilities', 49, quick,
    ['Train, Bus & Flight Ticket Booking Assistance', 'ट्रेन, बस और हवाई टिकट बुकिंग में सहायता'],
    ['Get booking assistance for your route and travel date. Ask for the total for your journey.',
     'अपने मार्ग और यात्रा की तारीख के अनुसार टिकट बुक कराने में सहायता लें। यात्रा का कुल खर्च पहले पूछें।'], [],
    [['passenger', 'Passenger name', 'यात्री का नाम'], ['age', 'Age', 'उम्र'],
     ['travel_date', 'Travel date', 'यात्रा की तारीख'], ['route', 'Route details', 'यात्रा का मार्ग']]),
  service('epfo-pf', 'worker_welfare', 149, longer,
    ['EPFO / PF Withdrawal, KYC & UAN Activation', 'ईपीएफओ / पीएफ निकासी, केवाईसी और यूएएन सक्रिय करना'],
    ['Get help with a PF claim, KYC update or UAN activation on the EPFO portal.',
     'ईपीएफओ पोर्टल पर पीएफ निकासी का दावा करने, केवाईसी अपडेट करने या यूएएन सक्रिय करने में मदद लें।'],
    [linked, pan, ['bank-cheque', 'Bank passbook or cancelled cheque', 'बैंक पासबुक या रद्द किया हुआ चेक']],
    [['request','PF claim, KYC or UAN help?','पीएफ दावा, KYC या UAN सहायता?']]),
  service('ayushman-pmjay', 'worker_welfare', 49, short,
    ['Ayushman Bharat Card (PM-JAY) Check & Download', 'आयुष्मान भारत कार्ड (पीएम-जय) की जाँच और डाउनलोड'],
    ['Check eligibility and download your available Ayushman card. Enter the mobile OTP yourself.',
     'पात्रता जाँचें और उपलब्ध आयुष्मान कार्ड डाउनलोड करें। मोबाइल पर आया ओटीपी खुद भरें।'],
    [], [['request','Eligibility or download help?','पात्रता या डाउनलोड सहायता?']]),
  service('e-shram', 'worker_welfare', 0, short,
    ['e-Shram Card Registration & Update', 'ई-श्रम कार्ड पंजीकरण और अपडेट'],
    ['Register or update your details for free on the official e-Shram portal.',
     'आधिकारिक ई-श्रम पोर्टल पर निःशुल्क पंजीकरण या अपडेट करें।'],
    [linked, bank], [['occupation', 'Occupation details', 'पेशे का विवरण']]),
  service('udyam-msme', 'business_growth', 0, hour,
    ['Udyam (MSME) Registration', 'उद्यम (एमएसएमई) पंजीकरण'],
    ['Register your business for free on the official Udyam portal.',
     'आधिकारिक उद्यम पोर्टल पर अपने व्यवसाय का निःशुल्क पंजीकरण करें।'],
    [], [['request','What guidance do you need?','आपको किस बात में सहायता चाहिए?']]),
  service('google-business-profile', 'business_growth', 499, ['1–2 Days', '1–2 दिन'],
    ['Google Business Profile (Google Maps) Shop Setup', 'गूगल बिज़नेस प्रोफ़ाइल (गूगल मैप्स) पर दुकान जोड़ें'],
    ['Set up your shop profile with photos and opening hours. Google handles verification separately.',
     'फोटो और खुलने के समय के साथ दुकान की प्रोफ़ाइल बनवाएँ। सत्यापन की प्रक्रिया गूगल अलग से पूरी करता है।'],
    [['shop-photos', '3–5 clear shop photos', 'दुकान की 3–5 साफ़ तस्वीरें']],
    [shop, ['address', 'Address', 'पता'], ['phone', 'Phone number', 'फ़ोन नंबर'], ['timings', 'Opening hours', 'खुलने और बंद होने का समय']]),
  service('shop-design', 'business_growth', 250, ['Same Day', 'उसी दिन'],
    ['Visiting Card, Shop Flex Banner & Digital Rate Card Design', 'विज़िटिंग कार्ड, दुकान का फ़्लेक्स बैनर और डिजिटल रेट कार्ड डिज़ाइन'],
    ['Get a card, banner or price list designed with your shop branding and contact details.',
     'दुकान के नाम, लोगो और संपर्क विवरण के साथ कार्ड, बैनर या मूल्य सूची डिज़ाइन कराएँ।'],
    [['shop-logo', 'Logo or photos', 'लोगो या तस्वीरें']],
    [shop, ['products', 'List of services or products', 'सेवाओं या उत्पादों की सूची'], ['contact', 'Contact details', 'संपर्क विवरण']]),
];

// Supplement the initial snapshot only. The live catalogue owns checkout and availability.
export function withBiharServices(rows: DigitalService[]) {
  const ids = new Set(rows.map(row => row.id));
  return [...rows, ...biharServices.filter(row => !ids.has(row.id))];
}
