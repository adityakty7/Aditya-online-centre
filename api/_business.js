import { randomBytes, createHash } from 'node:crypto';
import { FieldValue } from 'firebase-admin/firestore';

export const defaults = { enabled: true, minimum: 100, reward: 10, discount: 5 };
const day = 86400000;
export class InputError extends Error {}
function check(ok, msg = 'Invalid request') {
  if (!ok) throw new InputError(msg);
}
function integer(n, max = 1000000, min = 0) {
  check(Number.isSafeInteger(n) && n >= min && n <= max, 'Check amount or quantity');
  return n;
}
function label(s, max = 80) {
  check(
    typeof s === 'string' && s.trim() && s.length <= max && !/[\u0000-\u001f\u007f]/.test(s),
    'Check text fields',
  );
  return s.trim();
}
const token = () => randomBytes(24).toString('hex');
const key = (s) => createHash('sha256').update(s).digest('hex');
const idPattern = /^[a-zA-Z0-9_-]{4,40}$/;
const rows = (s) => s.docs.map((d) => d.data());
export const istDate = (ms) => new Date(ms + 19800000).toISOString().slice(0, 10);
const methods = ['Cash', 'UPI', 'Other'];

export function manual(input, now) {
  const customer = label(input.customer),
    phone = input.phone || '';
  check(
    typeof phone === 'string' && (!phone || /^\d{10}$/.test(phone)),
    'Enter a 10-digit mobile number',
  );
  check(Array.isArray(input.items) && input.items.length && input.items.length <= 25, 'Add 1–25 items');
  const items = input.items.map((i) => ({
    name: label(i?.name),
    qty: integer(i.qty, 10000, 1),
    rate: integer(i.rate),
    government: i.government === true,
  }));
  const gross = items.reduce((n, i) => n + i.rate * i.qty, 0);
  const govt = items.filter((i) => i.government).reduce((n, i) => n + i.rate * i.qty, 0);
  const discount = integer(input.discount, gross - govt);
  const total = integer(gross - discount, 10000000, 1);
  const paid = integer(input.paid, total);
  check(methods.includes(input.method));
  return {
    customer,
    phone,
    items,
    discount,
    total,
    paid,
    created: now,
    voided: false,
    payments: paid ? [{ amount: paid, method: input.method, at: now }] : [],
  };
}

// Rebuild spendable credit from live source orders. Cancelled spend restores its
// original expiry. A reversed earned credit already spent offsets future credits.
export function wallet(events, now) {
  const lots = [];
  let debt = 0;
  for (const e of [...events].sort((a, b) => a.at - b.at || b.amount - a.amount)) {
    if (e.state !== 'Earned' && e.state !== 'Used') continue;
    if (e.amount > 0) {
      const offset = Math.min(debt, e.amount);
      debt -= offset;
      lots.push({ expires: e.at + 90 * day, left: e.amount - offset });
    } else {
      let due = -e.amount;
      for (const lot of lots) {
        if (lot.expires <= e.at) continue;
        const used = Math.min(lot.left, due);
        due -= used;
        lot.left -= used;
      }
      debt += due;
    }
  }
  const active = lots.filter((l) => l.left > 0 && l.expires > now);
  return { balance: active.reduce((n, l) => n + l.left, 0), debt, nextExpiry: active[0]?.expires || 0 };
}
const fields = [
  'orderNumber',
  'status',
  'paymentStatus',
  'customerId',
  'priceInr',
  'updatedAt',
  'createdAt',
  'customerPhone',
];
async function statuses(db, tx, entries) {
  const out = [];
  for (let i = 0; i < entries.length; i += 100) {
    const docs = await tx.getAll(
      ...entries.slice(i, i + 100).map((e) => db.collection('orders').doc(e.id)),
      { fieldMask: fields },
    );
    for (const d of docs) {
      const row = entries[out.length],
        order = d.data();
      let state = 'Pending',
        at = row.at;
      if (
        !order ||
        order.customerId !== row.uid ||
        order.status === 'Cancelled' ||
        order.paymentStatus === 'Refunded'
      )
        state = 'Reversed';
      else if (row.kind === 'use') state = 'Used';
      else if (row.blocked || row.net !== order.priceInr) state = 'Review';
      else if (order.paymentStatus === 'Verified' && ['Completed', 'Delivered'].includes(order.status)) {
        state = 'Earned';
        const history = rows(
          await tx.get(d.ref.collection('history').select('actorRole', 'status', 'createdAt')),
        );
        at = Math.min(
          ...history
            .filter((h) => h.actorRole === 'admin' && ['Completed', 'Delivered'].includes(h.status))
            .map((h) => h.createdAt.toMillis()),
          order.updatedAt.toMillis(),
        );
      }
      out.push({ ...row, state, at });
    }
  }
  return out;
}
async function credits(db, tx, uid, now) {
  const entries = rows(await tx.get(db.collection('offers').where('beneficiary', '==', uid)));
  const events = (await statuses(db, tx, entries))
    .map(({ amount, state, at }) => ({ amount, state, at }))
    .sort((a, b) => b.at - a.at);
  return { ...wallet(events, now), events };
}
const amountOff = (balance, price) => Math.min(balance, Math.floor(price / 5));
const phoneKey = (phone) => key(phone.replace(/\D/g, '').slice(-10));

