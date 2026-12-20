import type { DigitalService } from '../types';
import { enquiries } from '../data/studioServices';
import { findServices, type Match } from './serviceFinder';
import { cleanQuery, rankMatch } from './serviceSearch';

export type OrderFields = { customerName: string; fatherName: string; villageAddress: string; phone: string };
type Span = { start: number; end: number };
export const serviceId = (m: Match) => ('service' in m ? m.service.id : m.enquiry.id);
export function mobileNumber(value: string) {
  const digits = value.replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x966));
  return digits.replace(/[\s()-]/g, '').replace(/^(?:\+?91|0)(?=[6-9]\d{9}$)/, '');
}
const mobile = /(?<!\p{N})(?:(?:\+?[9९][1१]|[0०])[\s-]*)?[6-9६-९](?:[\s-]*[0-9०-९]){9}(?![\s-]*\p{N})/u;

// Match whole words without ASCII-only word boundaries (Hindi vowel marks matter).
const boundary = String.raw`[\p{L}\p{M}\p{N}]`;
const phrase = (source: string) => new RegExp(`(?<!${boundary})(?:${source})(?!${boundary})`, 'giu');
const marker = phrase(
  String.raw`(?<fatherName>(?:पिता(?:जी)?|पापा|pita(?:ji)?|father(?:'s)?|s\s*\/\s*o|son of)(?:\s+(?:(?:का|ka)\s+)?(?:नाम|na+m|name))?)|(?<customerName>(?:(?:मेरा|mera|my)\s+)?(?:नाम|na+m|name))|(?<villageAddress>गाँव|गांव|ग्राम|पता|gaon|gaav|ganv|village|address)|(?<phone>मोबाइल|फोन|mobile|phone|number|नंबर)`,
);
const serviceTerm = phrase(
  String.raw`(?:pm|पीएम|पी एम)[ -]?(?:kisan|किसान)|(?:आय|जाति|निवास|आचरण|आवासीय|जातीय)(?:\s+प्रमाण\s*पत्र)?|(?:income|residence|caste|character)(?:\s+certificate)?|(?:aay|ay|jati|jaati|niwas|nivas|acharan)(?:\s+praman\s*patra?)?|किसान|farmer|kisan|dbt|agristack|लगान|भू-?लगान|रसीद|जमीन|ज़मीन|land|lagan|rasid|mutation|parimarjan|दाखिल|परिमार्जन|राशन|ration|rashan|पैन|pan|आधार|aadha+r|aadhar|adhar|वोटर|voter|पासपोर्ट|passport|पीएफ|पी एफ|pf|epfo|रिज़?्यूमे|resume|biodata|बायोडाटा|फॉर्म|फ़ॉर्म|form|exam|job|परीक्षा|scholarship|छात्रवृत्ति|bscc|kyp|उद्यम|udyam|वेबसाइट|website|ऐप|app`,
);
const endField = phrase(
  String.raw`है|हैं|हूँ|हूं|hai|hun|hoon|se|से|और|and|मुझे|मेरा|मेरे|mujhe|mera|mere|i|need|want|please|chahiye|चाहिए|बनवाना|banwana`,
);
const fromVillage = phrase(String.raw`([\p{L}\p{M}]+)\s+(?:se\s+(?:hu|hun|hoon)|से\s+ह[ूु][ँं]?)`);

