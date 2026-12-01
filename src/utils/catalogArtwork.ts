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

// Move deadline-sensitive applications to the front of the featured slots.
// Other services keep their original positions, including after filtering.
const priorityIds = ['srv-govt-job-form', 'srv-scholarship-admission'];
export function orderCatalogServices(services: DigitalService[]) {
  const featured = services.filter(service => service.featured);
  const priority = (service: DigitalService) => {
    const rank = priorityIds.indexOf(normalizeServiceId(service.id));
    return rank === -1 ? priorityIds.length : rank;
  };
  featured.sort((a, b) => priority(a) - priority(b));
  let index = 0;
  return services.map(service => service.featured ? featured[index++] : service);
}
