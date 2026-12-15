import { normalizeServiceId } from '../utils/rules';

const tiles: Record<string, number> = {
  'srv-bihar-income-certificate': 0,
  'srv-bihar-residence-certificate': 1,
  'srv-bihar-caste-certificate': 2,
  'srv-bihar-ews-certificate': 3,
  'srv-bihar-ncl-certificate': 4,
  'srv-bihar-land-lpc': 5,
  'birth-certificate': 6,
  'death-certificate': 7,
  'srv-pan-new-provider': 8,
  'srv-pan-correction-reprint': 9,
  'srv-voter-registration-form6': 10,
  'srv-dl-renewal': 11,
  'srv-citizen-form-support': 12,
  'srv-scholarship-fresh-renewal': 13,
  'srv-bihar-ration-member-update': 14,
  'srv-learner-licence': 15,
  'srv-voter-address-form8': 1,
  'srv-voter-correction-form8': 9,
  'srv-scholarship-correction-status': 4,
  'srv-dl-address-change': 1,
  'srv-dl-duplicate': 8,
  'srv-vehicle-rc-address-change': 5,
  'srv-vehicle-rc-duplicate': 12,
  'srv-aadhaar-pan-update': 9,
  'srv-bihar-ration-correction': 4,
};

export function catalogIcon(id: string) {
  const tile = tiles[normalizeServiceId(id)];
  if (tile === undefined) return null;
  const offset = (n: number) => (1 + n * 100) / 302 * 100 + '%';
  return <span aria-hidden="true" className="catalog-icon" style={{
    backgroundPosition: offset(tile % 4) + ' ' + offset(Math.floor(tile / 4)),
  }}/>;
}
