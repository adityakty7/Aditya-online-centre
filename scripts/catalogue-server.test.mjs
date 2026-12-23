import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  activeServices,
  serverBuild,
  productionServices,
  sanitizeService,
} from './catalogue-server.mjs';
const prod = { VERCEL_ENV: 'production' };
assert.equal(serverBuild(prod), false);
assert.equal(serverBuild({ ...prod, SEO_CATALOGUE_SOURCE: 'server' }), true);
assert.equal(serverBuild({ ...prod, VITE_FIREBASE_APP_CHECK_SITE_KEY: 'test' }), true);
assert.equal(
  serverBuild({ VERCEL_ENV: 'preview', VITE_FIREBASE_APP_CHECK_SITE_KEY: 'test' }),
  false,
);
assert.throws(() =>
  serverBuild({
    ...prod,
    SEO_CATALOGUE_SOURCE: 'public',
    VITE_FIREBASE_APP_CHECK_SITE_KEY: 'test',
  }),
);
await assert.rejects(productionServices({ firestoreDatabaseId: '(default)' }), /mismatch/);
const rows = JSON.parse(readFileSync('scripts/public-catalogue.json'));
for (const r of rows) assert.deepEqual(sanitizeService({ ...r, documentId: r.id }), r);
const row = {
  ...rows[0],
  documentId: rows[0].id,
  internal: 'PRIVATE',
  customFieldsJson: JSON.stringify([{ labelEn: 'Public', note: 'PRIVATE' }]),
};
assert(!JSON.stringify(sanitizeService(row)).includes('PRIVATE'));
for (const bad of [
  { isActive: false },
  { id: 'wrong' },
  { priceInr: NaN },
  { titleEn: { internal: 'PRIVATE' } },
])
  assert.throws(() => sanitizeService({ ...row, ...bad }));
console.log(
  'PASS: public projection, saved catalogue parity, source selection and database guards',
);
if (process.env.FIRESTORE_EMULATOR_HOST) {
  assert.equal(process.env.FIRESTORE_EMULATOR_HOST, '127.0.0.1:8787');
  const { initializeApp, deleteApp } = await import('firebase-admin/app');
  const { getFirestore } = await import('firebase-admin/firestore');
  const app = initializeApp({ projectId: 'demo-centre' }, 'catalogue-test');
  try {
    const db = getFirestore(app, 'catalogue-test');
    const ref = db.collection('services');
    await ref.doc(row.id).set(row);
    await ref.doc('inactive').set({ ...row, id: 'inactive', isActive: false });
    const published = await activeServices(db);
    assert.equal(published.length, 1);
    assert.equal(published[0].documentId, row.id);
    assert(!('internal' in published[0]));
    assert(!JSON.stringify(published.map(sanitizeService)).includes('PRIVATE'));
    console.log('PASS: emulator named database query returns only active public service data');
  } finally {
    await deleteApp(app);
  }
}
