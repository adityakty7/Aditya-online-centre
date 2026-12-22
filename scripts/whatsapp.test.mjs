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
import webhook, { processMessage, mapServiceDoc } from '../api/whatsapp-webhook.js';
import { newRef, OPERATOR_WA, menuListMessage, categoryServicesMessage } from '../api/_botcore.js';

import { validName, indiaTime, waSummary, displayName } from '../src/utils/waOrder.js';
import { readPrivateFile } from '../api/wa-file.js';
import { createHash } from 'node:crypto';
import { closed, pending, exactOrder, isWhatsApp } from '../src/utils/waOrder.js';
const sample = {
  orderNumber: 'AOC-20261222-ABCD',
  status: 'Submitted',
  paymentStatus: 'Unpaid',
  priceInr: 40,
  customerId: 'whatsapp-910000000001',
};
const examples = JSON.parse(
  JSON.stringify([
    sample,
    { ...sample, orderNumber: 'AOC-20261222-DEFG', customerId: 'web' },
    { ...sample, orderNumber: 'AOC-20261222-HIJK', status: 'Cancelled' },
  ]),
);
assert.equal(
  examples.filter((o) => isWhatsApp(o) && exactOrder(o, sample.orderNumber.toLowerCase())).length,
  1,
);
assert.equal(examples.filter((o) => !closed(o)).length, 2);
assert.equal(examples.filter(pending).length, 2);
assert.equal(examples.filter(isWhatsApp).filter(pending).length, 1);
const midnight = '2026-12-21T22:12:00Z';
assert.match(newRef(new Date(midnight)), /^AOC-20261222-/);
assert.match(indiaTime(midnight), /22 Dec 2026.*03:42 IST/);
assert.equal(waSummary('Documents received: 2/1 (old)'), '2 received · minimum 1 required');
for (const greeting of ['Hi', 'Hello', 'हेलो', 'नमस्ते', 'Hi ji', '123']) assert(!validName(greeting));
for (const name of ['Li', 'Om', 'Al', 'अजय']) assert(validName(name));
assert(
  !displayName({
    customerId: 'whatsapp-910000000001',
    customerName: 'Hi',
  }).includes('Hi'),
);
const services = JSON.parse(fs.readFileSync('scripts/public-catalogue.json')).filter(
  (s) => s.isActive !== false,
);
const catalog = { services: services.map((s) => mapServiceDoc(s.id, s)) };
const seen = new Set();
for (let i = 0; i < Math.ceil(new Set(services.map((s) => s.category)).size / 9); i++) {
  const menu = menuListMessage(catalog, i);
  assert(menu.rows.length <= 10);
  for (const row of menu.rows.filter((r) => r.id.startsWith('cat:'))) {
    const key = row.id.slice(4);
    for (let j = 0; j < Math.ceil(services.filter((s) => s.category === key).length / 8); j++) {
      const page = categoryServicesMessage(catalog, key, j);
      assert(page.rows.length <= 10);
      page.rows.filter((r) => services.some((s) => s.id === r.id)).forEach((r) => seen.add(r.id));
    }
  }
}
assert.equal(seen.size, services.length);
console.log('WhatsApp menus reachable:', seen.size);
const { ownerRelay } = await import('../api/saathi.js');
let calls = 0;
const proxy = async (url, options) => {
  calls++;
  assert.equal(url, 'https://aditya-online-centre.vercel.app/api/saathi');
  assert.equal(options.redirect, 'error');
  assert.equal(options.headers.Authorization, 'Bearer fixture');
  assert.equal(options.headers['X-AOC-Relay'], '1');
  return Response.json({ items: [] });
};
assert.equal((await ownerRelay({}, 'fixture', { action: 'list' }, proxy))[0], 403);
assert.equal((await ownerRelay({ owner: true }, 'fixture', { action: 'unknown' }, proxy))[0], 400);
assert.equal(calls, 0);
assert.deepEqual(await ownerRelay({ owner: true }, 'fixture', { action: 'list' }, proxy), [
  200,
  { items: [] },
]);
assert.equal(calls, 1);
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
  const old = '910000000003';
  await db
    .doc('whatsappCustomers/' + old)
    .set({ name: 'Hi', address: 'Demo Town', mobile: '9000000000' });
  for (const t of ['Hi', 'Om', 'YES']) await send(old, t);
  assert.equal((await db.doc('whatsappCustomers/' + old).get()).data().name, 'Om');
  const svc = services.find((s) => s.id === 'srv-voter-registration-form6');
  await db.doc('services/' + svc.id).set(svc);
  for (const u of [a, b]) {
    for (const text of [
      'Hi',
      'Hi',
      'Hello',
      'नमस्ते',
      'register',
      'Li',
      'EDIT',
      'Demo Tester',
      'YES',
      'Test Town',
      '12',
      '9000000000',
    ])
      await send(u, text);
    assert.equal((await db.doc('whatsappCustomers/' + u).get()).data().name, 'Demo Tester');
  }
  await send(a, { selectId: svc.id });
  await send(a, { buttonId: 'start' });
  await send(a, { invalidMedia: true });
  await send(a, { document: true, mediaId: '1', source: { slot: 0, serviceId: svc.id } });
  await send(a, { document: true, mediaId: '1', source: { slot: 0, serviceId: svc.id } });
  await send(a, 'DONE');
  const session = async () => (await db.doc('whatsappSessions/' + a).get()).data();
  assert.equal((await session()).docsReceived, 1);
  assert.equal((await session()).stage, 'collecting');
  for (const mediaId of ['2', '3'])
    await send(a, { document: true, mediaId, source: { slot: +mediaId - 1, serviceId: svc.id } });
  const result = await Promise.all([send(a, 'DONE', 'same'), send(a, 'DONE', 'same')]);
  assert.equal(result.filter((x) => x.length).length, 1);
  const ref = (await session()).ref;
  const orders = (await getDocs(collection(admin, 'orders'))).docs.filter(
    (d) => d.data().customerId === 'whatsapp-' + a,
  );
  assert.equal(orders.length, 1);
  assert.equal(orders[0].id, ref);
  assert.equal(orders[0].data().uploadedFileCount, 0);
  assert.equal(orders[0].data().paymentStatus, 'Unpaid');
  assert((await getDoc(doc(admin, 'orders', ref, 'history', 'wa-submitted'))).exists());
  assert((await send(a, 'STATUS'))[0][1].text.includes(ref));
  assert(!(await send(b, ref))[0][1].text.includes(ref));
  const { business } = await import('../api/_business.js');
  const firstBill = (await send(a, 'pay'))[0][1];
  assert.equal(firstBill.kind, 'url');
  assert.match(firstBill.cta, /₹149/);
  await db
    .doc('settings/payment_config')
    .set({ isUpiConfigured: true, upiId: 'test@upi', payeeName: 'Test' });
  const readBill = () =>
    business(db, null, { action: 'verify', token: firstBill.url.split('#bill=')[1] });
  assert.equal((await readBill()).settings.upiId, 'test@upi');
  const transfer = 'UTR ' + ref + ' 847592174973';
  await send(b, transfer);
  assert.equal((await readBill()).checking, false);
  await send(a, transfer);
  assert.equal((await readBill()).checking, true);
  assert.equal((await readBill()).settings, null);
  assert.equal((await readBill()).paid, 0);
  await send(a, transfer);
  assert.equal((await db.doc('orders/' + ref).get()).get('paymentStatus'), 'Pending Verification');
  await db
    .doc('orders/' + ref)
    .update({ paymentStatus: 'Unpaid', status: 'Submitted', paymentUtr: '' });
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
  const { desk } = await import('../api/saathi.js');
  const { find } = await import('../api/_saathi.js');
  const c = '910000000009';
  const first = async (input) => (await send(c, input))[0][1];
  const state = async () => (await db.doc('whatsappSessions/' + c).get()).data();
  assert.equal((await first('Hi')).art, 'welcome');
  assert.equal((await state()).stage, 'menu');
  assert.equal((await first('language')).buttons.length, 3);
  await first({ buttonId: 'hi_lang' });
  assert.match((await first('हमरा निवास बनवावे के बा')).text, /निवास|आवासीय|Residence/i);
  assert.equal((await state()).pending, 'srv-bihar-residence-certificate');
  for (const [input, id] of [
    ['pan kho gaya', 'pan-correction-reprint'],
    ['jati banwana hai', 'bihar-caste-certificate'],
    ['job ke liye CV', 'modern-resume'],
    ['scholarship paisa nahi aaya', 'scholarship-correction-status'],
  ])
    assert.equal(find(input, catalog.services)[0].id, 'srv-' + id);
  assert.equal((await first('PAN card')).kind, 'list');
  await first('naya wala');
  assert.equal((await state()).pending, 'srv-pan-new-provider');
  assert.equal((await first({ selectId: svc.id })).art, 'voter');
  assert(!(await db.doc('whatsappCustomers/' + c).get()).exists);
  const oldFlow = process.env.WA_FLOW_ID;
  process.env.WA_FLOW_ID = 'test';
  const form = await first({ buttonId: 'start:' + svc.id });
  assert.equal(form.kind, 'flow');
  const flow = {
    name: 'Demo Customer',
    address: 'Test Town',
    mobile: '9000000000',
    flow_token: 'bad',
  };
  await first({ flow });
  assert(!(await state()).flowProfile);
  await first({ flow: { ...flow, flow_token: form.token } });
  await first({ buttonId: 'save_flow' });
  if (oldFlow) process.env.WA_FLOW_ID = oldFlow;
  else delete process.env.WA_FLOW_ID;
  assert.equal((await state()).stage, 'collecting');
  await first({ document: true, mediaId: 'demo', source: { slot: 0, serviceId: svc.id } });
  await first({ buttonId: 'replace' });
  await first({ selectId: 'replace:0' });
  await first({ document: true, mediaId: 'new', source: { slot: 0, serviceId: svc.id } });
  assert.deepEqual((await state()).mediaIds, ['new']);
  await first({ buttonId: 'later' });
  await first('Hi');
  assert.equal((await state()).docsReceived, 1);
  await first({ buttonId: 'resume' });
  await first('undo');
  assert.equal((await state()).docsReceived, 0);
  await first('help');
  await first('need assistance');
  assert.equal((await state()).human, true);
  const actor = { uid: 'demo-owner', owner: true };
  let replies = 0;
  const receive = async () => {
    replies++;
    return 200;
  };
  const reply = { action: 'reply', id: c, text: 'Hello' };
  assert.equal((await desk(db, {}, reply, receive))[0], 403);
  assert.equal((await desk(db, actor, reply, receive))[0], 409);
  await db.doc('whatsappSessions/' + c).update({ lastInbound: Date.now() });
  const [, inbox] = await desk(db, actor, { action: 'list' }, receive);
  assert.equal(inbox.items[0].chat[0].body, 'need assistance');
  await Promise.all([desk(db, actor, reply, receive), desk(db, actor, reply, receive)]);
  assert.equal(replies, 1);
  await desk(db, actor, { action: 'resume', id: c }, receive);
  assert(!(await state()).human);
  assert(!(await first('invoice')).text.includes('#bill='));
  const bill = (await send(a, 'invoice'))[0][1].text;
  assert.match(bill, /#bill=[a-f0-9]{48}/);
  assert.equal((await send(a, 'invoice'))[0][1].text, bill);
  await db.doc('orders/' + ref).update({ status: 'Delivered' });
  await send(b, { buttonId: 'rate:5' });
  assert(!(await db.doc('whatsappRatings/' + ref).get()).exists);
  await send(a, { buttonId: 'rate:5' });
  assert.equal((await db.doc('whatsappRatings/' + ref).get()).data().stars, 5);
  assert.equal((await first('refer')).art, 'refer');
  const { assist } = await import('../api/_saathiAI.js');
  const { reminders } = await import('../api/saathi.js');
  const sessionC = db.doc('whatsappSessions/' + c);
  await sessionC.update({ paused: true, remindAt: Date.now() - 1000 });
  await reminders(db, receive);
  await reminders(db, receive);
  assert.equal(replies, 2);
  await first('cancel');
  const savedFetch = globalThis.fetch;
  const aiKey = process.env.SAATHI_AI_KEY;
  let external = 0;
  try {
    process.env.SAATHI_AI_KEY = 'fixture';
    globalThis.fetch = async (url, options) => {
      assert.equal(url, 'https://api.openai.com/v1/chat/completions');
      assert.equal(JSON.parse(options.body).store, false);
      external++;
      return Response.json({ choices: [{ message: { content: '0' } }] });
    };
    const aiInput = { text: 'student stipend eligibility' };
    const msg = { timestamp: Math.ceil(Date.now() / 1000) + 30 };
    await assist(db, c, await state(), aiInput, catalog, msg);
    assert.equal(external, 0);
    await first('ai');
    await first({ buttonId: 'allow_text' });
    const before = await state();
    await assist(db, c, before, aiInput, catalog, msg);
    await assist(db, c, before, aiInput, catalog, msg);
    assert.equal(external, 1);
    assert.equal(aiInput.suggestion, catalog.services[0].id);
  } finally {
    globalThis.fetch = savedFetch;
    if (aiKey) process.env.SAATHI_AI_KEY = aiKey;
    else delete process.env.SAATHI_AI_KEY;
  }
  console.log(
    'PASS: Saathi finder, language, delayed registration, Flow token, draft, undo, owner, window, duplicate, bill, ratings and referral',
  );
} finally {
  await closeWeb(owner);
  await deleteApp(app);
}

