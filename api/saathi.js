import { account, database, service } from './_firebase.js';
import { notify } from './_orderNotice.js';
import { allowPost, withinLimit } from './_guard.js';
import { sendWhatsApp } from './whatsapp-webhook.js';
import { getFirestore } from 'firebase-admin/firestore';
import { statusCard, site } from './_saathi.js';
import { createHash } from 'node:crypto';
const hash = (s) => createHash('sha256').update(s).digest('hex');
export async function desk(db, actor, b, send = sendWhatsApp) {
  if (!actor?.owner) return [403, {}];
  const sessions = db.collection('whatsappSessions');
  if (b.action === 'list') {
    const { docs } = await sessions
      .where('human', '==', true)
      .orderBy('__name__')
      .startAfter(/^\d{7,15}$/.test(b.after) ? b.after : '0000000')
      .limit(26)
      .get();
    return [
      200,
      {
        next: docs.length > 25 ? docs[24].id : null,
        items: docs.slice(0, 25).map((d) => {
          const s = d.data();
          return {
            id: d.id,
            name: s.name || 'Customer',
            service: s.serviceId || s.pending || s.recent || '',
            order: s.lastRef || s.ref || '',
            files: s.docsReceived || 0,
            chat: s.chat || [],
            requested: s.requested,
            open: s.lastInbound > Date.now() - 86340000,
          };
        }),
      },
    ];
  }
  const notify = b.action === 'status';
  if (!notify && !['reply', 'resume', 'pause'].includes(b.action)) return [400, {}];
  if (typeof b.id !== 'string') return [400, {}];
  if (notify ? !/^AOC-\d{8}-[A-Z0-9]{4}$/.test(b.id) : !/^\d{7,15}$/.test(b.id)) return [400, {}];
  if (
    b.action === 'reply' &&
    (typeof b.text !== 'string' ||
      !b.text.trim() ||
      b.text.length > 480 ||
      /\botp\b|password|ओटीपी/i.test(b.text))
  )
    return [400, {}];
  const job = await db.runTransaction(async (tx) => {
    let to = b.id,
      o;
    if (notify) {
      o = (await tx.get(db.doc('orders/' + b.id))).data();
      to = (await tx.get(db.doc('whatsappOrders/' + b.id))).data()?.customerWa;
      if (
        !/^\d{7,15}$/.test(to) ||
        !o ||
        o.customerId !== 'whatsapp-' + to ||
        o.orderNumber !== b.id
      )
        return { code: 404 };
    }
    const ref = sessions.doc(to),
      s = (await tx.get(ref)).data();
    if (!s) return { code: 404 };
    if (b.action === 'resume' || b.action === 'pause') {
      tx.update(ref, { human: b.action === 'pause', chat: [], aiUntil: 0, requested: Date.now() });
      return { code: 200 };
    }
    if (!notify && !s.human) return { code: 409 };
    if (!(s.lastInbound > Date.now() - 86340000) || s.lastInbound > Date.now())
      return { code: 409, error: 'WhatsApp window closed. Ask the customer to message first.' };
    if (notify && s.human) return { code: 409, error: 'Automation paused for handover.' };
    let text = notify ? '' : b.text.trim();
    if (notify) {
      const invoice = (await tx.get(db.doc('onlineInvoices/' + b.id))).data();
      const receipt = o.paymentStatus === 'Verified';
      const label =
        s.lang === 'hi'
          ? receipt
            ? 'रसीद देखें'
            : 'बिल देखें'
          : s.lang === 'en'
            ? receipt
              ? 'Receipt'
              : 'View bill'
            : receipt
              ? 'Receipt dekhein'
              : 'Bill dekhein';
      text = {
        kind: 'buttons',
        text: statusCard(b.id, o, s),
        art: receipt ? 'paid' : 'order',
        buttons: [
          { id: 'invoice:' + b.id, title: label },
          { id: 'human', title: s.lang === 'hi' ? 'मदद' : 'Help' },
        ],
      };
      if (receipt && /^[a-f0-9]{48}$/.test(invoice?.token || '')) {
        const url = site + '/#bill=' + invoice.token;
        text = { kind: 'url', url, body: text.text, cta: label, text: text.text + '\n' + url };
      }
    }

    const token = hash(
      JSON.stringify([to, text, notify ? o.updatedAt?.toMillis() : s.lastInbound]),
    );
    const event = db.doc('whatsappOutbound/' + token);
    const existing = (await tx.get(event)).data();
    if (existing) return { code: existing.state === 'accepted' ? 200 : 409 };
    tx.create(event, { at: Date.now(), by: actor.uid, state: 'pending', kind: b.action });
    return { text, to, event, ref, requested: s.requested };
  });
  if (job.code) return [job.code, { error: job.error || '' }];
  const status = await send(job.to, job.text).catch(() => 0);
  const ok = status >= 200 && status < 300;
  await db.runTransaction(async (tx) => {
    const data = (await tx.get(job.ref)).data();
    if (ok && !notify && data?.human && data.requested === job.requested)
      tx.update(job.ref, {
        chat: [...(data.chat || []), { by: 'Aditya', body: job.text, at: Date.now() }].slice(-12),
      });
    tx.update(job.event, { state: ok ? 'accepted' : status ? 'failed' : 'unknown' });
  });
  return [
    ok ? 200 : 502,
    ok ? {} : { error: 'Delivery not confirmed. Check Meta before retrying.' },
  ];
}
export async function reminders(db, send = sendWhatsApp) {
  const now = Date.now();
  const batch = await db
    .collection('whatsappSessions')
    .where('remindAt', '>', 0)
    .where('remindAt', '<=', now)
    .limit(30)
    .get();
  for (const row of batch.docs) {
    const lang = await db.runTransaction(async (tx) => {
      const s = (await tx.get(row.ref)).data();
      if (!s?.remindAt || s.remindAt > now) return null;
      tx.update(row.ref, { remindAt: null });
      if (
        !s.paused ||
        s.human ||
        s.stage !== 'collecting' ||
        !(s.started > now - 86340000) ||
        !(s.lastInbound > now - 86340000)
      )
        return null;
      return s.lang || 'mix';
    });
    if (lang)
      await send(row.id, {
        kind: 'buttons',
        text:
          lang === 'hi'
            ? 'आपका ड्राफ्ट अधूरा है। जारी रखें?'
            : lang === 'en'
              ? 'Your draft is incomplete. Continue?'
              : 'Aapka draft baaki hai. Jaari rakhein?',
        buttons: [{ id: 'resume', title: 'Continue' }],
      }).catch(() => {});
  }
}
// The website and the sender are separate deployments of this same Firebase app.
// Only forward a verified owner's request to the fixed production sender, which
// revalidates the ID token. Never forward cookies, guest traffic or redirects.
export async function ownerRelay(actor, token, body, request = fetch) {
  if (!actor?.owner) return [403, {}];
  if (!['list', 'pause', 'resume', 'status', 'reply'].includes(body?.action)) return [400, {}];
  const payload = JSON.stringify(body);
  if (payload.length > 2048) return [413, {}];
  const response = await request('https://aditya-online-centre.vercel.app/api/saathi', {
    method: 'POST',
    redirect: 'error',
    headers: {
      Authorization: 'Bearer ' + token,
      'Content-Type': 'application/json',
      'X-AOC-Relay': '1',
    },
    body: payload,
    signal: AbortSignal.timeout(18000),
  });
  if (!response.headers.get('content-type')?.includes('application/json'))
    return [response.ok ? 502 : response.status, {}];
  return [response.status, await response.json()];
}
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store');
  if (
    req.method === 'GET' &&
    process.env.CRON_SECRET &&
    req.headers.authorization === 'Bearer ' + process.env.CRON_SECRET &&
    process.env.WHATSAPP_BOT_ENABLED === 'true'
  ) {
    const app = service(await import('firebase-admin/app'));
    if (!app) return res.status(503).end();
    await reminders(getFirestore(app, database));
    return res.status(204).end();
  }
  if (req.method !== 'POST') return res.status(405).end();
  if (!allowPost(req, res, 'saathi', 35)) return;
  const token = /^Bearer (\S+)$/.exec(req.headers.authorization || '')?.[1];
  const actor = token && (await account(token).catch(() => null));
  if (req.body?.action === 'webReceipt') {
    if (!actor || !withinLimit('web-notice',actor.uid,10)) return res.status(403).end();
    if (process.env.VERCEL_ENV !== 'production') return res.status(503).end();
    const {id,consent,lang}=req.body;
    if (consent!==true || typeof id!=='string' || id.length>32) return res.status(400).end();
    try {
      if (process.env.WHATSAPP_BOT_ENABLED !== 'true') {
        if (req.headers['x-aoc-relay'] || (process.env.VERCEL_PROJECT_ID!=='prj_LEBEHYNWOw4DHDFt4nQUaBW9UMPv' && !['aditya-online-centre-jk87.vercel.app','adityaonlinecentre.dpdns.org'].includes(req.headers.host)))
          return res.status(503).end();
        const response=await fetch('https://aditya-online-centre.vercel.app/api/saathi',{
          method:'POST',redirect:'error',signal:AbortSignal.timeout(22000),
          headers:{Authorization:'Bearer '+token,'Content-Type':'application/json','X-AOC-Relay':'1'},
          body:JSON.stringify({action:'webReceipt',id,consent,lang:lang==='hi'?'hi':'en'}),
        });
        const accepted=response.ok && (await response.json()).state==='accepted';
        return res.status(200).json({state:accepted?'accepted':'unavailable'});
      }
      const app=service(await import('firebase-admin/app'));
      if (!app) return res.status(503).end();
      const state=await notify(getFirestore(app,database),actor,req.body,sendWhatsApp);
      return res.status(200).json({state});
    } catch {return res.status(503).end()}
  }
  if (!actor?.owner) return res.status(403).end();
  try {
    if (process.env.WHATSAPP_BOT_ENABLED !== 'true') {
      if (
        process.env.VERCEL_ENV !== 'production' ||
        req.headers['x-aoc-relay'] ||
        (process.env.VERCEL_PROJECT_ID !== 'prj_LEBEHYNWOw4DHDFt4nQUaBW9UMPv' &&
          req.headers.host !== 'aditya-online-centre-jk87.vercel.app')
      )
        return res.status(503).end();
      const [status, data] = await ownerRelay(actor, token, req.body);
      return res.status(status).json(data);
    }
    const app = service(await import('firebase-admin/app'));
    if (!app) return res.status(503).end();
    const [code, body] = await desk(getFirestore(app, database), actor, req.body || {});
    return res.status(code).json(body);
  } catch {
    return res.status(503).end();
  }
}
