import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { initializeApp } from 'firebase-admin/app';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';
import { wallet, manual, business, istDate } from '../api/_business.js';
const day = 86400000;
const credit = { state: 'Earned', amount: 10, at: 0 },
  use = { state: 'Used', amount: -4, at: 1 };
assert.equal(wallet([credit, use], 2).balance, 6);
assert.equal(wallet([credit, use], 90 * day).balance, 0);
assert.equal(wallet([use], 2).debt, 4);
assert.equal(wallet([use, { ...credit, at: 2 }], 3).balance, 6);
const draft = {
  action: 'issue',
  customer: 'Test',
  phone: '',
  items: [
    { name: 'Test', qty: 2, rate: 60 },
    { name: 'Gov', qty: 1, rate: 100, government: true },
  ],
  paid: 50,
  discount: 20,
  method: 'Cash',
  request: randomUUID(),
};
assert.equal(manual(draft, 0).total, 200);
for (const bad of [
  { discount: 121 },
  { paid: 201 },
  { paid: -1 },
  { items: [] },
  { items: [{ name: 'x', qty: 1.1, rate: 1 }] },
])
  assert.throws(() => manual({ ...draft, ...bad }, 0));
console.log('Wallet and manual billing checks passed');
if (!process.env.FIRESTORE_EMULATOR_HOST) process.exit(0);
assert.equal(process.env.FIRESTORE_EMULATOR_HOST, '127.0.0.1:8787');
const db = getFirestore(initializeApp({ projectId: 'demo-centre' }));
const mid = randomUUID().slice(0, 8),
  a = { uid: 'A' + mid },
  b = { uid: 'B' + mid },
  owner = { uid: 'Owner', owner: true };
const call = (actor, data) => business(db, actor, data);
const getWallet = (actor) => call(actor, { action: 'wallet' });
await assert.rejects(call(a, draft));
const { id } = await call(owner, draft);
assert.equal((await call(owner, draft)).id, id);
const pay = { action: 'collect', amount: 150, expected: 50, id, method: 'UPI', request: randomUUID() };
await call(owner, pay);
await assert.rejects(call(owner, { ...pay, request: randomUUID() }));
const desk = await call(owner, { action: 'desk', month: istDate(Date.now()).slice(0, 7) });
const bill = desk.bills.find((i) => i.id === id);
assert.equal(bill.paid, 200);
const verify = () => call(null, { action: 'verify', token: bill.token });
assert.deepEqual(Object.keys(await verify()).sort(), ['date', 'id', 'paid', 'total', 'voided']);
await call(owner, { action: 'void', id, refunded: true, expected: 200, request: randomUUID() });
assert.equal((await verify()).voided, true);
const code = (await getWallet(a)).code;
assert.equal((await call(b, { action: 'wallet', code })).valid, true);
const now = Timestamp.now();
const order = {
  customerId: b.uid,
  orderNumber: b.uid,
  customerPhone: '99' + parseInt(mid, 16).toString().padStart(10, '0'),
  createdAt: now,
  updatedAt: now,
  serviceId: 'demo',
  priceInr: 100,
  paymentStatus: 'Unpaid',
  status: 'Submitted',
};
await db.doc('services/demo').set({ priceInr: 100, isActive: true });
const ref = db.doc('orders/' + b.uid);
await ref.set(order);
const offer = { action: 'apply', code, id: b.uid, price: 100, off: 5 };
await assert.rejects(call(a, offer));
await assert.rejects(call(b, { ...offer, off: 50 }));
await assert.rejects(call(b, { ...offer, code: (await getWallet(b)).code }));
await call(b, offer);
assert.equal((await call(b, offer)).net, 95);
assert.equal((await getWallet(a)).balance, 0);
await ref.update({ paymentStatus: 'Verified', status: 'Completed' });
assert.equal((await getWallet(a)).balance, 10);
await assert.rejects(call(a, { action: 'invoice', id: b.uid }));
const online = await call(b, { action: 'invoice', id: b.uid });
assert.equal((await call(null, { action: 'verify', token: online.token })).paid, 95);
const ids = [a.uid + '1', a.uid + '2'];
for (const k of ids) await db.doc('orders/' + k).set({ ...order, customerId: a.uid, orderNumber: k });
const redeemed = await Promise.allSettled(
  ids.map((k) => call(a, { action: 'apply', price: 100, off: 10, id: k })),
);
assert.equal(redeemed.filter((r) => r.status === 'fulfilled').length, 1);
assert.equal((await getWallet(a)).balance, 0);
await db
  .doc('orders/' + ids[redeemed.findIndex((r) => r.status === 'fulfilled')])
  .update({ status: 'Cancelled' });
assert.equal((await getWallet(a)).balance, 10);
await ref.update({ status: 'Cancelled' });
assert.equal((await getWallet(a)).balance, 0);
assert.ok((await call(owner, { action: 'report' })).entries.length);
console.log(
  'Emulator billing, permissions, receipt, referral, concurrent spend and cancellation checks passed',
);
await db.terminate();