// Exercise the deployed adapter against the named local database. No Graph requests.
import sharp from 'sharp';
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
  const bytes = Buffer.from('%PDF-1.4\n' + ' '.repeat(600000) + '%%EOF');
  const media = new Map([['222', bytes]]);
  for (const id of ['111', '333']) {
    const svg = Buffer.from(
      `<svg width="2100" height="2900" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="white"/><path d="M100 100L2000 2800 M100 2800L2000 100" stroke="black" stroke-width="${id === '111' ? 10 : 24}"/></svg>`,
    );
    media.set(id, await sharp(svg).png().toBuffer());
  }
  media.set('333', await sharp('public/assets/owner/aditya-kumar-blazer.jpg').png().toBuffer());
  const message = (id) => {
    const type = id === '222' ? 'document' : 'image';
    return {
      type,
      [type]: {
        id,
        sha256: createHash('sha256').update(media.get(id)).digest('base64'),
        mime_type: type === 'image' ? 'image/png' : 'application/pdf',
      },
    };
  };
  let confirmations = 0;
  globalThis.fetch = async (url, opts) => {
    const u = new URL(url);
    const id = u.pathname.split('/').pop();
    if (u.origin === 'https://graph.facebook.com' && media.has(id))
      return Response.json({
        id,
        mime_type: message(id)[message(id).type].mime_type,
        file_size: media.get(id).length,
        url: 'https://lookaside.fbsbx.com/' + id,
      });
    if (u.origin === 'https://lookaside.fbsbx.com') return new Response(media.get(id));
    assert(String(url).startsWith('https://graph.facebook.com/'));
    sent.push(JSON.parse(opts.body));
    if (sent.at(-1).interactive?.type === 'cta_url' && ++confirmations === 1)
      return { ok: false, status: 429 };
    return { ok: true };
  };
  const event = async (phone, messages, expected = 200) => {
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
                    ...(typeof m === 'string' ? { type: 'text', text: { body: m } } : m),
                  })),
                },
              },
            ],
          },
        ],
      }),
    );
    const headers = {
      'x-hub-signature-256': 'sha256=' + createHmac('sha256', 'fake').update(raw).digest('hex'),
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
    assert.equal(status, expected);
  };
  const flow = [
    'Hi',
    'register',
    'Demo Customer',
    'YES',
    'Test Town',
    '9000000000',
    { type: 'interactive', interactive: { list_reply: { id: service.id } } },
    { type: 'interactive', interactive: { button_reply: { id: 'start' } } },
    { type: 'audio', audio: { id: 'wrong' } },
    'DONE',
    { type: 'image', image: { id: '1' } },
    message('111'),
    message('111'),
    message('222'),
    message('333'),
    'DONE',
  ];
  await event('another', flow);
  assert.equal(sent.length, 0);
  await event('demo', flow, 503);
  const first = sent.length;
  await event('demo', flow);
  assert.equal(sent.length, first + 1);
  assert.equal(confirmations, 2);
  const count = sent.length;
  assert(sent.some((m) => m.text?.body.includes('Documents received: 0/3')));
  assert(
    sent.some(
      (m) =>
        m.interactive?.type === 'cta_url' && m.interactive.body.text.includes('Payment pending'),
    ),
  );
  await event('demo', flow);
  assert.equal(sent.length, count);
  const saved = await local.collection('orders').get();
  assert.equal(saved.size, 1);
  assert(sent.some((m) => m.interactive?.body?.text?.includes('File not counted')));
  assert.equal(saved.docs[0].get('uploadedFileCount'), 3);
  const files = await saved.docs[0].ref.collection('files').get();
  assert.equal(files.size, 3);
  assert.equal(files.docs[0].get('dataUrl'), '');
  const key = [
    saved.docs[0].id,
    files.docs.find((f) => f.get('mimeType') === 'application/pdf').id,
  ];
  assert.equal(await readPrivateFile(local, { owner: false }, ...key), null);
  assert.deepEqual(await readPrivateFile(local, { owner: true, uid: 'qa' }, ...key), bytes);
  assert.equal((await saved.docs[0].ref.collection('waAccess').get()).size, 1);
  assert.equal(
    (await saved.docs[0].ref.collection('history').where('actorUid', '==', 'wa-service').get())
      .size,
    0,
  );
  console.log('PASS: retry after 429, single order and verified private attachment');
  console.log(
    'PASS: signed webhook, correct business number, media validation, named database, mocked replies and redelivery',
  );
} finally {
  globalThis.fetch = originalFetch;
  await deleteApp(localApp);
}
