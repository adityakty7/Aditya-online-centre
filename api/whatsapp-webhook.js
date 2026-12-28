import { mobile, received } from './_orderNotice.js';
import { docsFor } from './_guide.js';
import { payable, paymentConfig } from './_waPay.js';
import { screen } from './_screen.js';
// Aditya Online Center — WhatsApp Cloud API webhook (Vercel serverless function).
// Receives customer messages, runs the bot core (./_botcore.js), stores sessions
// and orders in the website's Firestore database, and replies via the Graph API.
//
// Required Vercel env vars:
//   WHATSAPP_TOKEN            permanent system-user token (never expires)
//   WHATSAPP_PHONE_NUMBER_ID  e.g. the Meta test number id
//   WHATSAPP_VERIFY_TOKEN     any secret string; must match the Meta webhook config
//   FIREBASE_SERVICE_ACCOUNT  service-account JSON (single line) for Admin SDK
// Required for bot activation:
//   WHATSAPP_APP_SECRET       required for X-Hub-Signature-256 verification
import { dispatch, eventRef, readSource } from './_waDelivery.js';
import { randomBytes, createHmac, timingSafeEqual } from 'node:crypto';
import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { service as adminService, database as DATABASE_ID } from './_firebase.js';
import { saathi, site } from './_saathi.js';
import { defaults } from './_business.js';
import { assist } from './_saathiAI.js';
import { OPERATOR_WA, handleOperator } from './_botcore.js';

export const config = { api: { bodyParser: false } };

const GRAPH = 'https://graph.facebook.com/v22.0';
function db() {
  const app = adminService({ initializeApp, cert, getApps });
  if (!app) throw Error('Missing server credentials');
  return getFirestore(app, DATABASE_ID);
}

