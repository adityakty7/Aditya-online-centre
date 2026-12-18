import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { findServices, privateQuery, taskFor, conversational } from './serviceFinder';
import { filesFor } from './orderOptions';
import { getServiceDocumentRequirements } from './rules';
import type { DigitalService } from '../types';

const catalogue: DigitalService[] = JSON.parse(readFileSync('scripts/public-catalogue.json', 'utf8'));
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
  assert.deepEqual(hits('passport form'), []);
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
