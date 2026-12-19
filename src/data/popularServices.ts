import { certificateKey } from './studioServices';

type Copy = [english: string, hindi: string];

export interface PopularService {
  key: string;
  categories: string[];
  label: Copy;
  title: Copy;
  price: number;
  meta: Copy;
  timing?: Copy;
  badge?: Copy;
  color: string;
  image: string;
  alt: Copy;
}

const mostBooked: Copy = ['Most Booked', 'सबसे ज़्यादा बुक'];

// The advertised fee is for the featured work, not the minimum for every
// related task (such as a status check or a correction) in the directory.
export const popularServices: PopularService[] = [
  {
    key: certificateKey, categories: [certificateKey],
    label: ['Certificates', 'प्रमाण पत्र'],
    title: ['Bihar Certificates (Caste, Income, Residence & Character)', 'बिहार प्रमाण पत्र (जाति, आय, निवास एवं आचरण)'],
    color: '#9c0804', price: 60, meta: ['RTPS Official Filing', 'आधिकारिक RTPS पोर्टल पर आवेदन'],
    timing: ['Character certificate · 7–15 working days', 'आचरण प्रमाण पत्र · 7–15 कार्यदिवस'],
    badge: mostBooked, image: 'popular-bihar-certificates.webp',
    alt: ['Bihar RTPS certificate with a wax seal, brass stamp and verification mark',
      'मोम की सील, पीतल की मुहर और सत्यापन चिह्न वाला बिहार आरटीपीएस प्रमाण पत्र'],
  },
  {
    key: 'jobs_and_scholarships', categories: ['govt_job_assistance', 'scholarship_admission'],
    label: ['Forms', 'फॉर्म'],
    title: ['Job, Exam & Scholarship Forms (Bihar Board, SSC, BSCC)', 'नौकरी, परीक्षा एवं छात्रवृत्ति फॉर्म'],
    color: '#06277e', price: 80, meta: ['Zero-Error Filing', 'त्रुटिरहित आवेदन'],
    timing: ['BSCC filing · 1–2 hours', 'बीएससीसी आवेदन · 1–2 घंटे'],
    badge: mostBooked, image: 'popular-exam-scholarship.webp',
    alt: ['Graduation cap, exam form, pen and scholarship ribbon for Bihar students',
      'बिहार के विद्यार्थियों के लिए परीक्षा फॉर्म, पेन, स्नातक टोपी और छात्रवृत्ति का रिबन'],
  },
  {
    key: 'kisan_agriculture', categories: ['kisan_agriculture'],
    label: ['Agriculture', 'कृषि'],
    title: ['Bihar Farmer ID & PM-KISAN (AgriStack / DBT)', 'बिहार फार्मर आईडी एवं पीएम-किसान (एग्रीस्टैक)'],
    color: '#51123f', price: 60, meta: ['30–60 Mins', '30–60 मिनट'],
    badge: ['New', 'नया'], image: 'popular-farmer-agristack.webp',
    alt: ['Bihar AgriStack farmer ID with wheat, a seedling and a tractor coin for PM-KISAN',
      'गेहूँ की बालियों, पौधे और ट्रैक्टर वाले सिक्के के साथ बिहार एग्रीस्टैक किसान पहचान पत्र'],
  },
  {
    key: 'identity_cards', categories: ['pan', 'voter_id', 'aadhaar'],
    label: ['Identity', 'पहचान पत्र'],
    title: ['PAN Card, Voter ID & Aadhaar Assistance', 'पैन कार्ड, वोटर आईडी एवं आधार सेवाएँ'],
    color: '#84450b', price: 60, meta: ['Quick Processing', 'तेज़ प्रक्रिया'],
    timing: ['Aadhaar assistance · 2–4 hours', 'आधार सहायता · 2–4 घंटे'],
    image: 'popular-id-cards.webp',
    alt: ['PAN, voter ID and Aadhaar cards with a fingerprint verification shield',
      'फिंगरप्रिंट सत्यापन चिह्न के साथ पैन, वोटर आईडी और आधार कार्ड'],
  },
  {
    key: 'bihar_land_records', categories: ['bihar_land_records'],
    label: ['Land records', 'भूमि रिकॉर्ड'],
    title: ['Bihar Land Records (Bhu-Lagan, Mutation & Parimarjan)', 'बिहार भूमि रिकॉर्ड (भू-लगान, दाखिल-खारिज व परिमार्जन)'],
    color: '#68071a', price: 50, meta: ['Official Portal Help', 'आधिकारिक पोर्टल पर सहायता'],
    timing: ['Bhu-Lagan · 15–30 mins', 'भू-लगान · 15–30 मिनट'],
    image: 'popular-land-records.webp',
    alt: ['Bihar village land map with a location pin, house and land ledger',
      'घर, लोकेशन पिन और भूमि रजिस्टर के साथ बिहार के गाँव का भू-नक्शा'],
  },
  {
    key: 'passport_licence_pf', categories: ['passport_utilities', 'driving_licence_vehicle_rc', 'worker_welfare'],
    label: ['Passport, licence & PF', 'पासपोर्ट, लाइसेंस और पीएफ'],
    title: ['Passport, Driving Licence & PF Withdrawal', 'पासपोर्ट, ड्राइविंग लाइसेंस एवं पीएफ निकासी'],
    color: '#00585a', price: 80, meta: ['Guided Filing', 'आवेदन भरने में सहायता'],
    timing: ['Passport or PF filing · 1–2 hours', 'पासपोर्ट या पीएफ आवेदन · 1–2 घंटे'],
    image: 'popular-passport-dl-pf.webp',
    alt: ['Passport, airplane, driving licence and savings wallet for PF withdrawal assistance',
      'पासपोर्ट, हवाई जहाज़, ड्राइविंग लाइसेंस और पीएफ निकासी के लिए बचत का बटुआ'],
  },
  {
    key: 'resume_documents', categories: ['resume_biodata', 'digital_documents_epfo'],
    label: ['Documents', 'दस्तावेज़'],
    title: ['Resume, Marriage Biodata & Document Ready Pack', 'प्रोफेशनल रिज़्यूमे, बायोडाटा एवं डॉक्यूमेंट पैक'],
    color: '#30125b', price: 40, meta: ['15–30 Mins', '15–30 मिनट'],
    timing: ['Document Ready Pack only', 'केवल डॉक्यूमेंट पैक के लिए'],
    badge: ['Fast Delivery', 'तेज़ डिलीवरी'], image: 'popular-resume-biodata.webp',
    alt: ['Professional résumé with a clipped passport photo and a marriage biodata folder',
      'पासपोर्ट फोटो लगा प्रोफेशनल रिज़्यूमे और विवाह बायोडाटा का फ़ोल्डर'],
  },
  {
    key: 'business_web_apps', categories: ['business_growth', 'website_development', 'app_development'],
    label: ['Digital growth', 'डिजिटल ग्रोथ'],
    title: ['Business Websites, Google Maps & Custom Apps', 'बिज़नेस वेबसाइट, गूगल मैप्स एवं कस्टम ऐप्स'],
    color: '#014352', price: 499, meta: ['Digital Growth Studio', 'डिजिटल ग्रोथ स्टूडियो'],
    timing: ['Google Maps setup · 1–2 days', 'गूगल मैप्स सेटअप · 1–2 दिन'],
    badge: ['Pro', 'प्रो'], image: 'popular-web-apps-growth.webp',
    alt: ['Business website dashboard, mobile app and Google Maps shop pin for local businesses in Kateya',
      'कटेया के स्थानीय कारोबार के लिए वेबसाइट डैशबोर्ड, मोबाइल ऐप और गूगल मैप्स पर दुकान की पिन'],
  },
];

export const popularGroups = new Map(
  popularServices.filter(item => item.categories.length > 1).map(item => [item.key, item]),
);
