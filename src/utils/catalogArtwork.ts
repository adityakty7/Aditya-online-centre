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

export function artworkForService(id: string) {
  const name = serviceArt[normalizeServiceId(id)];
  return typeof name === 'string' ? '/assets/services/' + name : undefined;
}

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
