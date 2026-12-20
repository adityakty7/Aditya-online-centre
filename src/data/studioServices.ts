import type { DigitalService } from '../types';
import { normalizeServiceId } from '../utils/rules';

export const certificateKey = 'bihar_certificates_ration';

// Group legacy records for browsing only. Orders still use the original Firestore service.
export function browseCategory(service: DigitalService) {
  const id = normalizeServiceId(service.id);
  if (id === 'srv-aadhaar-pan-update') return 'aadhaar';
  if (id.startsWith('srv-bihar-ration-')) return 'ration_card';
  if (id === 'srv-citizen-form-support' || id === 'srv-bihar-land-lpc') return certificateKey;
  if(id.startsWith('srv-fssai-'))return 'business_registration';
  return service.category;
}

export const browseLabels = [
  { key: 'voter_id', labelEn: 'Voter ID Services', labelHi: 'वोटर आईडी सेवाएँ' },
  { key: 'pan', labelEn: 'PAN Card Services', labelHi: 'पैन कार्ड सेवाएँ' },
  { key: 'driving_licence_vehicle_rc', labelEn: 'Driving Licence & Vehicle RC', labelHi: 'ड्राइविंग लाइसेंस और वाहन RC' },
  { key: 'passport_pcc', labelEn: 'Passport & PCC', labelHi: 'पासपोर्ट और PCC' },
  { key: 'pension_health_benefits', labelEn: 'Pension & Health Benefits', labelHi: 'पेंशन और स्वास्थ्य लाभ' },
  { key: 'bihar_land_records', labelEn: 'Bihar Land Records', labelHi: 'बिहार भूमि अभिलेख' },
  { key:'business_registration',labelEn:'Food business registration',labelHi:'खाद्य व्यवसाय पंजीकरण' },
  { key:'small_business_public_requests',labelEn:'RTI & public grievances',labelHi:'सूचना अधिकार और शिकायत' },
  { key:'digital_documents_epfo', labelEn:'Document preparation',labelHi:'दस्तावेज़ की तैयारी' },
  { key: 'ecommerce', labelEn: 'Online stores', labelHi: 'ऑनलाइन स्टोर' },
  { key: 'software', labelEn: 'Custom software', labelHi: 'कस्टम सॉफ़्टवेयर' },
  { key: 'aadhaar', labelEn: 'Aadhaar Card', labelHi: 'आधार कार्ड' },
  { key: certificateKey, labelEn: 'Bihar Certificates', labelHi: 'बिहार प्रमाणपत्र' },
  { key: 'ration_card', labelEn: 'Bihar Ration Card', labelHi: 'बिहार राशन कार्ड' },
  { key: 'website_development', labelEn: 'Website Development', labelHi: 'वेबसाइट डेवलपमेंट' },
  { key: 'app_development', labelEn: 'App Development', labelHi: 'ऐप डेवलपमेंट' },
];

export interface Enquiry {
  id: string;
  category: string;
  title: [string, string];
  description: [string, string];
  startingPrice?: number;
  artworkPosition?: string;
  keywords: string;
}

