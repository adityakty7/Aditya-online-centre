import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { withBiharServices } from '../data/biharServices';
import { enquiries } from '../data/studioServices';
import { orderDraft, voiceCopy } from '../data/voiceOrderCopy';
import { BUSINESS_INFO } from '../config/businessInfo';
import { parseVoiceOrder, serviceId, mobileNumber } from './voiceOrderParser';

const rows = withBiharServices(JSON.parse(readFileSync('scripts/public-catalogue.json', 'utf8')));
const parse = (text: string) => parseVoiceOrder(text, rows);
const id = (text: string) => {
  const m = parse(text).matchedService;
  return m && serviceId(m);
};

test('Hindi family details with or without punctuation and inline spans', () => {
  for (const text of [
    voiceCopy.hi.samplesText[0],
    'मेरा नाम रमेश प्रसाद पिता का नाम सुरेश प्रसाद ग्राम कटेया आय प्रमाण पत्र बनवाना है',
  ]) {
    const { fields, highlights } = parse(text);
    assert.deepEqual(fields, {
      customerName: 'रमेश प्रसाद',
      fatherName: 'सुरेश प्रसाद',
      villageAddress: 'कटेया',
      phone: '',
    });
    assert.deepEqual(
      highlights.map((s) => text.slice(s.start, s.end)),
      ['रमेश प्रसाद', 'कटेया', 'आय प्रमाण पत्र'],
    );
    assert.equal(id(text), 'srv-bihar-income-certificate');
  }
});
test('Hindi mobile digits, optional details, and no partial long IDs', () => {
  const text = 'मेरा नाम पूजा कुमारी है, मोबाइल ९८७६५४३२१०, जाति प्रमाण पत्र चाहिए';
  assert.deepEqual(parse(text).fields, {
    customerName: 'पूजा कुमारी',
    fatherName: '',
    villageAddress: '',
    phone: '9876543210',
  });
  assert.equal(id(text), 'srv-bihar-caste-certificate');
  assert.equal(mobileNumber('+91 ९८७६५ ४३२१०'), '9876543210');
  assert.equal(parse('123456789012').fields.phone, '');
});
test('Hinglish, local phrasing and specific PM-KISAN versus ambiguous farmer', () => {
  const text = 'Mera naam Ravi hai, gaon Kateya, PM Kisan registration karwana hai';
  assert.equal(id(text), 'srv-pm-kisan');
  assert.equal(parse(text).fields.villageAddress, 'Kateya');
  assert.equal(parse(text).fields.customerName, 'Ravi');
  for (const lang of ['hi', 'en'] as const) {
    const phrase = voiceCopy[lang].samplesText[1];
    assert.equal(id(phrase), 'srv-pm-kisan');
    assert.equal(parse(phrase).fields.villageAddress, lang === 'hi' ? 'कटेया' : 'Kateya');
  }
  assert.equal(id('किसान'), null);
  assert.equal(parse('farmer').matches.length, 3);
});
test('Just a service, English and mixed phrases', () => {
  assert.equal(id('Mujhe passport banwana hai'), 'srv-passport-appointment');
  assert.deepEqual(parse('Mujhe passport banwana hai').fields, {
    customerName: '',
    fatherName: '',
    villageAddress: '',
    phone: '',
  });
  assert.equal(parse('my name is Ravi s/o Ram village Kateya PF').fields.fatherName, 'Ram');
  assert.equal(id(voiceCopy.en.samplesText[0]), 'srv-bihar-income-certificate');
  assert.equal(id('naam Raju mobile +91 98765 43210 pan correction'), 'srv-pan-correction-reprint');
  assert.equal(id('मुझे वेबसाइट चाहिए'), 'website');
  assert.equal(id('app'), 'app');
  assert.equal(id('pasport'), 'srv-passport-appointment');
  assert.equal(id('unknown'), null);
});
test('Active catalogue and project titles resolve in both languages', () => {
  for (const row of rows.filter((s) => s.isActive))
    for (const text of [row.titleEn, row.titleHi]) assert.equal(id(text), row.id, text);
  for (const e of enquiries) for (const text of e.title) assert.equal(id(text), e.id, text);
  assert.equal(
    parseVoiceOrder(
      'passport',
      rows.map((s) => ({ ...s, isActive: false })),
    ).matchedService,
    null,
  );
});
test('WhatsApp draft only uses the configured shop, preserves punctuation and localizes field order', () => {
  const raw = 'मेरा नाम रानी है, आय प्रमाण पत्र & +91 98765 43210';
  for (const lang of ['hi', 'en'] as const) {
    const { text, url } = orderDraft(
      lang,
      parse(raw).fields,
      ['Income certificate', 'आय प्रमाण पत्र'],
      '₹60',
      3,
      raw,
    );
    assert.ok(url.startsWith(BUSINESS_INFO.whatsappUrl + '?text='));
    assert.equal(new URL(url).searchParams.get('text'), text);
    assert.ok(text.includes(lang === 'hi' ? 'नाम / Name: रानी' : 'Name / नाम: रानी'));
    assert.ok(text.endsWith(raw));
  }
});

test('Service variants collapse to distinct choices and field-like titles stay out of addresses', () => {
  assert.equal(id('आधार'), 'srv-aadhaar-pan-update');
  assert.equal(parse('पैन').matches.length, 2);
  assert.equal(parse('Driving licence address change').fields.villageAddress, '');
  const { fields } = parse('Mera naam Neha Kateya se hun caste');
  assert.equal(fields.customerName, 'Neha');
  assert.equal(fields.villageAddress, 'Kateya');
  for (const term of 'आय जाति निवास आचरण किसान लगान रसीद जमीन mutation parimarjan राशन पैन आधार वोटर पासपोर्ट पीएफ रिज़्यूमे biodata फॉर्म exam scholarship bscc kyp उद्यम वेबसाइट ऐप'.split(
    ' ',
  )) {
    const ids = parse(term).matches.map(serviceId);
    assert.ok(ids.length, term);
    assert.equal(new Set(ids).size, ids.length, term);
  }
});