// Sends one bot message. Accepts a plain string (text) or a descriptor from
// the bot core: { kind: 'text' | 'list' | 'buttons', ... }.
export async function sendWhatsApp(to, message) {
  let payload;
  if (typeof message === 'string' || message.kind === 'text') {
    payload = {
      messaging_product: 'whatsapp',
      to,
      type: 'text',
      text: { body: typeof message === 'string' ? message : message.text },
    };
  } else if (message.kind === 'order-template') {
    payload = {
      messaging_product:'whatsapp',to,type:'template',
      template:{name:message.name,language:{code:message.language},
        components:[{type:'body',parameters:[{type:'text',text:message.id}]}]},
    };
  } else if (message.kind === 'url') {
    payload = {
      messaging_product: 'whatsapp',
      to,
      type: 'interactive',
      interactive: {
        type: 'cta_url',
        body: { text: message.body },
        action: { name: 'cta_url', parameters: { display_text: message.cta, url: message.url } },
      },
    };
  } else if (message.kind === 'flow') {
    payload = {
      messaging_product: 'whatsapp',
      to,
      type: 'interactive',
      interactive: {
        type: 'flow',
        body: { text: message.text },
        action: {
          name: 'flow',
          parameters: {
            flow_message_version: '3',
            flow_token: message.token,
            flow_id: process.env.WA_FLOW_ID,
            flow_cta: 'Enter details',
            flow_action: 'navigate',
            flow_action_payload: { screen: 'CONTACT' },
          },
        },
      },
    };
  } else if (message.kind === 'list') {
    payload = {
      messaging_product: 'whatsapp',
      to,
      type: 'interactive',
      interactive: {
        type: 'list',
        body: { text: message.body },
        action: {
          button: message.buttonText,
          sections: [{ title: message.sectionTitle, rows: message.rows }],
        },
      },
    };
  } else if (message.kind === 'buttons') {
    payload = {
      messaging_product: 'whatsapp',
      to,
      type: 'interactive',
      interactive: {
        type: 'button',
        ...(message.art
          ? { header: { type: 'image', image: { link: site + '/saathi/' + message.art + '.jpg' } } }
          : {}),
        body: { text: message.text },
        action: {
          buttons: message.buttons.map((b) => ({
            type: 'reply',
            reply: { id: b.id, title: b.title },
          })),
        },
      },
    };
  } else {
    return;
  }
  const res = await fetch(`${GRAPH}/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(8000),
  });
  if (res.status === 400 && message.kind === 'url') return sendWhatsApp(to, message.text);
  if (res.status === 400 && message.art) return sendWhatsApp(to, { ...message, art: null });
  if (res.status === 400 && message.kind === 'flow')
    return sendWhatsApp(to, 'Type CHAT for registration.');
  return res.ok ? 200 : res.status;
}

// Live catalog: services + category labels from the same Firestore data the
// website shows, so admin changes on the website reach the bot automatically.
// Cached for 5 minutes per warm instance; falls back to the built-in catalog.
let catalogCache = { at: 0, catalog: null };

export function mapServiceDoc(id, d) {
  let docs = [];
  try {
    const parsed = JSON.parse(d.documentRequirementsJson || '[]');
    if (Array.isArray(parsed)) {
      docs = parsed
        .filter((x) => x && (x.labelEn || x.labelHi))
        .sort((a, b) => (a.order || 0) - (b.order || 0))
        .map((x) => ({
          labelEn: x.labelEn || x.labelHi,
          labelHi: x.labelHi || x.labelEn,
          required: x.required !== false,
          maxSizeKb: Math.max(50, Math.min(500, Number(x.maxSizeKb) || 500)),
          docId: x.docId || '',
          instructionsEn: x.instructionsEn || '',
          instructionsHi: x.instructionsHi || '',
        }));
    }
  } catch {
    /* fall through to plain lists */
  }
  if (/^No files needed\|\|/i.test(d.requiredDocs || '') && !docs.length)
    d = { ...d, requiredDocsEn: [] };
  if (!docs.length && Array.isArray(d.requiredDocsEn) && d.requiredDocsEn.length) {
    docs = d.requiredDocsEn.map((label, i) => ({
      labelEn: label,
      labelHi: (d.requiredDocsHi && d.requiredDocsHi[i]) || label,
      required: true,
      maxSizeKb: 500,
    }));
  }
  if (!docs.length && typeof d.requiredDocs === 'string' && d.requiredDocs.trim()) {
    const [en, hi] = d.requiredDocs.split('||');
    const hindi = hi?.split(/[,;\n]+/);
    if (!/^No files needed/i.test(en))
      docs = en
        .split(/[,;\n]+/)
        .map((v) => v.trim())
        .filter(Boolean)
        .map((label, i) => ({
          labelEn: label,
          labelHi: hindi?.[i] || label,
          required: true,
          maxSizeKb: 500,
        }));
  }
  const minimize = [
    'srv-aadhaar-pan-update',
    'srv-scholarship-admission',
    'srv-citizen-form-support',
  ].includes(id);
  docs = docs.filter(
    (d) =>
      !(minimize || id === 'srv-hindi-english-typing') ||
      !['doc-aadhaar-card', 'doc-bank-passbook', 'doc-pan-card'].includes(d.docId),
  );
  for (const doc of docs) {
    if (
      minimize ||
      /\((optional|opt|वैकल्पिक)\)$/i.test(doc.labelEn) ||
      (id === 'srv-modern-resume' && /10th|matric/i.test(doc.labelEn))
    )
      doc.required = false;
    if (id.startsWith('srv-bihar-land-') && doc.docId === 'doc-handwritten-draft') {
      doc.labelEn = 'Relevant land record (redacted)';
      doc.labelHi = 'संबंधित भूमि रिकॉर्ड (निजी जानकारी ढकें)';
    }
  }
  return {
    id,
    unknown: !docs.length && !/^No files needed\|\|/i.test(d.requiredDocs || ''),
    portal:
      String(d.instructionsEn || '')
        .match(/https:\/\/[a-z0-9.-]+\.(?:gov|nic)\.in\/[^\s]*/i)?.[0]
        ?.slice(0, 150) || '',
    category: d.category || 'other',
    titleEn: d.titleEn || d.titleHi || id,
    titleHi: d.titleHi || d.titleEn || id,
    priceInr: Number(d.priceInr) || 0,
    minPriceInr: Number(d.minPriceInr) || undefined,
    maxPriceInr: Number(d.maxPriceInr) || undefined,
    estimatedTimeEn: d.estimatedTimeEn || '',
    estimatedTimeHi: d.estimatedTimeHi || d.estimatedTimeEn || '',
    featured: d.featured === true,
    docs,
  };
}

async function loadCatalog(database) {
  const now = Date.now();
  if (catalogCache.catalog && now - catalogCache.at < 5 * 60 * 1000) return catalogCache.catalog;
  try {
    const [svcSnap, catSnap] = await Promise.all([
      database.collection('services').get(),
      database
        .collection('categories')
        .get()
        .catch(() => null),
    ]);
    const services = svcSnap.docs
      .map((doc) => ({ id: doc.id, data: doc.data() || {} }))
      .filter(({ data }) => data.isActive !== false && (data.titleEn || data.titleHi))
      .map(({ id, data }) => mapServiceDoc(id, data))
      .sort((a, b) => b.featured - a.featured || a.titleEn.localeCompare(b.titleEn));
    if (!services.length) return { services: [], categories: {} };
    const categories = {};
    if (catSnap) {
      for (const doc of catSnap.docs) {
        const d = doc.data() || {};
        if (d.key && d.key !== 'all')
          categories[d.key] = {
            labelEn: d.labelEn || '',
            labelHi: d.labelHi || '',
          };
      }
    }
    const catalog = { services, categories };
    catalogCache = { at: now, catalog };
    return catalog;
  } catch (err) {
    throw Error('Catalog unavailable');
  }
}

// Store implementation over Firestore (Admin SDK bypasses security rules).
function makeStore(database, tx, work) {
  return {
    async referral() {
      return (await tx.get(database.doc('businessSettings/referrals'))).data() || defaults;
    },
    async invoice(id, uid) {
      const ref = database.doc('onlineInvoices/' + id),
        saved = work.orderId === id ? null : (await tx.get(ref)).data();
      if (saved) return saved.token;
      const token = randomBytes(24).toString('hex');
      tx.create(ref, { token });
      tx.create(database.doc('billLinks/' + token), { online: true, id, uid });
      return token;
    },
    async reportPayment(id, o, utr) {
      if (
        !payable(o) ||
        !paymentConfig((await tx.get(database.doc('settings/payment_config'))).data())
      )
        return false;
      const order = database.doc('orders/' + id);
      const other = await tx.get(
        database.collection('orders').where('paymentUtr', '==', utr).limit(2),
      );
      if (other.docs.some((x) => x.id !== id) || utr === o.paymentUtr) return false;
      tx.update(order, {
        paymentUtr: utr,
        paymentStatus: 'Pending Verification',
        status: 'Payment Verification',
        updatedAt: FieldValue.serverTimestamp(),
      });
      const event = order.collection('history').doc();
      tx.create(event, {
        historyId: event.id,
        orderId: id,
        customerId: o.customerId,
        status: 'Payment Verification',
        note: 'WhatsApp UPI reference received for manual review',
        actorUid: o.customerId,
        actorRole: 'customer',
        actorName: 'WhatsApp customer',
        createdAt: FieldValue.serverTimestamp(),
      });
      return true;
    },
    async rate(id, stars) {
      tx.set(database.doc('whatsappRatings/' + id), { stars, at: FieldValue.serverTimestamp() });
    },
    async getOrder(ref) {
      const snap = await tx.get(database.doc(`orders/${ref}`));
      if (!snap.exists) return null;
      const idx = await tx.get(database.doc(`whatsappOrders/${ref}`));
      return {
        ...snap.data(),
        customerWa: idx.exists ? idx.data().customerWa : null,
      };
    },
    async saveProfile(wa, profile) {
      const ref = database.doc(`whatsappCustomers/${wa}`);
      const snap = await tx.get(ref);
      tx.set(
        ref,
        {
          name: profile.name,
          address: profile.address,
          mobile: profile.mobile,
          wa,
          updatedAt: FieldValue.serverTimestamp(),
          ...(snap.exists ? {} : { createdAt: FieldValue.serverTimestamp() }),
        },
        { merge: true },
      );
    },
    async createOrder(
      ref,
      {
        service,
        customerWa,
        customerName,
        customerPhone,
        customerLocation,
        docsReceived,
        docsRequired,
        sources,
      },
    ) {
      work.orderId = ref;
      sources.forEach((source, index) =>
        work.files.push({
          kind: 'file',
          payload: {
            fileId: 'wa-' + randomBytes(16).toString('hex'),
            orderId: ref,
            customerId: 'whatsapp-' + customerWa,
            index: index + 1,
            source,
          },
        }),
      );
      const orderFields = {
        orderNumber: ref,
        customerId: `whatsapp-${customerWa}`,
        customerName: String(customerName || 'WhatsApp Customer').slice(0, 100),
        customerPhone: customerPhone || customerWa,
        customerEmail: '',
        customerLocation: String(customerLocation || '').slice(0, 120),
        serviceId: service.id,
        serviceTitleEn: service.titleEn,
        serviceTitleHi: service.titleHi,
        serviceCategory: service.category,
        priceInr: service.priceInr,
        estimatedCompletion: service.estimatedTimeEn,
        formResponsesSummary: `WhatsApp · Manual document review required. ${docsReceived} received · minimum ${docsRequired} required.`,
        customerNotes: 'Order placed via WhatsApp bot',
        status: 'Submitted',
        paymentStatus: 'Unpaid',
        paymentUtr: '',
        adminNote: '',
        missingInfoRequest: '',
        customerInfoReply: '',
        uploadedFileCount: 0,
        hasDeliverable: false,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      };
      const order = database.doc(`orders/${ref}`);
      const current = await tx.get(database.doc('services/' + service.id));
      const data = current.data();
      if (
        !data ||
        data.isActive === false ||
        Number(data.priceInr) !== service.priceInr ||
        JSON.stringify(mapServiceDoc(service.id, data).docs) !== JSON.stringify(service.docs)
      ) {
        catalogCache = { at: 0, catalog: null };
        throw Error('Service changed');
      }
      tx.create(order, orderFields);
      tx.create(order.collection('history').doc('wa-submitted'), {
        historyId: 'wa-submitted',
        orderId: ref,
        customerId: orderFields.customerId,
        status: 'Submitted',
        note: 'Submitted via WhatsApp',
        actorUid: orderFields.customerId,
        actorRole: 'customer',
        actorName: orderFields.customerName,
        createdAt: FieldValue.serverTimestamp(),
      });
      tx.create(database.doc(`whatsappOrders/${ref}`), {
        ref,
        customerWa,
        serviceId: service.id,
        createdAt: FieldValue.serverTimestamp(),
      });
    },
    async setOrderStatus(ref, status) {
      tx.update(database.doc(`orders/${ref}`), {
        status,
        updatedAt: FieldValue.serverTimestamp(),
      });
    },
  };
}

async function readRawBody(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 3 * 1024 * 1024) return null;
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

function signatureValid(rawBody, header) {
  const secret = process.env.WHATSAPP_APP_SECRET;
  if (!secret) return false;
  if (typeof header !== 'string' || !/^sha256=[a-f0-9]{64}$/.test(header)) return false;
  const expected = createHmac('sha256', secret).update(rawBody).digest('hex');
  const given = header.slice('sha256='.length);
  try {
    return timingSafeEqual(Buffer.from(expected), Buffer.from(given));
  } catch {
    return false;
  }
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'GET') {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    const mode = req.query['hub.mode'];
    const token = req.query['hub.verify_token'];
    const challenge = req.query['hub.challenge'];
    if (mode === 'subscribe' && token && token === process.env.WHATSAPP_VERIFY_TOKEN) {
      res.status(200).send(challenge);
    } else {
      res.status(403).send('verification failed');
    }
    return;
  }
  if (req.method !== 'POST') {
    res.status(405).send('method not allowed');
    return;
  }

  if (
    process.env.WHATSAPP_BOT_ENABLED !== 'true' ||
    !process.env.WHATSAPP_APP_SECRET ||
    !process.env.WHATSAPP_PHONE_NUMBER_ID ||
    !process.env.WHATSAPP_TOKEN
  ) {
    res.status(503).send('WhatsApp bot unavailable');
    return;
  }

  const raw = await readRawBody(req);
  if (!raw) return res.status(413).end();
  if (!signatureValid(raw, req.headers['x-hub-signature-256'])) {
    res.status(401).send('bad signature');
    return;
  }

  try {
    let retry = false;
    const payload = JSON.parse(raw.toString('utf8'));
    const database = db();

    for (const entry of payload.entry || []) {
      for (const change of entry.changes || []) {
        const value = change.value || {};
        if (value.metadata?.phone_number_id !== process.env.WHATSAPP_PHONE_NUMBER_ID) continue;
        const contacts = value.contacts || [];
        for (const msg of value.messages || []) {
          const from = msg.from;
          if (!/^\d{7,15}$/.test(from) || !msg.id) continue;
          const profileName = (contacts.find((c) => c.wa_id === from) || {}).profile?.name || '';
          let input;
          if (msg.type === 'text') {
            input = { text: msg.text?.body || '' };
          } else if (msg.type === 'interactive' && msg.interactive?.nfm_reply) {
            try {
              input = { flow: JSON.parse(msg.interactive.nfm_reply.response_json) };
            } catch {
              input = { invalidMedia: true };
            }
          } else if (msg.type === 'audio') {
            input = { audio: true };
          } else if (msg.type === 'interactive' && msg.interactive?.list_reply) {
            input = { selectId: msg.interactive.list_reply.id };
          } else if (msg.type === 'interactive' && msg.interactive?.button_reply) {
            input = { buttonId: msg.interactive.button_reply.id };
          } else if (
            msg.type === 'image' ||
            (msg.type === 'document' &&
              /^(application\/pdf|image\/(jpeg|png))$/i.test(msg.document?.mime_type))
          ) {
            const media = msg[msg.type];
            input = {
              document: true,
              mediaId: media?.sha256 || media?.id,
              source:
                media?.id && media?.sha256
                  ? {
                      id: String(media.id),
                      hash: media.sha256,
                      mime: media.mime_type || '',
                    }
                  : null,
            };
          } else {
            input = { invalidMedia: true };
          }
          const catalog = await loadCatalog(database);
          // Check before counting. Keep no unsubmitted file bytes in storage.
          // On Done the worker re-fetches and verifies the exact same digest.
          if (
            (input.document || input.audio || (process.env.SAATHI_AI_KEY && input.text && !/^AOC RECEIPT /i.test(input.text.trim()))) &&
            !(await eventRef(database, msg.id).get()).exists
          ) {
            const session = (await database.doc('whatsappSessions/' + from).get()).data();
            if (
              input.document &&
              session?.stage === 'collecting' &&
              !session.paused &&
              !session.human &&
              session.sourceNoticeShown &&
              !session.mediaIds?.includes(input.mediaId) &&
              (session.mediaIds?.length || 0) < 20
            ) {
              const service = catalog.services.find((s) => s.id === session.serviceId);
              const slot = session.replaceSlot ?? (session.mediaIds?.length || 0);
              const req = service && docsFor(service)[slot];
              if (input.source) {
                Object.assign(input.source, {
                  slot,
                  serviceId: session.serviceId,
                  label: req?.labelEn || '',
                  kb: req?.maxSizeKb || 500,
                });
              }
              const file = input.source && (await readSource(input.source));
              if (!file) input = { rejectedFile: true };
              else if (file.mimeType === 'image/jpeg') {
                const reason = await screen(file.bytes, req?.labelEn || '');
                if (reason) input = { screenError: reason };
                else await assist(database, from, session, input, catalog, msg, file.bytes);
              } else if (/passport.size photo/i.test(req?.labelEn))
                input = { screenError: 'portrait' };
            } else if (input.document) input = { rejectedFile: true };
            else if (!input.document) await assist(database, from, session, input, catalog, msg);
          }
          await processMessage(database, {
            sentAt: Number(msg.timestamp) * 1000,
            from,
            input,
            profileName,
            catalog,
            id: msg.id,
          });
          if (await dispatch(database, eventRef(database, msg.id), sendWhatsApp)) retry = true;
        }
      }
    }
    if (retry) return res.status(503).end();
  } catch {
    console.error('WhatsApp event could not be processed');
    return res.status(503).end();
  }
  res.status(200).json({ ok: true });
}

// Keep retries and concurrent deliveries atomic. External sends happen after commit.
export async function processMessage(database, { from, input, profileName, catalog, id, sentAt }) {
  const marker = eventRef(database, id);
  return database.runTransaction(async (tx) => {
    if ((await tx.get(marker)).exists) return [];
    const work = { files: [], orderId: null };
    const store = makeStore(database, tx, work);
    const finish = (messages) => {
      tx.create(marker, {
        jobs: [
          ...messages.map(([to, message]) => ({
            kind: 'reply',
            role: to === from ? 'customer' : 'operator',
            payload: { to, message },
          })),
          ...work.files,
        ].map((job) => ({
          ...job,
          orderId: work.orderId,
          attempts: 0,
          state: 'pending',
        })),
        createdAt: FieldValue.serverTimestamp(),
        expiresAt: new Date(Date.now() + 8 * 86400000),
      });
      return messages;
    };
    // Operator commands only when the message matches the exact command
    // format; anything else from the operator number is treated as a
    // normal customer message (lets the owner test the bot himself).
    if (from === OPERATOR_WA && input.text) {
      const r = await handleOperator(store, input.text);
      if (r.matched) {
        return finish([
          ...(r.notify ? [[r.notify.to, r.notify.text]] : []),
          ...(r.ack ? [[from, r.ack]] : []),
        ]);
      }
    }

    const sessionRef = database.doc(`whatsappSessions/${from}`);
    const snap = await tx.get(sessionRef);
    const session = snap.exists
      ? snap.data()
      : {
          stage: 'register_start',
          serviceId: null,
          docsReceived: 0,
          ref: null,
          name: '',
        };
    // A customer can request a copy without a template. Preserve the current bot draft.
    const request = /^AOC RECEIPT (AOC-\d{8}-[A-Z0-9]{4}) (HI|EN)$/i.exec(input.text?.trim() || '');
    if (request) {
      const orderId=request[1].toUpperCase(), hi=request[2].toUpperCase()==='HI';
      const order=(await tx.get(database.doc('orders/'+orderId))).data();
      const matches=order?.orderNumber===orderId && mobile(order.customerPhone)===from &&
        order.status==='Submitted' && !order.customerId?.startsWith('whatsapp-');
      if (Number.isFinite(sentAt) && sentAt>0)
        tx.set(sessionRef,{...session,lastInbound:Math.max(session.lastInbound||0,Math.min(Date.now(),sentAt)),updatedAt:FieldValue.serverTimestamp()});
      return finish([[from,matches ? received(orderId,hi) : (hi
        ? 'इस नंबर से पुष्टि नहीं हो सकी। वेबसाइट पर ऑर्डर की स्थिति देखें।'
        : 'Unable to confirm with this number. Check Track order on the website.')]]);
    }
    // Browsing is anonymous. Registration begins only after an explicit choice.
    if (!session.registered) {
      const profSnap = await tx.get(database.doc(`whatsappCustomers/${from}`));
      if (profSnap.exists) {
        const p = profSnap.data();
        session.registered = true;
        session.profile = {
          name: p.name,
          address: p.address,
          mobile: p.mobile,
        };
        session.name = p.name;
        if (session.stage === 'register_start') session.stage = 'menu';
      }
    }
    if (session.flowAt && Date.now() - session.flowAt > 900000) {
      delete session.flowProfile;
      delete session.flowToken;
    }
    if (Number.isFinite(sentAt) && sentAt > 0)
      session.lastInbound = Math.max(session.lastInbound || 0, Math.min(Date.now(), sentAt));
    const { replies, operatorNotices } = await saathi(
      store,
      session,
      input,
      from,
      profileName,
      catalog,
    );
    tx.set(sessionRef, { ...session, updatedAt: FieldValue.serverTimestamp() });
    return finish([
      ...replies.map((r) => [from, r]),
      ...operatorNotices.map((n) => [OPERATOR_WA, n]),
    ]);
  });
}
