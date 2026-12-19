import { normalizeServiceId } from '../utils/rules';

// Each row follows the four columns of its sheet, left to right.
// A stable ID keeps the same artwork across languages, filters and sort orders.
const sheets = {
  'catalog-icons': [
    'srv-bihar-income-certificate', 'srv-bihar-residence-certificate', 'srv-bihar-caste-certificate', 'srv-bihar-ews-certificate',
    'srv-bihar-ncl-certificate', 'srv-bihar-land-lpc', 'birth-certificate', 'death-certificate',
    'srv-pan-new-provider', 'srv-pan-correction-reprint', 'srv-voter-registration-form6', 'srv-dl-renewal',
    'srv-citizen-form-support', 'srv-scholarship-fresh-renewal', 'srv-bihar-ration-member-update', 'srv-learner-licence',
  ],
  'catalog-bihar': [
    'srv-aadhaar-pan-update', 'srv-admission-counselling', 'srv-application-correction', 'srv-ayushman-pmjay',
    'srv-bihar-bhu-lagan', 'srv-bihar-bhu-naksha', 'srv-bihar-bscc', 'srv-bihar-character',
    'srv-bihar-dbt-kisan', 'srv-bihar-farmer-id', 'srv-bihar-jamabandi', 'srv-bihar-kyp-sha',
    'srv-bihar-land-mutation-application', 'srv-bihar-land-parimarjan', 'srv-bihar-land-survey', 'srv-bihar-marriage',
  ],
  'catalog-public': [
    'srv-bihar-ration-correction', 'srv-bihar-ration-new', 'srv-central-rti-drafting', 'srv-central-rti-first-appeal',
    'srv-cpgrams-grievance', 'srv-digilocker-apaar', 'srv-disability-udid', 'srv-dl-address-change',
    'srv-dl-duplicate', 'srv-document-ready-pack', 'srv-e-shram', 'srv-epfo-pf',
    'srv-fssai-new', 'srv-fssai-renewal', 'srv-google-business-profile', 'srv-govt-job-form',
  ],
  'catalog-digital': [
    'srv-hindi-english-typing', 'srv-marriage-biodata', 'srv-modern-resume', 'srv-nbpdcl-electricity',
    'srv-passport-appointment', 'srv-pdf-resize-merge', 'srv-pm-kisan', 'srv-scholarship-admission',
    'srv-scholarship-correction-status', 'srv-shop-design', 'srv-travel-ticket', 'srv-udyam-msme',
    'srv-vehicle-rc-address-change', 'srv-vehicle-rc-duplicate', 'srv-voter-address-form8', 'srv-voter-correction-form8',
  ],
};

const tiles = new Map<string, { sheet: string; index: number }>();
for (const [sheet, ids] of Object.entries(sheets)) {
  ids.forEach((id, index) => tiles.set(id, { sheet, index }));
}

// Slightly inset each square to keep neighbouring tiles out at fractional widths.
const offset = (n: number) => (2 + n * 100) / 304 * 100 + '%';

export function catalogIcon(id: string, size?: number) {
  const tile = tiles.get(normalizeServiceId(id));
  if (!tile) return null;
  const { sheet, index } = tile;
  return <span aria-hidden="true" className="catalog-icon" style={{
    width: size,
    backgroundImage: `url(/assets/paper-studio/${sheet}.webp)`,
    backgroundPosition: offset(index % 4) + ' ' + offset(Math.floor(index / 4)),
  }}/>;
}
