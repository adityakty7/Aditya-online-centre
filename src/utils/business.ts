import { auth } from '../firebase';
import type { ServiceOrder } from '../types';
export type Offer = { code?: string; off: number; price: number };
export type Payment = { at: number; amount: number; method: string };
export type Item = { name: string; qty: number; rate: number; government: boolean };
export type Bill = {
  id: string;
  created: number;
  customer: string;
  phone: string;
  items: Item[];
  discount: number;
  paid: number;
  total: number;
  voided: boolean;
  payments: Payment[];
  token?: string;
  online?: boolean;
  kind?: string;
  voidedAt?: number;
};
export type Program = { enabled: boolean; reward: number; minimum: number; discount: number };
export type Credit = { amount: number; at: number; state: string };
export type Wallet = {
  code: string;
  balance: number;
  debt: number;
  nextExpiry: number;
  expired?:number;
  events: Credit[];
  config: Program;
  valid?: boolean;
};
export const money = (n: number) => '₹' + n.toLocaleString('en-IN', { maximumFractionDigits: 2 });
export const date = (ms: number) =>
  new Date(ms).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  });
export const ist = (ms: number) => new Date(ms + 19800000).toISOString().slice(0, 10);
export function onlineBill(
  o: ServiceOrder,
  en: boolean,
  details?: {
    token: string;
    net: number;
    off: number;
    kind: string;
    payment: string;
    status: string;
    created: number;
  },
): Bill {
  const current =
    details?.net === o.priceInr && details.payment === o.paymentStatus && details.status === o.status
      ? details
      : undefined;
  const discount = current?.off || 0,
    paid = o.paymentStatus === 'Verified' ? o.priceInr : 0,
    created = current?.created || Date.parse(o.createdAt);
  return {
    id: o.orderNumber,
    created,
    customer: o.customerName,
    phone: o.customerPhone,
    items: [
      {
        name: (en ? o.serviceTitleEn : o.serviceTitleHi) || o.serviceTitleEn,
        qty: 1,
        rate: o.priceInr + discount,
        government: false,
      },
    ],
    paid,
    total: o.priceInr,
    discount,
    voided: o.status === 'Cancelled',
    payments: paid ? [{ amount: paid, at: created, method: o.paymentMode || 'Verified' }] : [],
    online: true,
    token: current?.token,
    kind: current?.kind,
  };
}
export async function business<T>(action: string, data: object = {}): Promise<T> {
  const user = auth.currentUser;
  if (action !== 'verify' && !user?.emailVerified) throw Error('Sign in with Google.');
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (action !== 'verify') headers.Authorization = 'Bearer ' + (await user!.getIdToken());
  const res = await fetch('/api/business', {
    method: 'POST',
    headers,
    body: JSON.stringify({ ...data, action }),
    keepalive: action === 'orderEmail',
    cache: 'no-store',
    signal: AbortSignal.timeout(18000),
  });
  const result = await res.json().catch(() => null);
  if (!res.ok || !result)
    throw Error(result?.error || 'Billing unavailable. Refresh and check before retrying.');
  if (action !== 'verify' && auth.currentUser?.uid !== user?.uid) throw Error('Sign in again.');
  return result;
}
export function referralCode() {
  try {
    const query = new URLSearchParams(location.search).get('ref')?.toUpperCase();
    if (query && /^AOC[A-F0-9]{10}$/.test(query)) sessionStorage.setItem('invite', query);
    return sessionStorage.getItem('invite') || '';
  } catch {
    return '';
  }
}
export function download(blob: Blob, name: string) {
  const el = document.createElement('a');
  el.href = URL.createObjectURL(blob);
  el.download = name;
  el.click();
  setTimeout(() => URL.revokeObjectURL(el.href), 30000);
}
