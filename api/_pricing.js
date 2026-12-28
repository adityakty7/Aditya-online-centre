// Only customer totals and eligibility options belong in the public catalogue.
// A standard total applies only when the portal requests no payment.
/** @type {Record<string, {total?: number, previous?: number, standard?: boolean, quote?: boolean, portal?: string, choices?: [string, string, number][]}>} */
export const rates = {
  'srv-bihar-income-certificate': {"previous": 60, "total": 49, "standard": true},
  'srv-bihar-caste-certificate': {"previous": 60, "total": 49, "standard": true},
  'srv-bihar-residence-certificate': {"previous": 60, "total": 49, "standard": true},
  'srv-bihar-character': {"total": 99, "standard": true},
  'srv-bihar-marriage': {"quote": true},
  'srv-disability-udid': {"total": 99, "standard": true},
  'srv-bihar-ews-certificate': {"total": 80, "standard": true},
  'srv-bihar-land-lpc': {"previous": 90, "total": 99, "standard": true},
  'srv-bihar-ncl-certificate': {"total": 80, "standard": true},
  'srv-citizen-form-support': {"quote": true},
  'srv-bihar-ration-correction': {"previous": 70, "total": 99, "standard": true},
  'srv-bihar-ration-member-update': {"previous": 80, "total": 149, "standard": true},
  'srv-bihar-ration-new': {"total": 90, "standard": true},
  'srv-bihar-bhu-lagan': {"quote": true},
  'srv-bihar-jamabandi': {"total": 49, "standard": true},
  'srv-bihar-bhu-naksha': {"total": 60, "standard": true},
  'srv-bihar-land-survey': {"total": 99, "standard": true},
  'srv-bihar-land-mutation-application': {"previous": 100, "total": 99, "standard": true},
  'srv-bihar-land-parimarjan': {"previous": 100, "total": 99, "standard": true},
  'srv-bihar-farmer-id': {"total": 149, "standard": true},
  'srv-bihar-dbt-kisan': {"total": 60, "standard": true},
  'srv-pm-kisan': {"total": 149, "standard": true},
  'srv-bihar-bscc': {"total": 149, "standard": true},
  'srv-bihar-kyp-sha': {"total": 49, "standard": true},
  'srv-digilocker-apaar': {"total": 49, "standard": true},
  'srv-scholarship-admission': {"quote": true},
  'srv-scholarship-correction-status': {"previous": 50, "total": 49, "standard": true},
  'srv-scholarship-fresh-renewal': {"total": 80, "standard": true},
  'srv-admission-counselling': {"quote": true},
  'srv-application-correction': {"quote": true},
  'srv-govt-job-form': {"quote": true},
  'srv-aadhaar-pan-update': {"quote": true},
  'srv-pan-correction-reprint': {"quote": true},
  'srv-pan-new-provider': {"choices": [["Physical PAN + e-PAN · India", "फिज़िकल पैन और ई-पैन · भारत", 156], ["e-PAN only · UTIITSL", "सिर्फ़ ई-पैन · UTIITSL", 121]]},
  'srv-voter-address-form8': {"previous": 70, "total": 49, "standard": true},
  'srv-voter-correction-form8': {"previous": 60, "total": 49, "standard": true},
  'srv-voter-registration-form6': {"previous": 80, "total": 149, "standard": true},
  'srv-passport-appointment': {"quote": true},
  'srv-nbpdcl-electricity': {"quote": true},
  'srv-travel-ticket': {"quote": true},
  'srv-dl-address-change': {"quote": true},
  'srv-dl-duplicate': {"quote": true},
  'srv-dl-renewal': {"quote": true},
  'srv-learner-licence': {"quote": true},
  'srv-vehicle-rc-address-change': {"quote": true},
  'srv-vehicle-rc-duplicate': {"quote": true},
  'srv-epfo-pf': {"total": 149, "standard": true},
  'srv-ayushman-pmjay': {"total": 49, "standard": true},
  'srv-e-shram': {"portal": "https://eshram.gov.in/"},
  'srv-udyam-msme': {"portal": "https://udyamregistration.gov.in/"},
  'srv-google-business-profile': {"total": 499},
  'srv-shop-design': {"total": 250},
  'srv-fssai-new': {"choices": [["Basic FSSAI · standard annual rate", "बेसिक FSSAI · सामान्य वार्षिक दर", 199]]},
  'srv-fssai-renewal': {"quote": true},
  'srv-central-rti-drafting': {"choices": [["Central RTI filing", "केंद्रीय RTI आवेदन", 70], ["With accepted BPL proof", "मान्य BPL प्रमाण के साथ", 60]]},
  'srv-central-rti-first-appeal': {"total": 80},
  'srv-cpgrams-grievance': {"total": 70},
  'srv-marriage-biodata': {"previous": 70, "total": 99},
  'srv-modern-resume': {"previous": 80, "total": 99},
  'srv-hindi-english-typing': {"previous": 50, "total": 49},
  'srv-pdf-resize-merge': {"total": 40},
  'srv-document-ready-pack': {"total": 40},
};

// All display and contact surfaces use the same rules. An unknown total
// must never be represented by the centre's fee, including in SEO or a bot.
export function needsQuote(id) {
  const r = rates[id];
  return !!(r?.quote || r?.choices || r?.portal);
}
export function label(s, en) {
  const r = rates[s.id];
  if (r?.portal) return en ? 'Free' : 'निःशुल्क';
  if (r?.quote) return en ? 'Get total' : 'कुल पूछें';
  if (r?.choices) {
    const values = r.choices.map(c => c[2]);
    return values.length > 1 ? (en ? 'From ₹' + Math.min(...values) : '₹' + Math.min(...values) + ' से') : (en?'Basic ₹':'बेसिक ₹') + values[0];
  }
  return '₹' + s.priceInr;
}

export function publicService(row) {
  const r = rates[row.id];
  if (!r) return row;
  // Only replace a known pre-release amount. Other live admin edits win.
  const priceInr = r.total !== undefined
    ? (r.previous === row.priceInr ? r.total : row.priceInr)
    : r.choices?.[0][2] ?? 0;
  return {
    ...row, priceInr,
    instructionsEn: row.instructionsEn?.replace(' Official fees, if applicable, are separate.', ''),
    instructionsHi: row.instructionsHi?.replace(' लागू सरकारी शुल्क अलग है।', ''),
  };
}

// Legacy catalogue amounts for variable services are not payable totals.
// The owner publishes a final amount by moving the order to Awaiting Payment.
export function feePending(order) {
  return order.paymentMode === 'Fee review' && order.paymentStatus === 'Unpaid' &&
    !['Awaiting Payment','Cancelled','Delivered','Completed'].includes(order.status);
}
