import assert from 'node:assert/strict';
import { generateKeyPairSync, randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { root, part, digest, dataGroups, fileGroups, queryPage } from '../api/_vault.js';
import handler, { operate } from '../api/vault.js';
import { recover } from '../backup/recover.mjs';
const bundle = JSON.parse(readFileSync('vercel.json')).functions['api/vault.js'];
assert(bundle.includeFiles.includes('firebase-applet-config.json'));
async function status(token) {
  const req = {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: token ? 'Bearer ' + token : '' },
    body: { action: 'status' },
  };
  const res = {
    setHeader() {},
    status(n) {
      this.code = n;
      return this;
    },
    json(data) {
      this.body = data;
    },
  };
  await handler(req, res);
  return res;
}
assert.equal((await status()).code, 403);
const pair = randomBytes(32).toString('hex');
const kp = generateKeyPairSync('rsa', { modulusLength: 3072 });
const key = kp.publicKey.export({ format: 'der', type: 'spki' }).toString('base64');
const secret = kp.privateKey.export({ format: 'der', type: 'pkcs8' }).toString('base64');
const now = Date.now();
const owner = { owner: true, authTime: Math.floor(now / 1000) };
const auth = { action: 'pair', hash: digest(pair), files: true, key };
function store() {
  let n = 0,
    data;
  function write(d) {
    data = { ...data, ...d };
    return { writeTime: ++n };
  }
  return {
    get: () => ({
      data: () => structuredClone(data),
      exists: !!data,
      updateTime: n,
      readTime: { toDate: () => new Date(now) },
    }),
    create(d) {
      assert(!data);
      return write(d);
    },
    update(d, opt) {
      assert.equal(opt.lastUpdateTime, n);
      return write(d);
    },
  };
}
const mem = store();
const fields = {
  amount: { integerValue: '9007199254740993' },
  date: { timestampValue: '2025-03-01T00:00:00.000001Z' },
  name: { stringValue: 'SYNTHETIC-PRIVATE' },
};
const demo = {
  orders: [
    {
      name: root + '/orders/A',
      fields: { ...fields, voiceNoteDataUrl: { stringValue: 'EXCLUDE' } },
    },
  ],
  history: [{ name: root + '/orders/A/history/H', fields }],
  files: [{ name: root + '/orders/A/files/F', fields: { bytes: { bytesValue: 'YWJj' } } }],
  users: Array.from({ length: 401 }, (_, i) => ({ name: root + '/users/' + i, fields })),
};
const read = (group, time, after, limit) => {
  const docs = demo[group] || [];
  const start = after ? docs.findIndex((d) => d.name === after) + 1 : 0;
  return structuredClone(docs.slice(start, start + limit));
};
async function exercise(ref, reader) {
  const call = (b) => operate(ref, null, { ...b, pair }, reader, now);
  await assert.rejects(operate(ref, { owner: false }, auth, reader, now));
  await assert.rejects(
    operate(ref, { ...owner, authTime: owner.authTime - 301 }, auth, reader, now),
  );
  await operate(ref, owner, auth, reader, now);
  await assert.rejects(operate(ref, owner, auth, reader, now));
  await assert.rejects(operate(ref, null, { action: 'start', pair: 'a'.repeat(64) }, reader, now));
  const { run } = await call({ action: 'start' });
  await assert.rejects(call({ action: 'start' }));
  await assert.rejects(call({ action: 'finish', run, previous: null }));
  const manifest = { version: 1, run, parts: [] },
    files = {};
  let previous = null;
  for (;;) {
    const r = await call({ action: 'part', run, previous });
    assert(!r.body.includes('SYNTHETIC-PRIVATE'));
    const name = r.kind + r.index + '-' + run + '.aoc';
    files[name] = r.body;
    manifest.parts.push({ name, kind: r.kind, hash: r.hash });
    previous = r.last && !r.done ? null : r.hash;
    if (r.done) break;
  }
  await call({ action: 'finish', run, previous });
  const last = (await operate(ref, owner, { action: 'status' })).last;
  const restore = (kind) => recover(secret, manifest, (n) => files[n], kind);
  assert.equal(restore('records').hash, last.recordsHash);
  assert.equal(restore('files').hash, last.filesHash);
  assert.throws(() => recover(secret, manifest, (n) => files[n] + 'x'));
  assert.throws(() => recover('wrong', manifest, (n) => files[n]));
  assert.throws(() =>
    recover(secret, { ...manifest, parts: manifest.parts.slice(1) }, (n) => files[n]),
  );
  await operate(ref, owner, { action: 'disable' }, reader, now);
  await assert.rejects(call({ action: 'start' }));
  return [...restore('records').rows, ...restore('files').rows];
}
const rows = await exercise(mem, read);
assert.equal(rows.length, 404);
assert.deepEqual(rows.find((d) => d.path === 'orders/A').fields, fields);
assert(
  !dataGroups.includes('admins') &&
    !dataGroups.includes('_privateBackup') &&
    !dataGroups.includes('files'),
);
assert.deepEqual(fileGroups, ['files', 'waPrivate']);
await assert.rejects(
  part({ kind: 'records', pos: 0, index: 0, count: 0 }, key, async () => [
    { name: root + '/admins/x' },
  ]),
);
console.log(
  'PASS vault owner check, pagination, 404 synthetic records, separate attachments, immutable chain, decrypt and revoke',
);
const script = readFileSync('backup/Code.gs', 'utf8').replace('__PAIR__', pair);
const run = '1'.repeat(32);
const old = (id, kind, days) => ({
  id,
  ownedByMe: true,
  mimeType: 'application/octet-stream',
  appProperties: { aoc: 'v1', run, kind },
  name: id + '-' + run + '.aoc',
  createdTime: new Date(now - days * 86400000).toISOString(),
});
const set = [
  old('first', 'records', 9),
  old('second', 'files', 9),
  old('ready', 'complete', 9),
  old('recent', 'files', 4),
  { ...old('external', 'files', 10), appProperties: {} },
];
const deleted = [];
const ctx = vm.createContext({
  Utilities: { formatDate: (d) => d.toISOString().slice(0, 10) },
  Drive: { Files: { list: () => ({ files: set }), remove: (id) => deleted.push(id) } },
});
vm.runInContext(script, ctx);
ctx.prune_('x', new Date(now));
assert.deepEqual(deleted, ['second']);
ctx.prune_('x', new Date(now + 30 * 86400000));
assert(!deleted.includes('external') && deleted.includes('first'));
console.log('PASS Drive retention and unrelated file protection');
if (process.env.FIRESTORE_EMULATOR_HOST) {
  const host = process.env.FIRESTORE_EMULATOR_HOST;
  assert.equal(host, '127.0.0.1:8787');
  const { initializeApp, deleteApp } = await import('firebase-admin/app');
  const { getFirestore } = await import('firebase-admin/firestore');
  const app = initializeApp({ projectId: 'demo-centre' }, 'backup');
  const db = getFirestore(app, 'backup-source');
  const target = getFirestore(app, 'backup-restore');
  const local = 'projects/demo-centre/databases/backup-source/documents';
  const dest = 'projects/demo-centre/databases/backup-restore/documents';
  const http = 'http://' + host + '/v1/';
  const original = globalThis.fetch;
  try {
    // Offline integration fixture. The identity service is a local stub.
    const identityApp = initializeApp({ projectId: 'demo-centre' }, 'business');
    try {
      const user = { localId: 'test-user', emailVerified: true, email: 'demo@example.invalid' };
      globalThis.fetch = async (url) => {
        assert(url.startsWith('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key='));
        return Response.json({ users: [user] });
      };
      const fixture = () =>
        'fixture.' +
        Buffer.from(
          JSON.stringify({
            sub: user.localId,
            email: user.email,
            email_verified: true,
            aud: 'gen-lang-client-0774506168',
            iss: 'https://securetoken.google.com/gen-lang-client-0774506168',
            auth_time: owner.authTime,
            exp: owner.authTime + 600,
          }),
        ).toString('base64url') +
        '.fixture';
      assert.equal((await status(fixture())).body.code, 'owner_only');
      user.email = 'adityakty77@gmail.com';
      const result = await status(fixture());
      assert.equal(result.code, 200);
      assert.equal(result.body.paired, false);
      globalThis.fetch = async () => Response.json({}, { status: 400 });
      assert.equal((await status(fixture())).code, 401);
      console.log('PASS backup API guest, non-owner, owner status and expired session');
    } finally {
      globalThis.fetch = original;
      await deleteApp(identityApp);
    }
    await db.doc('orders/O1').set({ name: 'Demo', amount: 77 });
    await db.doc('orders/O1/history/ev').set({ status: 'demo' });
    await db.doc('orders/O1/files/id').set({ file: 'test' });
    await db.doc('orders/O1/waPrivate/x').set({ bytes: Buffer.from('abc') });
    await db.doc('admins/skip').set({ role: 'ignore' });
    const ref = db.doc('_privateBackup/drive');
    await ref.delete();
    globalThis.fetch = async (url, opts) => {
      assert.equal(url, 'https://firestore.googleapis.com/v1/' + root + ':runQuery');
      const res = await original(http + local + ':runQuery', {
        ...opts,
        body: opts.body.replaceAll(root, local),
      });
      return new Response((await res.text()).replaceAll(local, root), { status: res.status });
    };
    const restored = await exercise(ref, (...args) => queryPage('owner', ...args));
    assert.equal(restored.length, 4);
    const result = await original(http + dest + ':commit', {
      method: 'POST',
      headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        writes: restored.map(({ path, fields }) => ({
          update: { name: dest + '/' + path, fields },
        })),
      }),
    });
    assert(result.ok);
    for (const row of restored)
      assert.deepEqual(
        (await target.doc(row.path).get()).data(),
        (await db.doc(row.path).get()).data(),
      );
    assert(!(await target.doc('admins/skip').get()).exists);
    console.log('PASS Firestore emulator source → encrypted pages → fresh database read-back');
  } finally {
    globalThis.fetch = original;
    await deleteApp(app);
  }
}
// Exercise the trigger with synthetic Drive objects. A failed upload cannot acknowledge success.
const calls = [];
let bad = false,
  release = 0;
Object.assign(ctx, {
  Session: { getEffectiveUser: () => ({ getEmail: () => 'adityakty77@gmail.com' }) },
  LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock: () => release++ }) },
  Utilities: { formatDate: () => '2026-12-23', newBlob: (b) => b },
  hash_: digest,
  folder_: () => 'demo',
  prune_: () => {},
  post_: (b) => {
    calls.push(b.action);
    if (b.action === 'start') return { run };
    if (b.action === 'part')
      return {
        body: 'opaque',
        kind: 'records',
        index: 0,
        last: true,
        done: true,
        hash: digest('opaque'),
      };
    return {};
  },
  Drive: {
    Files: {
      create: (meta, b) => ({ id: digest(b) }),
      get: (id) => ({ sha256Checksum: bad ? 'invalid' : id, ownedByMe: true, shared: false }),
    },
  },
});
ctx.backupNow();
bad = true;
assert.throws(() => ctx.backupNow());
assert.deepEqual(calls, ['start', 'part', 'finish', 'start', 'part', 'fail']);
assert.equal(release, 2);
console.log('PASS timer success and failed upload reporting');
