import { randomBytes } from 'node:crypto';
import { allowPost } from './_guard.js';
import { database, service, account } from './_firebase.js';
import { part, digest, recipient, queryPage } from './_vault.js';

export const summary = (d) => ({
  paired: !!d.hash,
  files: !!d.files,
  last: d.last || null,
  started: d.started || 0,
  failed: d.failed || 0,
});
export async function operate(ref, actor, b, read, now = Date.now()) {
  if (actor && !actor.owner) throw Error('auth');
  const snap = await ref.get(),
    d = snap.data() || {};
  if (actor?.owner) {
    if (b.action === 'status') return summary(d);
    if (!Number.isSafeInteger(actor.authTime) || Math.abs(now / 1000 - actor.authTime) > 300)
      throw Error('auth');
    if (b.action === 'disable' && d.hash) {
      await ref.update(
        { hash: null, key: null, state: null, files: false },
        { lastUpdateTime: snap.updateTime },
      );
      return { paired: false };
    }
    if (
      b.action === 'pair' &&
      !d.hash &&
      /^[a-f0-9]{64}$/.test(b.hash) &&
      typeof b.key === 'string'
    ) {
      recipient(b.key);
      const record = {
        hash: b.hash,
        key: b.key,
        files: b.files === true,
        started: 0,
        failed: 0,
        last: null,
        state: null,
      };
      if (snap.exists) await ref.update(record, { lastUpdateTime: snap.updateTime });
      else await ref.create(record);
      return summary(record);
    }
    throw Error('auth');
  }
  if (
    !d.hash ||
    typeof b.pair !== 'string' ||
    !/^[a-f0-9]{64}$/.test(b.pair) ||
    digest(b.pair) !== d.hash
  )
    throw Error('auth');
  const update = (x) => ref.update(x, { lastUpdateTime: snap.updateTime });
  if (b.action === 'start') {
    const day = Math.floor((now + 19800000) / 86400000);
    const runs = day === d.day ? d.runs : 0;
    if ((d.started && now - d.started < 1200000) || runs >= 2) throw Error('cooldown');
    const state = {
      run: randomBytes(16).toString('hex'),
      readTime: snap.readTime.toDate().toISOString(),
      kind: 'records',
      pos: 0,
      after: null,
      index: 0,
      count: 0,
      previous: null,
    };
    await update({ state, started: now, day, runs: runs + 1 });
    return { run: state.run, files: d.files };
  }
  const s = d.state;
  if (!s || s.run !== b.run || now - d.started > 600000) throw Error('expired');
  if (b.action === 'fail') {
    await update({ state: null, failed: now });
    return { failed: true };
  }
  if (s.previous !== b.previous) throw Error('sequence');
  if (b.action === 'finish' && s.done) {
    const last = {
      time: now,
      readTime: s.readTime,
      records: s.records,
      files: d.files ? s.count : 0,
      run: s.run,
      recordsHash: s.recordsHash,
      filesHash: d.files ? s.previous : null,
    };
    await update({ state: null, last, failed: 0 });
    return { saved: true };
  }
  if (b.action !== 'part' || s.done) throw Error('sequence');
  // Acquire a lease before reading, preventing parallel pulls of one page.
  if (s.busy) throw Error('busy');
  const lease = await update({ state: { ...s, busy: true } });
  const { body, last, next } = await part(s, d.key, read);
  if (last && s.kind === 'records') {
    next.records = next.count;
    next.recordsHash = next.previous;
    if (d.files)
      Object.assign(next, {
        kind: 'files',
        pos: 0,
        index: 0,
        after: null,
        count: 0,
        previous: null,
      });
    else next.done = true;
  } else if (last) next.done = true;
  await ref.update({ state: next }, { lastUpdateTime: lease.writeTime });
  return { body, kind: s.kind, index: s.index, last, hash: digest(body), done: !!next.done };
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store');
  if (req.method !== 'POST') return res.status(405).end();
  if (!allowPost(req, res, 'vault', 180)) return;
  const b = req.body;
  if (!b || typeof b.action !== 'string' || JSON.stringify(b).length > 2500)
    return res.status(400).end();
  let stage = 'identity';
  const fail = (status, code) => {
    // Log diagnostic codes only. Never log the request, identity, token or exception.
    if (status >= 500) console.warn('Drive backup', code);
    return res.status(status).json({ code });
  };
  try {
    let actor;
    if (['status', 'pair', 'disable'].includes(b.action)) {
      const token = /^Bearer (\S+)$/.exec(req.headers.authorization || '')?.[1];
      if (!token) return fail(403, 'sign_in');
      actor = await account(token);
      if (!actor.owner) return fail(403, 'owner_only');
      if (b.action !== 'status' && Math.abs(Date.now() / 1000 - actor.authTime) > 300)
        return fail(403, 'recent_login');
    } else if (
      !['start', 'fail', 'finish', 'part'].includes(b.action) ||
      typeof b.pair !== 'string' ||
      !/^([a-f0-9]{64})$/.test(b.pair)
    )
      return res.status(403).end();
    stage = 'server_config';
    const app = service(await import('firebase-admin/app'));
    if (!app) throw Error('config');
    const { getFirestore } = await import('firebase-admin/firestore');
    const ref = getFirestore(app, database).doc('_privateBackup/drive');
    let token;
    stage = 'database';
    const result = await operate(ref, actor, b, async (...args) => {
      token ||= (await app.options.credential.getAccessToken()).access_token;
      return queryPage(token, ...args);
    });
    return res.status(200).json(result);
  } catch (e) {
    if (stage === 'identity') {
      if (e.code === 'MODULE_NOT_FOUND' || e.name === 'TimeoutError' || e instanceof TypeError)
        return fail(503, 'identity_unavailable');
      return fail(401, 'session_expired');
    }
    if (e.message === 'auth') return fail(403, 'request_rejected');
    if (e.message === 'cooldown') return fail(429, 'cooldown');
    return fail(503, stage);
  }
}
