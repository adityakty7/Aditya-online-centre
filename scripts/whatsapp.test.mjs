import assert from 'node:assert/strict';
import fs from 'node:fs';
import { initializeApp, deleteApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { initializeApp as webApp, deleteApp as closeWeb } from 'firebase/app';
import {
  connectFirestoreEmulator,
  getFirestore as webDb,
  doc,
  collection,
  getDocs,
  getDoc,
  updateDoc,
  serverTimestamp,
} from 'firebase/firestore';
import webhook, {
  processMessage,
  mapServiceDoc,
} from '../api/whatsapp-webhook.js';
import {
  OPERATOR_WA,
  menuListMessage,
  categoryServicesMessage,
} from '../api/_botcore.js';

const services = JSON.parse(
  fs.readFileSync('scripts/public-catalogue.json'),
).filter((s) => s.isActive !== false);
const catalog = { services: services.map((s) => mapServiceDoc(s.id, s)) };
const seen = new Set();
for (
  let i = 0;
  i < Math.ceil(new Set(services.map((s) => s.category)).size / 9);
  i++
) {
  const menu = menuListMessage(catalog, i);
  assert(menu.rows.length <= 10);
  for (const row of menu.rows.filter((r) => r.id.startsWith('cat:'))) {
    const key = row.id.slice(4);
    for (
      let j = 0;
      j < Math.ceil(services.filter((s) => s.category === key).length / 8);
      j++
    ) {
      const page = categoryServicesMessage(catalog, key, j);
      assert(page.rows.length <= 10);
      page.rows
        .filter((r) => services.some((s) => s.id === r.id))
        .forEach((r) => seen.add(r.id));
    }
  }
}
assert.equal(seen.size, services.length);
console.log('WhatsApp menus reachable:', seen.size);
if (!process.env.FIRESTORE_EMULATOR_HOST) process.exit(0);
assert.equal(process.env.FIRESTORE_EMULATOR_HOST, '127.0.0.1:8787');
const projectId = 'demo-centre',
  app = initializeApp({ projectId }),
  db = getFirestore(app);
const owner = webApp({ projectId }, 'owner'),
  admin = webDb(owner);
connectFirestoreEmulator(admin, '127.0.0.1', 8787, {
  mockUserToken: {
    sub: 'owner-qa',
    email: 'adityakty77@gmail.com',
    email_verified: true,
  },
});
let seq = 0;
const a = '910000000001',
  b = '910000000002';
const send = (from, input, id = 'demo-' + ++seq) =>
  processMessage(db, {
    from,
    input: typeof input === 'string' ? { text: input } : input,
    id,
    catalog,
    profileName: '',
  });
try {
  const svc = services.find((s) => s.id === 'srv-voter-registration-form6');
  await db.doc('services/' + svc.id).set(svc);
  for (const u of [a, b]) {
    for (const text of ['Hi', 'Demo Tester', 'Test Town', '12', '9000000000'])
      await send(u, text);
    assert((await db.doc('whatsappCustomers/' + u).get()).exists);
  }
  await send(a, { selectId: svc.id });
  await send(a, { invalidMedia: true });
  await send(a, { document: true, mediaId: '1' });
  await send(a, { document: true, mediaId: '1' });
  await send(a, 'DONE');
  const session = async () =>
    (await db.doc('whatsappSessions/' + a).get()).data();
  assert.equal((await session()).docsReceived, 1);
  assert.equal((await session()).stage, 'collecting');
  for (const mediaId of ['2', '3']) await send(a, { document: true, mediaId });
  const result = await Promise.all([
    send(a, 'DONE', 'same'),
    send(a, 'DONE', 'same'),
  ]);
  assert.equal(result.filter((x) => x.length).length, 1);
  const ref = (await session()).ref;
  const orders = (await getDocs(collection(admin, 'orders'))).docs.filter(
    (d) => d.data().customerId === 'whatsapp-' + a,
  );
  assert.equal(orders.length, 1);
  assert.equal(orders[0].id, ref);
  assert.equal(orders[0].data().uploadedFileCount, 0);
  assert.equal(orders[0].data().paymentStatus, 'Unpaid');
  assert(
    (
      await getDoc(doc(admin, 'orders', ref, 'history', 'wa-submitted'))
    ).exists(),
  );
  assert((await send(a, 'STATUS'))[0][1].text.includes(ref));
  assert(!(await send(b, ref))[0][1].text.includes(ref));
  await send(OPERATOR_WA, ref + ' PROCESS');
  const order = doc(admin, 'orders', ref);
  assert.equal((await getDoc(order)).data().status, 'Submitted');
  await updateDoc(order, {
    status: 'Under Review',
    updatedAt: serverTimestamp(),
  });
  assert((await send(a, 'STATUS'))[0][1].text.includes('Under Review'));
  await db.doc('orders/' + ref).update({ paymentStatus: 'Verified' });
  assert((await send(OPERATOR_WA, ref + ' PROCESS')).some(([to]) => to === a));
  assert.equal((await getDoc(order)).data().status, 'In Progress');
  console.log(
    'PASS: WhatsApp registration, document count, privacy, concurrent retry, admin list, history, payment gate and status sync',
  );
} finally {
  await closeWeb(owner);
  await deleteApp(app);
}

// Exercise the deployed adapter against the named local database. No Graph requests.
import { createHmac } from 'node:crypto';
import { database as namedDatabase } from '../api/_firebase.js';
const localApp = initializeApp({ projectId }, 'business');
const local = getFirestore(localApp, namedDatabase);
const originalFetch = globalThis.fetch,
  sent = [];
try {
  const service = services.find((s) => s.id === 'srv-voter-registration-form6');
  await local.doc('services/' + service.id).set(service);
  Object.assign(process.env, {
    WHATSAPP_BOT_ENABLED: 'true',
    WHATSAPP_PHONE_NUMBER_ID: 'demo',
    WHATSAPP_TOKEN: 'local',
    WHATSAPP_APP_SECRET: 'fake',
  });
  globalThis.fetch = async (url, opts) => {
    assert(String(url).startsWith('https://graph.facebook.com/'));
    sent.push(JSON.parse(opts.body));
    return { ok: true };
  };
  const event = async (phone, messages) => {
    const raw = Buffer.from(
      JSON.stringify({
        entry: [
          {
            changes: [
              {
                value: {
                  metadata: { phone_number_id: phone },
                  messages: messages.map((m, i) => ({
                    from: a,
                    id: 'local-' + i,
                    ...(typeof m === 'string'
                      ? { type: 'text', text: { body: m } }
                      : m),
                  })),
                },
              },
            ],
          },
        ],
      }),
    );
    const headers = {
      'x-hub-signature-256':
        'sha256=' + createHmac('sha256', 'fake').update(raw).digest('hex'),
    };
    let status;
    await webhook(
      {
        headers,
        method: 'POST',
        async *[Symbol.asyncIterator]() {
          yield raw;
        },
      },
      {
        setHeader() {},
        status(code) {
          status = code;
          return this;
        },
        json() {},
        end() {},
      },
    );
    assert.equal(status, 200);
  };
  const flow = [
    'Hi',
    'Demo Customer',
    'Test Town',
    '9000000000',
    { type: 'interactive', interactive: { list_reply: { id: service.id } } },
    { type: 'audio', audio: { id: 'wrong' } },
    'DONE',
    { type: 'image', image: { id: '1' } },
    { type: 'document', document: { id: '2', mime_type: 'application/pdf' } },
    { type: 'image', image: { id: '3' } },
    'DONE',
  ];
  await event('another', flow);
  assert.equal(sent.length, 0);
  await event('demo', flow);
  const count = sent.length;
  assert(sent.some((m) => m.text?.body.includes('Documents received: 0/3')));
  assert(sent.some((m) => m.text?.body.includes('Application confirmed')));
  await event('demo', flow);
  assert.equal(sent.length, count);
  assert.equal((await local.collection('orders').get()).size, 1);
  console.log(
    'PASS: signed webhook, correct business number, media validation, named database, mocked replies and redelivery',
  );
} finally {
  globalThis.fetch = originalFetch;
  await deleteApp(localApp);
}