async function applyOffer(db, tx, uid, b, config, now) {
  const ref = db.collection('orders').doc(b.id),
    offerRef = db.collection('offers').doc(b.id);
  const order = (await tx.get(ref)).data();
  check(order && order.orderNumber === b.id && order.customerId === uid, 'Order unavailable');
  const previous = (await tx.get(offerRef)).data();
  if (previous) {
    check(previous.uid === uid);
    return { net: order.priceInr };
  }
  check(
    config.enabled &&
      order.status === 'Submitted' &&
      order.paymentStatus === 'Unpaid' &&
      !order.paymentUtr,
    'This order is not eligible',
  );
  const price = integer(order.priceInr, 100000, 1);
  check(price === b.price, 'Price changed');
  check(typeof order.serviceId === 'string' && /^[\w-]+$/.test(order.serviceId));
  const service = (await tx.get(db.collection('services').doc(order.serviceId))).data();
  check(service?.isActive && service.priceInr === price, 'Service fee changed');
  let entry;
  if (b.code) {
    check(typeof b.code === 'string' && /^AOC[A-F0-9]{10}$/.test(b.code), 'Invalid referral code');
    const inviter = (await tx.get(db.collection('inviteCodes').doc(b.code))).data()?.uid;
    check(inviter && inviter !== uid, 'Invalid or own referral code');
    check(price >= config.minimum, 'Below referral minimum');
    const orders = rows(
      await tx.get(
        db.collection('orders').where('customerId', '==', uid).select('orderNumber').limit(2),
      ),
    );
    check(orders.length === 1 && orders[0].orderNumber === b.id, 'First order only');
    const phone = phoneKey(order.customerPhone);
    const past = await tx.get(
      db.collection('orders').where('customerId', '==', inviter).select('customerPhone'),
    );
    check(
      !past.docs.some((d) => phoneKey(d.get('customerPhone') || '') === phone),
      'Check mobile number',
    );
    const profile = (await tx.get(db.collection('users').doc(inviter))).data();
    check(
      order.customerPhone.replace(/\D/g, '').length >= 10 && phone !== phoneKey(profile?.phone || ''),
      'Check mobile number',
    );
    const claims = [key('customer:' + uid), phone].map((k) => db.collection('inviteClaims').doc(k));
    for (const claim of claims) check(!(await tx.get(claim)).exists, 'Referral already used');
    entry = {
      kind: 'invite',
      beneficiary: inviter,
      code: b.code,
      amount: config.reward,
      off: config.discount,
    };
    for (const claim of claims) tx.create(claim, { id: b.id });
  } else {
    // Serialize spends even when two requests target different orders.
    const lock = db.collection('walletLocks').doc(uid);
    await tx.get(lock);
    const { balance } = await credits(db, tx, uid, now);
    tx.set(lock, { revision: FieldValue.increment(1) }, { merge: true });
    const off = amountOff(balance, price);
    entry = { kind: 'use', amount: -off, off, beneficiary: uid };
  }
  check(entry.off > 0 && entry.off === b.off && entry.off < price, 'Offer changed. Check your balance.');
  const net = price - entry.off;
  tx.create(offerRef, { ...entry, net, uid, id: b.id, at: now });
  tx.update(ref, { priceInr: net, updatedAt: FieldValue.serverTimestamp() });
  const log = ref.collection('history').doc();
  tx.create(log, {
    historyId: log.id,
    orderId: b.id,
    customerId: uid,
    status: order.status,
    note: (b.code ? 'Referral discount' : 'Wallet credit') + ' ₹' + entry.off + ' · ₹' + net + ' due',
    actorUid: uid,
    actorRole: 'customer',
    actorName: 'Aditya Online Centre',
    createdAt: FieldValue.serverTimestamp(),
  });
  return { net };
}

