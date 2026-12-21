import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { initializeApp } from 'firebase-admin/app';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';
import { business, istDate, wallet } from '../api/_business.js';
import cleanup from '../api/close-files.js';
import { schedule } from '../api/_backups.js';
import archive from '../api/archive.js';
assert.equal(
  wallet(
    [
      { amount: 10, state: 'Earned', at: 1 },
      { amount: -8, state: 'Reserved', at: 2 },
    ],
    3,
  ).balance,
  2,
);
for (const method of ['GET', 'POST']) {
  const res = {
    setHeader() {},
    status(s) {
      this.s = s;
      return this;
    },
    end() {},
  };
  await cleanup({ method, headers: { 'content-type': 'application/json' } }, res);
  assert.equal(res.s, method === 'GET' ? 405 : 401);
}
const blocked = {
  setHeader() {},
  status(s) {
    this.s = s;
    return this;
  },
  end() {},
};
await archive({ method: 'POST', headers: { 'content-type': 'application/json' } }, blocked);
assert.equal(blocked.s, 401);
const previous = globalThis.fetch;
const schedules = [];
const app = {
  options: {
    projectId: 'demo-centre',
    credential: { getAccessToken: async () => ({ access_token: 'test' }) },
  },
};
globalThis.fetch = async (url, init) => {
  if (init.method === 'POST') schedules.push(JSON.parse(init.body));
  return new Response(
    JSON.stringify(init.method === 'POST' ? schedules[0] : { backupSchedules: schedules }),
  );
};
try {
  assert.equal((await schedule(app, 'demo', false)).daily, false);
  assert.equal((await schedule(app, 'demo', true)).days, 7);
  await schedule(app, 'demo', true);
  assert.equal(schedules.length, 1);
} finally {
  globalThis.fetch = previous;
}
if (!process.env.FIRESTORE_EMULATOR_HOST) {
  console.log(
    'Backup controls, cleanup gate & reserved wallet tests passed. Emulator tests require FIRESTORE_EMULATOR_HOST=127.0.0.1:8787.',
  );
  process.exit(0);
}
assert.equal(process.env.FIRESTORE_EMULATOR_HOST, '127.0.0.1:8787');
const db = getFirestore(initializeApp({ projectId: 'demo-centre' }));
const owner = { owner: true, uid: 'owner' },
  customer = { uid: 'person' };
const run = (input, actor = owner) => business(db, actor, input);
const uid = randomUUID().slice(0, 8);
const seed = {
  customerId: 'person',
  customerName: 'Sample',
  priceInr: 120,
  status: 'Payment Verification',
  paymentStatus: 'Pending Verification',
  paymentUtr: 'A' + uid,
  createdAt: Timestamp.now(),
  uploadedFileCount: 0,
};
const make = async (suffix, data = {}) => {
  const ref = db.doc('orders/' + uid + suffix);
  await ref.set({ ...seed, ...data, orderNumber: ref.id });
  return ref;
};
const a = await make('A'),
  b = await make('B', { paymentUtr: seed.paymentUtr.toLowerCase() });
const settle = (ref) => ({
  id: ref.id,
  action: 'settle',
  method: 'UPI',
  customerId: 'person',
  status: seed.status,
  price: 120,
  payment: seed.paymentStatus,
  utr: seed.paymentUtr.toUpperCase(),
});
await assert.rejects(run(settle(a), customer));
await assert.rejects(run({ ...settle(a), price: 100 }));
for (const status of ['Delivered', 'Cancelled', 'Completed']) {
  const ref = await make(status, { status });
  await assert.rejects(run({ ...settle(ref), method: 'Reject', status, reason: 'wrong' }));
  assert.equal((await ref.get()).get('status'), status);
}
const races = await Promise.allSettled([run(settle(a)), run(settle(b))]);
assert.equal(races.filter((r) => r.status === 'fulfilled').length, 1);
const winner = races[0].status === 'fulfilled' ? a : b;
const loser = winner === a ? b : a;
await assert.rejects(run({ ...settle(winner), method: 'Reject', reason: 'wrong' }));
await assert.rejects(run({ ...settle(loser), method: 'Reject', reason: '' }));
await run({ ...settle(loser), method: 'Reject', reason: 'not received' });
await run({ ...settle(loser), method: 'Cash', payment: 'Rejected', status: 'Awaiting Payment' });
assert.equal((await loser.get()).get('paymentMode'), 'Cash');
const ref = { action: 'refund', id: winner.id, price: 120 };
await assert.rejects(run({ ...ref, revision: 0, step: 'Paid', reference: 'test' }));
await run({ ...ref, revision: 0, step: 'Requested', reason: 'Testing' });
await run({ ...ref, revision: 1, step: 'Approved' });
await run({ ...ref, revision: 2, step: 'Paid', reference: 'TEST' });
assert.equal((await winner.get()).get('status'), 'Cancelled');
const desk = await run({ action: 'desk', month: istDate(Date.now()).slice(0, 7) });
assert.equal(
  desk.ledger.filter((p) => p.id === winner.id).reduce((n, p) => n + p.amount, 0),
  0,
);
const edit = {
  action: 'case',
  id: loser.id,
  revision: 0,
  due: '2027-01-01',
  priority: 'Urgent',
  note: 'private',
};
await run(edit);
await assert.rejects(run(edit));
assert.equal((await loser.get()).get('note'), undefined);
await assert.rejects(run({ action: 'operations' }, customer));
await loser
  .collection('files')
  .doc('qa')
  .set({
    customerId: 'person',
    fileCategory: 'customer_document',
    fileName: 'qa.pdf',
    orderId: loser.id,
  });
await run({
  action: 'document',
  id: loser.id,
  revision: 1,
  file: 'qa',
  result: 'Replace',
  reason: 'unclear',
});
const reply = {
  action: 'replyFile',
  id: loser.id,
  expected: 'qa.pdf — unclear',
  reply: 'new file',
  replacement: {
    fileName: 'file.pdf',
    mimeType: 'application/pdf',
    sizeBytes: 10,
    dataUrl: 'data:application/pdf;base64,JVBERi0xLjQKJQ==',
  },
};
await assert.rejects(run(reply, { uid: 'wrong' }));
await run(reply, customer);
await assert.rejects(run(reply, customer));
assert.equal((await loser.get()).get('uploadedFileCount'), 1);
console.log(
  'PASS: access, closure, UTR race, changed price, rejection, cash, full refund, IST ledger, case revision, private notes, review & replacement',
);
