import type { DigitalService } from '../types';

// Listed together because customers compare these options or use them for the same task.
// Earlier groups have priority. They are suggestions, never document requirements.
const groups = [
  'bihar-caste-certificate bihar-income-certificate bihar-residence-certificate bihar-ncl-certificate bihar-ews-certificate',
  'bihar-ncl-certificate bihar-caste-certificate bihar-income-certificate bihar-residence-certificate',
  'bihar-character bihar-residence-certificate govt-job-form document-ready-pack',
  'citizen-form-support bihar-income-certificate bihar-caste-certificate bihar-residence-certificate',
  'bihar-ration-new bihar-ration-member-update bihar-ration-correction bihar-residence-certificate',
  'bihar-marriage bihar-ration-member-update bihar-residence-certificate aadhaar-pan-update',
  'disability-udid bihar-residence-certificate document-ready-pack scholarship-fresh-renewal',
  'ayushman-pmjay bihar-ration-correction bihar-ration-member-update document-ready-pack',
  'bihar-bhu-lagan bihar-jamabandi bihar-land-parimarjan bihar-land-lpc',
  'bihar-land-mutation-application bihar-jamabandi bihar-land-parimarjan bihar-bhu-lagan',
  'bihar-land-survey bihar-bhu-naksha bihar-jamabandi bihar-land-lpc',
  'bihar-farmer-id bihar-dbt-kisan pm-kisan bihar-jamabandi',
  'pan-new-provider pan-correction-reprint aadhaar-pan-update document-ready-pack',
  'voter-registration-form6 voter-address-form8 voter-correction-form8 bihar-residence-certificate',
  'dl-renewal dl-duplicate dl-address-change learner-licence',
  'vehicle-rc-address-change vehicle-rc-duplicate dl-address-change',
  'passport-appointment document-ready-pack pdf-resize-merge',
  'travel-ticket passport-appointment',
  'nbpdcl-electricity bihar-residence-certificate document-ready-pack',
  'scholarship-fresh-renewal scholarship-correction-status scholarship-admission bihar-income-certificate digilocker-apaar',
  'admission-counselling scholarship-admission bihar-bscc digilocker-apaar',
  'bihar-kyp-sha modern-resume govt-job-form',
  'application-correction govt-job-form pdf-resize-merge document-ready-pack',
  'modern-resume hindi-english-typing govt-job-form pdf-resize-merge',
  'marriage-biodata hindi-english-typing pdf-resize-merge',
  'pdf-resize-merge document-ready-pack hindi-english-typing',
  'central-rti-drafting central-rti-first-appeal cpgrams-grievance hindi-english-typing',
  'epfo-pf e-shram aadhaar-pan-update',
  'fssai-new fssai-renewal udyam-msme',
  'google-business-profile shop-design udyam-msme',
].map(row => row.split(' ').map(slug => 'srv-' + slug));

export function relatedServices(current: DigitalService, catalogue: DigitalService[]) {
  const available = new Map(catalogue.filter(s => s.isActive && s.id !== current.id).map(s => [s.id, s]));
  const result: DigitalService[] = [];
  const matches = groups.filter(group => group.includes(current.id));
  // Keep unknown, newly added services useful without mixing unrelated categories.
  const candidates = matches.length ? matches.flat() :
    catalogue.filter(s => s.category === current.category).map(s => s.id).sort();
  for (const id of candidates) {
    const service = available.get(id);
    if (!service) continue;
    result.push(service);
    available.delete(id);
    if (result.length === 4) break;
  }
  return result;
}
