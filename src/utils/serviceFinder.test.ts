import { relatedServices } from './relatedServices';
import { searchPhrases, serviceIntent } from '../data/serviceIntents';
import { metadata } from './routes';
import {rates, needsQuote} from '../../api/_pricing.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { findServices, privateQuery, taskFor, conversational } from './serviceFinder';
import { filesFor } from './orderOptions';
import { getServiceDocumentRequirements, serviceOrderUrl } from './rules';
import { biharServices, withBiharServices } from '../data/biharServices';
import { catalogueCounts, isOnlineForm, browseCategory, enquiries } from '../data/studioServices';
import { rankMatch } from './serviceSearch';
import type { DigitalService } from '../types';

const original: DigitalService[] = JSON.parse(readFileSync('scripts/public-catalogue.json', 'utf8'));
const catalogue = withBiharServices(original);
const hits = (q: string, rows = catalogue) =>
  findServices(q, rows).map((m) => ('service' in m ? [m.service.id, m.task] : [m.enquiry.id]));

test('Every active catalogue title can be located in either language', () => {
  for (const service of catalogue)
    for (const q of [service.titleEn, service.titleHi]) {
      assert.ok(
        hits(q).some(([id]) => id === service.id),
        q,
      );
    }
});
test('Conversational requests distinguish forms and tasks', () => {
  for (const [q, id, task] of [
    ['Mujhe scholarship bharna hai', 'scholarship-fresh-renewal'],
    ['scholership 2026 renew', 'scholarship-fresh-renewal'],
    ['छात्रवृत्ति में सुधार करना है', 'scholarship-correction-status', 'correction'],
    ['scholarship ka status dekhna hai', 'scholarship-correction-status', 'status'],
    ['Bihar post matric scholarship apply', 'scholarship-admission', 'scholarship'],
    ['मुझे आय प्रमाण पत्र बनवाना है', 'bihar-income-certificate'],
    ['naya pan card', 'pan-new-provider'],
    ['pan card me naam sudharna hai', 'pan-correction-reprint', 'correction'],
    ['mera pan card kho gaya', 'pan-correction-reprint', 'reprint'],
    ['aadhar ka pata change', 'aadhaar-pan-update', 'address'],
    ['आधार पैन लिंक स्टेटस', 'aadhaar-pan-update', 'status'],
    ['voter ID address change', 'voter-address-form8'],
    ['ration card me naam jodna', 'bihar-ration-member-update'],
    ['नौकरी के लिए रिज्यूमे चाहिए', 'modern-resume'],
    ['I need a duplicate DL', 'dl-duplicate'],
    ['PDF ka size kam karna hai', 'pdf-resize-merge'],
  ])
    assert.deepEqual(hits(q), [['srv-' + id, task]], q);
  assert.equal(conversational('Mujhe scholarship bharna hai'), true);
  assert.equal(conversational('PAN'), false);
});
test('Broad questions give choices, enquiries stay separate and unavailable requests are not substituted', () => {
  assert.equal(hits('pan').length, 3);
  assert.deepEqual(hits('website banwana hai'), [['website']]);
  assert.deepEqual(hits('जन्म प्रमाण पत्र'), [['birth-certificate']]);
  assert.deepEqual(hits('Aadhaar mobile number update'), []);
  assert.deepEqual(hits('Aadhaar date of birth change'), []);
  assert.deepEqual(hits('passport form'), [['srv-passport-appointment', undefined]]);
  assert.deepEqual(hits('passport form', []), []);
  assert.deepEqual(
    hits(
      'PAN correction',
      catalogue.map((s) => (s.id === 'srv-pan-correction-reprint' ? { ...s, isActive: false } : s)),
    ),
    [],
  );
  assert.deepEqual(hits('unrelatedxyz'), []);
});
test('Private input is rejected without treating school years as phone numbers', () => {
  for (const q of ['OTP 2026', 'pan ABCDE1234Z', 'phone 0000 0000 0000', 'a@example.com', '१२३४५६']) {
    assert.ok(privateQuery(q));
    assert.deepEqual(hits(q), []);
  }
  assert.ok(!privateQuery('scholarship 2026'));
});
test('The same task and upload rules run in the finder and order form', () => {
  for (const q of ['pan reprint', 'scholarship status']) {
    const [m] = findServices(q, catalogue);
    assert.ok('service' in m);
    const task = taskFor(m.service, m.task);
    assert.equal(task, m.task);
    assert.deepEqual(filesFor(task, getServiceDocumentRequirements(m.service)), []);
    assert.notEqual(taskFor(m.service, 'invalid'), 'invalid');
  }
});

test('Bihar listings preserve the existing catalogue, including live overrides', () => {
  assert.equal(biharServices.length, 22);
  assert.equal(new Set(catalogue.map(s => s.id)).size, catalogue.length);
  assert.deepEqual(catalogue.slice(0, original.length), original);
  const replacement = { ...biharServices[0], priceInr: 123, isActive: false };
  const rows = withBiharServices([replacement]);
  assert.deepEqual(rows.filter(s => s.id === replacement.id), [replacement]);
  assert.equal(catalogueCounts(rows).services, biharServices.length - 1);
  const groups = new Set([...catalogue.map(browseCategory), ...enquiries.map(q => q.category)]);
  assert.equal(catalogueCounts(catalogue).categories, groups.size);
  assert.deepEqual(biharServices.map(s => s.priceInr), [
    99, 99, 99, 49, 49, 60, 99, 149, 49, 49, 149, 60, 149, 180, 60, 49, 149, 49, 0, 0, 499, 250,
  ]);
});

