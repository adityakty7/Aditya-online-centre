import type { DigitalService } from '../types';
import { normalizeServiceId } from './rules';

const serviceArt: Record<string, string> = {
  'srv-disability-udid': 'certificate',
  'srv-ayushman-pmjay': 'pension',
  'srv-bihar-land-lpc': 'land',
  'srv-nbpdcl-electricity': 'household',
  'srv-digilocker-apaar': 'digital',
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
  kisan_agriculture: 'land', passport_utilities: 'passport',
  worker_welfare: 'pension', business_growth: 'business',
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
  const id = normalizeServiceId(service.id);
  const name = serviceArt[id] ??
    (id.startsWith('srv-bihar-') && id.endsWith('-certificate') ? 'certificate' : undefined) ??
    (title.includes('document ready pack') ? 'pdf-photo' :
      /epfo|pramaan/.test(title) ? 'pension' :
      /\brti\b|grievance/.test(title) ? 'typing' :
      title.includes('passport') ? 'passport' :
      categoryArt[service.category] ?? 'certificate');
  return {
    cover: '/assets/services/' + name + '-cover.webp',
    icon: '/assets/services/' + (iconFamilies[name] ?? name) + '-icon.webp',
  };
}

// Initial order based on expected everyday demand. Keep category placement
// separate from the relative order of services within each category.
export const catalogueCategoryPriority = [
  'pdf_tools', 'bihar_certificates_ration', 'govt_job_assistance',
  'resume_biodata', 'scholarship_admission', 'voter_id', 'pan',
  'other_online_forms', 'digital_documents_epfo', 'letters_formatting',
  'driving_licence_vehicle_rc', 'bihar_land_records', 'aadhaar', 'passport_pcc',
  'pension_health_benefits', 'travel_quotes', 'small_business_public_requests',
];

const priorityIds = [
  'srv-pdf-resize-merge',
  'srv-bihar-income-certificate', 'srv-bihar-residence-certificate', 'srv-bihar-caste-certificate',
  'srv-bihar-ration-new', 'srv-bihar-ration-member-update', 'srv-bihar-ration-correction',
  'srv-bihar-ews-certificate', 'srv-bihar-ncl-certificate',
  'srv-govt-job-form', 'srv-admission-counselling', 'srv-application-correction',
  'srv-modern-resume', 'srv-marriage-biodata',
  'srv-scholarship-admission', 'srv-scholarship-fresh-renewal', 'srv-scholarship-correction-status',
  'srv-voter-registration-form6', 'srv-voter-address-form8', 'srv-voter-correction-form8',
  'srv-pan-new-provider', 'srv-pan-correction-reprint',
  'srv-citizen-form-support', 'srv-aadhaar-pan-update',
  'srv-document-ready-pack', 'srv-hindi-english-typing',
  'srv-learner-licence', 'srv-dl-renewal', 'srv-dl-address-change',
  'srv-dl-duplicate', 'srv-vehicle-rc-address-change', 'srv-vehicle-rc-duplicate',
  'srv-bihar-land-mutation-application', 'srv-bihar-land-lpc', 'srv-bihar-land-parimarjan',
  'srv-fssai-new', 'srv-fssai-renewal', 'srv-cpgrams-grievance',
  'srv-central-rti-drafting', 'srv-central-rti-first-appeal',
];

export function orderCatalogServices(services: DigitalService[]) {
  function priority(service: DigitalService) {
    if(service.appearanceConfigJson){
      try{const position=JSON.parse(service.appearanceConfigJson).catalogPosition
        if(Number.isSafeInteger(position)&&position>=0)return position-100000
      }catch{}
    }
    const rank = priorityIds.indexOf(normalizeServiceId(service.id));
    return rank === -1 ? priorityIds.length + Number(!service.featured) : rank;
  }
  const ranks=new Map(services.map(s=>[s.id,priority(s)]));
  return [...services].sort((a,b)=>ranks.get(a.id)!-ranks.get(b.id)!);
}

// Preserve the card layout if a lazy cover cannot be fetched.
export function fallbackCover({ currentTarget: image }: { currentTarget: HTMLImageElement }) {
  const fallback = '/assets/services/typing-icon.webp';
  if (image.getAttribute('src') === fallback) {
    image.style.display = 'none';
    return;
  }
  image.removeAttribute('srcset');
  image.src = fallback;
  image.style.objectFit = 'contain';
}