export const enquiries: Enquiry[] = [
  {
    id: 'ecommerce', category: 'ecommerce',
    title: ['Online store', 'ऑनलाइन स्टोर'],
    description: [
      'A product catalogue, shopping cart and checkout. Tell us how many products you sell and where you ship. Hosting and payment provider fees are separate.',
      'प्रोडक्ट कैटलॉग, कार्ट और चेकआउट। उत्पादों की संख्या और डिलीवरी क्षेत्र बताएँ। होस्टिंग और भुगतान प्रदाता का शुल्क अलग है।',
    ],
    startingPrice: 19999, artworkPosition: '0 100%', keywords: 'ecommerce e-commerce shop website दुकान वेबसाइट',
  },
  {
    id: 'software', category: 'software',
    title: ['Custom software', 'कस्टम सॉफ़्टवेयर'],
    description: [
      'Discuss billing, stock management or a custom workflow. Tell us about your team, devices and the task you want to simplify.',
      'बिलिंग, स्टॉक या अपनी ज़रूरत के सॉफ़्टवेयर के लिए टीम, डिवाइस और काम की जानकारी दें।',
    ],
    artworkPosition: '100% 100%', keywords: 'business billing inventory software development बिलिंग',
  },
  {
    id: 'birth-certificate', category: certificateKey,
    title: ['Bihar birth certificate', 'बिहार जन्म प्रमाणपत्र'],
    description: [
      'Get help with registration or a copy. Tell us the district and whether the birth is already registered.',
      'पंजीकरण या प्रमाणपत्र की प्रति के लिए ज़िला और जन्म पंजीकरण की स्थिति बताएँ।',
    ],
    keywords: 'born janam janm जन्म प्रमाण पत्र',
  },
  {
    id: 'death-certificate', category: certificateKey,
    title: ['Bihar death certificate', 'बिहार मृत्यु प्रमाणपत्र'],
    description: [
      'Get help with registration or a copy. Tell us the district and whether the death is already registered.',
      'पंजीकरण या प्रमाणपत्र की प्रति के लिए ज़िला और मृत्यु पंजीकरण की स्थिति बताएँ।',
    ],
    keywords: 'mrityu मृत्यु प्रमाण पत्र',
  },
  {
    id: 'website', category: 'website_development',
    title: ['Business website', 'बिज़नेस वेबसाइट'],
    description: [
      'A mobile-friendly website with up to five pages, a contact form and WhatsApp. Share your business type, pages and launch date. Domain, hosting and online stores are quoted separately.',
      'पाँच पेज तक की मोबाइल फ़्रेंडली वेबसाइट, संपर्क फ़ॉर्म और WhatsApp। अपना व्यवसाय, पेज और लॉन्च की तारीख बताएँ। डोमेन, होस्टिंग और ऑनलाइन स्टोर का शुल्क अलग है।',
    ],
    startingPrice: 9999, artworkPosition: '0 100%', keywords: 'web design development portfolio site वेबसाइट डेवलपमेंट',
  },
  {
    id: 'app', category: 'app_development',
    title: ['Custom mobile app', 'कस्टम मोबाइल ऐप'],
    description: [
      'A starter app for one mobile platform with up to five screens. Share the platform, main features and deadline. Backend, payments and store publishing are quoted separately.',
      'एक मोबाइल प्लेटफ़ॉर्म के लिए पाँच स्क्रीन तक का ऐप। प्लेटफ़ॉर्म, मुख्य फीचर और समय सीमा बताएँ। बैकएंड, पेमेंट और स्टोर पर प्रकाशन का शुल्क अलग है।',
    ],
    startingPrice: 29999, artworkPosition: '100% 100%', keywords: 'app development android ios ऐप डेवलपमेंट',
  },
];

const formCategories = new Set([
  'govt_job_assistance', 'scholarship_admission', 'other_online_forms', certificateKey, 'ration_card',
  'voter_id', 'aadhaar', 'pan', 'passport_pcc', 'bihar_land_records', 'driving_licence_vehicle_rc',
  'pension_health_benefits', 'small_business_public_requests', 'business_registration',
  'kisan_agriculture', 'worker_welfare', 'passport_utilities',
]);

export function isOnlineForm(service: DigitalService) {
  // Printing, ticket bookings and marketing share categories with application services.
  if (['srv-travel-ticket', 'srv-bihar-bhu-naksha', 'srv-bihar-jamabandi'].includes(service.id)) return false;
  return service.id === 'srv-udyam-msme' || formCategories.has(browseCategory(service));
}

export function catalogueCounts(services: DigitalService[]) {
  const active = services.filter(s => s.isActive);
  const categories = new Set([...active.map(browseCategory), ...enquiries.map(q => q.category)]);
  return { services: active.length, enquiries: enquiries.length, categories: categories.size };
}

export function startingFee(price: number, en: boolean) {
  const fee = '₹' + price.toLocaleString('en-IN');
  return en ? 'From ' + fee : fee + ' से';
}
