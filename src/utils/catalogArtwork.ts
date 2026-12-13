import type { DigitalService } from '../types';
import { normalizeServiceId } from './rules';

const serviceArt: Record<string, string> = {
  'srv-govt-job-form': 'exam',
  'srv-scholarship-admission': 'scholarship',
  'srv-modern-resume': 'resume',
  'srv-marriage-biodata': 'biodata',
  'srv-hindi-english-typing': 'typing',
  'srv-pdf-resize-merge': 'pdf-photo',
  'srv-citizen-form-support': 'certificate',
  'srv-aadhaar-pan-update': 'identity',
};

const categoryArt: Record<string, string> = {
  govt_job_assistance: 'exam', scholarship_admission: 'scholarship',
  bihar_certificates_ration: 'household', other_online_forms: 'certificate',
  resume_biodata: 'resume', pdf_tools: 'pdf-photo', letters_formatting: 'typing',
  voter_id: 'voter', aadhaar: 'identity', pan: 'identity', passport_pcc: 'passport',
  bihar_land_records: 'land', driving_licence_vehicle_rc: 'vehicle',
  digital_documents_epfo: 'digital', pension_health_benefits: 'pension',
  small_business_public_requests: 'business', travel_quotes: 'passport',
};
const iconFamilies: Record<string, string> = {
  voter: 'identity', land: 'certificate', vehicle: 'identity', business: 'certificate',
  passport: 'identity', household: 'certificate', digital: 'pdf-photo', pension: 'certificate',
};
export function artworkForService(service: Pick<DigitalService, 'id' | 'category' | 'titleEn'>) {
  const title = service.titleEn.toLowerCase();
  const name = serviceArt[normalizeServiceId(service.id)] ??
    (title.includes('document ready pack') ? 'pdf-photo' :
      /epfo|pramaan/.test(title) ? 'pension' :
      /rti|grievance/.test(title) ? 'typing' :
      title.includes('passport') ? 'passport' :
      categoryArt[service.category] ?? 'certificate');
  return {
    cover: '/assets/services/' + name + '-cover.webp',
    icon: '/assets/services/' + (iconFamilies[name] ?? name) + '-icon.webp',
  };
}

export const catalogueCategoryPriority = [
  'govt_job_assistance', 'scholarship_admission', 'bihar_certificates_ration',
  'voter_id', 'other_online_forms', 'bihar_land_records', 'driving_licence_vehicle_rc',
  'resume_biodata', 'pdf_tools', 'pan', 'aadhaar', 'passport_pcc',
  'digital_documents_epfo', 'pension_health_benefits', 'small_business_public_requests',
  'letters_formatting', 'travel_quotes',
];

// Prioritize deadline-driven forms and frequent document services.
const priorityIds = [
  'srv-govt-job-form',
  'srv-scholarship-admission',
  'srv-citizen-form-support',
  'srv-modern-resume',
  'srv-pdf-resize-merge',
  'srv-marriage-biodata',
  'srv-aadhaar-pan-update',
  'srv-hindi-english-typing',
];

export function orderCatalogServices(services: DigitalService[]) {
  function priority(service: DigitalService) {
    const rank = priorityIds.indexOf(normalizeServiceId(service.id));
    return rank === -1 ? priorityIds.length + Number(!service.featured) : rank;
  }
  return [...services].sort((a, b) => priority(a) - priority(b));
}
