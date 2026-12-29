import type { DigitalService } from '../types';
import { enquiries, type Enquiry } from '../data/studioServices';
import { cleanQuery, intentId, rankMatch } from './serviceSearch';
import { choices } from './orderOptions';

export type Match = { service: DigitalService; task?: string } | { enquiry: Enquiry };
type Option = [id: string, intent?: string, task?: string];
type Topic = [terms: string, options: Option[]];

import { topics as common, name, aadhaar, fix } from './topics.js';
const topics = common as Topic[];
const keywords = (text: string) => new Set(cleanQuery(text).split(' '));
const contains = (tokens: Set<string>, terms: string) =>
  cleanQuery(terms)
    .split(' ')
    .some((t) => tokens.has(t));
export function privateQuery(input: string) {
  // Standalone academic years are common in scholarship queries.
  const text = input.replace(/(?:^|\s)20[1-3]\d(?=\s|$)/, ' ');
  return /@|(?:\p{N}[\s.-]*){4}|\b(?:otp|password|pin)\b|ओटीपी|पासवर्ड/iu.test(text);
}
export function conversational(input: string) {
  return (
    privateQuery(input) ||
    contains(
      keywords(input),
      'mujhe muje mujhko mujko chahiye chahie banana banwana karna karwana bharna bharwana hai hain मुझे करना करवाना भरना भरवाना बनवाना चाहिए want need my please',
    )
  );
}

export function findServices(input: string, catalogue: DigitalService[]): Match[] {
  const query = cleanQuery(input);
  if (!query || privateQuery(input)) return [];
  const active = catalogue.filter((s) => s.isActive);
  const exact = active.filter((s) => [s.titleEn, s.titleHi].some((title) => cleanQuery(title) === query));
  if (exact.length) return exact.map((service) => ({ service }));
  const tokens = keywords(query);
  const has = (terms: string) => contains(tokens, terms);
  const lookup = (options: Option[]) =>
    options.flatMap<Match>(([key, , task]) => {
      const service = active.find((s) => s.id === 'srv-' + key);
      if (service) return [{ service, task }];
      const enquiry = enquiries.find((e) => e.id === key);
      return enquiry ? [{ enquiry }] : [];
    });
  const topic = topics.find(([terms]) => has(terms));
  // Don't offer an address form for unsupported Aadhaar updates.
  if (
    has(aadhaar) &&
    !has('pan पैन link लिंक') &&
    has(name + ' mobile phone email biometric number naya nayi नया नई new मोबाइल नंबर ईमेल बायोमेट्रिक')
  )
    return [];
  // Specific page titles and local phrases can be more precise than a broad
  // topic (e.g. "divyang certificate"). Retain task-specific checkout choices.
  const matchId = intentId(query);
  if (matchId) {
    const direct = active.find(s => s.id === matchId);
    // A disabled service must not fall through to another certificate or enquiry.
    if (!direct) return [];
    const task = topic?.[1].find(([key, intent]) =>
      direct.id === 'srv-' + key && intent && has(intent),
    )?.[2];
    return [{ service: direct, task }];
  }
  if (has('divyang divyangta viklang दिव्यांग विकलांगता यूडीआईडी') &&
      has('certificate praman card प्रमाणपत्र कार्ड')) return lookup([['disability-udid']]);
  if (has('document दस्तावेज़') && has('pack पैक')) return lookup([['document-ready-pack']]);
  if (topic) {
    const option = topic[1].find(([, intent]) => intent && has(intent));
    if (option) return lookup([option]);
    // Show the usual first-time task first, without letting it override a specific correction.
    const options = [...topic[1]];
    const first = options.findIndex(([id]) =>
      [
        'pan-new-provider',
        'scholarship-fresh-renewal',
        'voter-registration-form6',
        'bihar-ration-new',
      ].includes(id),
    );
    if (first > 0) options.unshift(...options.splice(first, 1));
    return lookup(options);
  }
  if (has('application आवेदन form फॉर्म फ़ॉर्म') && has(fix)) return lookup([['application-correction']]);
  // Staff can add more services without updating the guided topics.
  if (has('application आवेदन form फॉर्म फ़ॉर्म')) return [];
  const ranked = active
    .map((service) => ({ service, score: rankMatch(query, service.id, [service.titleEn, service.titleHi]) }))
    .filter(({ score }) => score >= 45)
    .sort((a, b) => b.score - a.score);
  return ranked.map(({ service }) => ({ service }));
}

export function taskFor(service: DigitalService, preferred?: string) {
  const tasks = choices[service.id] || [];
  return tasks.find(([id]) => id === preferred)?.[0] || tasks[0]?.[0] || '';
}
