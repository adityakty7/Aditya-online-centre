import {feePending} from '../../api/_pricing.js';
const india = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Kolkata',
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});
export function indiaTime(value) {
  if (!value || !/T\d\d:\d\d/.test(value) || !Number.isFinite(Date.parse(value))) return '—';
  return india.format(new Date(value)) + ' IST';
}
export function validName(value) {
  const name = (value || '').normalize('NFKC').trim();
  const words = name
    .toLowerCase()
    .replace(/[^\p{L}\p{M}]+/gu, ' ')
    .trim();
  return (
    name.length <= 100 &&
    (name.match(/\p{L}/gu) || []).length >= 2 &&
    /^[\p{L}\p{M} .’'-]+$/u.test(name) &&
    !/^(?:(?:hi+|hey+|hello+|helo|namaste|namaskar|नमस्ते|नमस्कार|हाय|हेलो|हैलो|जी|sir|ji|bro|menu|done|status|cancel|yes|no|ok|हां|हाँ|नहीं|confirm) ?)+$/u.test(
      words,
    )
  );
}
export function waSummary(value) {
  return (value || '').replace(
    /Documents received: (\d+)\/(\d+).*$/,
    '$1 received · minimum $2 required',
  );
}
export const isWhatsApp = (o) => /^whatsapp-\d{7,15}$/.test(o.customerId);
export const displayName = (o) =>
  isWhatsApp(o) && !validName(o.customerName)
    ? 'WhatsApp customer · name unconfirmed'
    : o.customerName;

export const closed = (o) => ['Cancelled', 'Delivered'].includes(o.status);
export const pending = (o) =>
  !closed(o) && !feePending(o) &&
  o.status !== 'Completed' &&
  o.priceInr > 0 &&
  ['Unpaid', 'Rejected'].includes(o.paymentStatus);
export const exactOrder = (o, q) =>
  /^aoc-\d{8}-[a-z0-9]{4}$/i.test(q) ? o.orderNumber.toLowerCase() === q.toLowerCase() : null;