function candidates(query: string, rows: DigitalService[]): Match[] {
  const q = cleanQuery(query);
  if (!q) return [];
  const exact = [
    ...rows
      .filter((s) => [s.titleEn, s.titleHi].some((t) => cleanQuery(t) === q))
      .map((service) => ({ service })),
    ...enquiries.filter((e) => e.title.some((t) => cleanQuery(t) === q)).map((enquiry) => ({ enquiry })),
  ];
  if (exact.length) return exact;
  const intent = q
    .replace(/पी एम|पीएम/g, 'pm')
    .replace(/पी एफ/g, 'pf')
    .replace(/ज़मीन/g, 'जमीन')
    .replace(/pm (?:kisan|किसान) (?:id|आईडी)/g, 'pm kisan')
    .replace(/(?:farmer|kisan) id\b|किसान (?:आईडी|आइडी)/g, 'agristack')
    .replace(/\b(?:pmkisan)\b/g, 'pm kisan')
    .replace(/\b(biodata)\b|बायोडाटा/g, 'marriage biodata');
  const matches = findServices(intent, rows);
  // The Finder can return several tasks for a single service (e.g. PAN reprint and correction).
  if (matches.length) return Array.from(new Map(matches.map((match) => [serviceId(match), match])).values());
  if (/(?:^| )(?:form|फॉर्म|फ़ॉर्म)(?: |$)/u.test(q)) {
    return rows
      .filter((s) => /\bform\b|फ़?ॉर्म/iu.test(s.titleEn + ' ' + s.titleHi))
      .map((service) => ({ service }));
  }
  // Recover a misspelt service word inside a longer utterance using the catalogue ranker.
  const tokens = q
    .split(' ')
    .slice(0, 40)
    .filter(
      (t) => /^[a-z]{5,}$/.test(t) && !/^(please|chahiye|banana|banwana|mujhe|karna|karwana|apply)$/.test(t),
    );
  const scores = rows.map((service) => ({
    service,
    score: Math.max(
      0,
      ...tokens.map((word) => rankMatch(word, service.id, [service.titleEn, service.titleHi])),
    ),
  }));
  const best = Math.max(45, ...scores.map((s) => s.score));
  return scores.filter((s) => s.score === best).map(({ service }) => ({ service }));
}

export function parseVoiceOrder(raw: string, catalogue: DigitalService[]) {
  const rows = catalogue.filter((s) => s.isActive);
  const fields: OrderFields = { customerName: '', fatherName: '', villageAddress: '', phone: '' };
  const highlights: Span[] = [];
  const remove: Span[] = [];
  const number = mobile.exec(raw);
  if (number) {
    fields.phone = mobileNumber(number[0]);
    remove.push({ start: number.index, end: number.index + number[0].length });
  }
  const markers = [...raw.matchAll(marker)];
  const terms = [...raw.matchAll(serviceTerm)];
  const village = [...raw.matchAll(fromVillage)][0];
  const stops = [...raw.matchAll(endField), ...terms, ...markers];
  if (village) stops.push(village);
  for (const m of markers) {
    const key = Object.keys(m.groups!).find((k) => m.groups![k]) as keyof OrderFields;
    const after = m.index + m[0].length;
    remove.push({ start: m.index, end: after });
    if (key === 'phone' || fields[key]) continue;
    const prefix = raw.slice(after).match(/^[\s:।,–-]*(?:(?:है|hai|is|का|ka)\s+)?/iu)![0];
    const start = after + prefix.length;
    const stop = Math.min(
      raw.length,
      ...stops.filter((s) => s.index >= start).map((s) => s.index),
      number && number.index >= start ? number.index : Infinity,
    );
    const value = raw
      .slice(start, stop)
      .split(/[,।.!?;\n]/)[0]
      .trim();
    if (!value) continue;
    fields[key] = value;
    const span = { start, end: start + value.length };
    remove.push(span);
    if (key !== 'fatherName') highlights.push(span);
  }
  if (
    !fields.villageAddress &&
    village &&
    !remove.some((s) => s.start <= village.index && village.index < s.end)
  ) {
    fields.villageAddress = village[1];
    const span = { start: village.index, end: village.index + village[1].length };
    remove.push(span);
    highlights.push(span);
  }
  const masked = raw.split('');
  for (const { start, end } of remove) masked.fill(' ', start, end);
  const query = masked.join('').trim();
  // Preserve exact catalogue titles even when they include a field marker such as "address".
  const full = cleanQuery(raw);
  const exact = rows.find((s) => [s.titleEn, s.titleHi].some((t) => cleanQuery(t) === full));
  const matches = exact ? [{ service: exact }] : candidates(query, rows);
  if (exact) {
    // A service title such as "Driving licence address change" contains no customer address.
    fields.customerName = fields.fatherName = fields.villageAddress = '';
    highlights.length = 0;
    highlights.push({ start: 0, end: raw.length });
  }
  if (!exact && matches.length) {
    for (const t of terms) highlights.push({ start: t.index, end: t.index + t[0].length });
  }
  return {
    fields,
    matches,
    matchedService: matches.length === 1 ? matches[0] : null,
    highlights: highlights.sort((a, b) => a.start - b.start),
  };
}