test('Each new listing has bilingual requirements, time, copy and a correct contact or official route', () => {
  for (const s of biharServices) {
    const docs = getServiceDocumentRequirements(s);
    const fields = JSON.parse(s.customFieldsJson);
    assert.ok(docs.length + fields.length > 0, s.id);
    for (const row of [...docs, ...fields]) {
      assert.ok(typeof row.required==='boolean' && row.labelEn && /[अ-ह]/.test(row.labelHi), s.id);
    }
    for (const value of [s.titleHi, s.estimatedTimeHi, s.descHi]) assert.match(value, /[अ-ह]/);
    for (const en of [true, false]) {
      const link = new URL(serviceOrderUrl(s, en));
      if (rates[s.id]?.portal) { assert.equal(link.href, rates[s.id].portal); continue; }
      if (needsQuote(s.id)) {
        assert.match(link.searchParams.get('text')!, /total|कुल/);
        assert.doesNotMatch(link.searchParams.get('text')!, /₹/);
        continue;
      }
      assert.equal(link.origin + link.pathname, 'https://wa.me/916206800799');
      assert.ok(link.searchParams.get('text')?.includes(`${en ? s.titleEn : s.titleHi} (₹${s.priceInr})`));
    }
  }
});

test('Both search modes cover the new services and online forms exclude unrelated work', () => {
  for (const [id, ...terms] of [
    ['bihar-farmer-id', 'kisan', 'farmer', 'किसान'],
    ['passport-appointment', 'passport', 'पासपोर्ट'],
    ['epfo-pf', 'pf', 'पीएफ'], ['bihar-character', 'character', 'आचरण'],
    ['bihar-bhu-lagan', 'lagan', 'लगान'], ['udyam-msme', 'udyam', 'उद्यम'],
    ['bihar-bscc', 'bscc', 'बीएससीसी'], ['bihar-kyp-sha', 'kyp', 'केवाईपी'],
  ]) {
    const s = catalogue.find(row => row.id === 'srv-' + id)!;
    for (const q of terms) {
      assert.ok(hits(q).some(([key]) => key === s.id), q);
      assert.ok(rankMatch(q, s.id, [s.titleEn, s.titleHi]) > 0, q);
    }
  }
  const forms = new Set(catalogue.filter(isOnlineForm).map(s => s.id));
  for (const id of ['bihar-character', 'udyam-msme', 'epfo-pf', 'passport-appointment', 'pm-kisan', 'fssai-new'])
    assert.ok(forms.has('srv-' + id), id);
  for (const id of ['travel-ticket', 'modern-resume', 'shop-design', 'google-business-profile', 'bihar-jamabandi'])
    assert.ok(!forms.has('srv-' + id), id);
});

test('Local phrases and bilingual search titles match the intended active service', () => {
  for (const service of catalogue) {
    const phrases = searchPhrases(service.id);
    if (!phrases.length) continue; // New admin listings can use the default copy.
    for (const q of phrases) {
      assert.equal(hits(q)[0]?.[0], service.id, q);
      assert.ok(rankMatch(q, service.id, [service.titleEn, service.titleHi]) >= 95, q);
    }
    for (const lang of ['en', 'hi'] as const) {
      const en = lang === 'en';
      const intent = serviceIntent(service.id, en ? service.titleEn : service.titleHi, en ? 0 : 1);
      if (!intent) continue; // A renamed service must fall back to live copy.
      const page = metadata('service-detail', lang, service);
      assert.ok(page.title.startsWith(intent.title) && page.title.length <= 60, page.title);
      assert.ok(page.tags.description.startsWith(intent.summary), service.id);
      assert.ok(page.tags.description.length <= 162 && !page.tags.description.endsWith('…'), service.id);
      assert.equal(page.tags['og:title'], page.title);
      assert.equal(page.tags['og:description'], page.tags.description);
    }
  }
  assert.deepEqual(hits('pan card reprint'), [['srv-pan-correction-reprint', 'reprint']]);
  assert.deepEqual(hits('pan card me sudhar'), [['srv-pan-correction-reprint', 'correction']]);
  assert.deepEqual(hits('divyang certificate'), [['srv-disability-udid', undefined]]);
  assert.deepEqual(hits('divyang certificate', []), []);
  assert.deepEqual(hits('divyang certificate banwana hai'), [['srv-disability-udid', undefined]]);
  const withoutUdid = catalogue.filter(s => s.id !== 'srv-disability-udid');
  assert.deepEqual(hits('divyang certificate', withoutUdid), []);
  assert.deepEqual(hits('divyang certificate banwana hai', withoutUdid), []);
  assert.equal(serviceIntent('srv-disability-udid', 'Renamed listing', 0), undefined);
});

test('Suggestions preserve task order, omit inactive listings and agree with the first-paint data', () => {
  const bySlug = (slug: string) => catalogue.find(s => s.id === 'srv-' + slug)!;
  const caste = bySlug('bihar-caste-certificate');
  const income = bySlug('bihar-income-certificate');
  const residence = bySlug('bihar-residence-certificate');
  const fixtures = [residence, caste, income, { ...bySlug('bihar-ncl-certificate'), isActive: false }];
  assert.deepEqual(relatedServices(caste, fixtures), [income, residence]);
  for (const current of catalogue) {
    const result = relatedServices(current, catalogue);
    assert(!result.includes(current));
    assert.equal(new Set(result.map(s => s.id)).size, result.length);
    assert.deepEqual(relatedServices(current, [current, ...result]), result);
  }
});