export async function business(db, actor, b) {
  const now = Date.now(),
    uid = actor?.uid,
    admin = actor?.owner === true;
  const { action, id } = b;
  const invoices = db.collection('counterInvoices'),
    links = db.collection('billLinks'),
    offers = db.collection('offers');
  const settings = db.doc('businessSettings/referrals');
  if (action === 'verify') {
    check(typeof b.token === 'string' && /^[a-f0-9]{48}$/.test(b.token));
    const link = (await links.doc(b.token).get()).data();
    check(link, 'Invoice not found');
    if (link.online) {
      const order = (await db.collection('orders').doc(link.id).get()).data();
      check(order && order.customerId === link.uid, 'Invoice not found');
      return {
        id: link.id,
        total: order.priceInr,
        paid: order.paymentStatus === 'Verified' ? order.priceInr : 0,
        voided: order.status === 'Cancelled',
        date: istDate(order.createdAt.toMillis()),
      };
    }
    const bill = (await invoices.doc(link.id).get()).data();
    check(bill, 'Invoice not found');
    return {
      id: bill.id,
      total: bill.total,
      paid: bill.paid,
      voided: bill.voided,
      date: istDate(bill.created),
    };
  }
  check(uid, 'Sign in required');
  if (['apply', 'invoice', 'review'].includes(action))
    check(typeof id === 'string' && idPattern.test(id));
  if (action === 'invoice') {
    return db.runTransaction(async (tx) => {
      const o = (await tx.get(db.collection('orders').doc(id))).data();
      check(o && (o.customerId === uid || admin), 'Order unavailable');
      const meta = db.collection('onlineInvoices').doc(id);
      const saved = (await tx.get(meta)).data();
      const deal = (await tx.get(offers.doc(id))).data();
      const code = saved?.token || token();
      if (!saved) {
        tx.create(meta, { token: code });
        tx.create(links.doc(code), { online: true, id, uid: o.customerId });
      }
      return {
        token: code,
        net: o.priceInr,
        off: deal?.off || 0,
        kind: deal?.kind || '',
        status: o.status,
        payment: o.paymentStatus,
        created: o.createdAt.toMillis(),
      };
    });
  }
  if (['wallet', 'apply'].includes(action))
    return db.runTransaction(async (tx) => {
      const config = (await tx.get(settings)).data() || defaults;
      if (action === 'apply') return applyOffer(db, tx, uid, b, config, now);
      const ref = db.collection('invites').doc(uid);
      const code = (await tx.get(ref)).data()?.code;
      const credit = await credits(db, tx, uid, now);
      const result = { config, ...credit, code: code || '' };
      if (config.enabled && typeof b.code === 'string' && /^AOC[A-F0-9]{10}$/.test(b.code)) {
        const owner = (await tx.get(db.collection('inviteCodes').doc(b.code))).data()?.uid;
        result.valid = !!owner && owner !== uid;
      }
      if (config.enabled && !code) {
        result.code = 'AOC' + randomBytes(5).toString('hex').toUpperCase();
        tx.create(ref, { code: result.code });
        tx.create(db.collection('inviteCodes').doc(result.code), { uid });
      }
      return result;
    });
  check(admin, 'Owner access required');
  if (action === 'program') {
    const minimum = integer(b.minimum, 100000, 5);
    const config = {
      minimum,
      enabled: b.enabled === true,
      discount: integer(b.discount, minimum - 1, 1),
      reward: integer(b.reward, minimum, 1),
    };
    await settings.set(config);
    return config;
  }
  if (action === 'review') {
    const ref = offers.doc(id);
    check(typeof b.blocked === 'boolean' && (await ref.get()).data()?.kind === 'invite');
    await ref.update({ blocked: b.blocked, reviewedAt: now, reviewedBy: uid });
    return { ok: true };
  }
  if (action === 'report')
    return db.runTransaction(async (tx) => {
      const config = (await tx.get(settings)).data() || defaults;
      const entries = await statuses(db, tx, rows(await tx.get(offers)));
      return { config, entries };
    });
  if (action === 'desk') {
    check(typeof b.month === 'string' && /^\d{4}-\d\d$/.test(b.month));
    const start = Date.parse(b.month + '-01T00:00:00+05:30');
    check(Number.isFinite(start));
    const end = Date.parse(istDate(start + 32 * day).slice(0, 7) + '-01T00:00:00+05:30');
    const range = (c, k) => c.where(k, '>=', start).where(k, '<', end).get();
    const [issued, changed, due, costs, paid] = await Promise.all([
      range(invoices, 'created'),
      range(invoices, 'updated'),
      invoices.where('open', '==', true).get(),
      range(db.collection('expenses'), 'at'),
      range(db.collection('counterPayments'), 'at'),
    ]);
    const bills = new Map([...issued.docs, ...changed.docs, ...due.docs].map((d) => [d.id, d.data()]));
    for (const p of rows(paid))
      if (!bills.has(p.id)) bills.set(p.id, (await invoices.doc(p.id).get()).data());
    return { bills: [...bills.values()].sort((a, b) => b.created - a.created), expenses: rows(costs) };
  }
  check(typeof b.request === 'string' && /^[a-f0-9-]{36}$/.test(b.request));
  const once = db.collection('businessRequests').doc(b.request);
  return db.runTransaction(async (tx) => {
    const done = (await tx.get(once)).data();
    if (done) return done;
    let result;
    if (action === 'expense') {
      const row = {
        name: label(b.name),
        amount: integer(b.amount, 10000000, 1),
        at: now,
        id: b.request,
      };
      tx.create(db.collection('expenses').doc(row.id), row);
      result = { id: row.id };
    } else if (action === 'voidExpense') {
      check(typeof id === 'string' && /^[a-f0-9-]{36}$/.test(id));
      tx.update(db.collection('expenses').doc(id), { voided: true, voidedAt: now });
      result = { id };
    } else if (action === 'issue') {
      const draft = manual(b, now),
        date = istDate(now),
        year = Number(date.slice(0, 4)) - (Number(date.slice(5, 7)) < 4 ? 1 : 0);
      const sequence = db.collection('counters').doc(String(year));
      const n = ((await tx.get(sequence)).data()?.value || 0) + 1;
      const number = 'AOC-' + year + '-' + String(year + 1).slice(-2) + '-' + String(n).padStart(5, '0');
      const code = token();
      tx.set(sequence, { value: n });
      tx.create(invoices.doc(number), {
        ...draft,
        id: number,
        open: draft.paid < draft.total,
        token: code,
        updated: now,
      });
      tx.create(links.doc(code), { id: number, online: false });
      result = { id: number };
    } else {
      check(typeof id === 'string' && /^AOC-\d{4}-\d{2}-\d{5,}$/.test(id));
      const ref = invoices.doc(id),
        bill = (await tx.get(ref)).data();
      check(bill && !bill.voided, 'Invoice unavailable');
      if (action === 'collect') {
        const amount = integer(b.amount, bill.total - bill.paid, 1);
        check(methods.includes(b.method) && bill.paid === b.expected, 'Balance changed. Refresh first.');
        tx.update(ref, {
          paid: bill.paid + amount,
          open: bill.paid + amount < bill.total,
          updated: now,
          payments: FieldValue.arrayUnion({ amount, at: now, method: b.method, request: b.request }),
        });
        tx.create(db.collection('counterPayments').doc(b.request), { id, at: now });
      } else {
        check(
          action === 'void' && bill.paid === b.expected && (!bill.paid || b.refunded === true),
          'Confirm refund first',
        );
        tx.update(ref, { voided: true, voidedAt: now, open: false, updated: now, refunded: bill.paid });
      }
      result = { id };
    }
    tx.create(once, { ...result, at: now, action });
    return result;
  });
}
