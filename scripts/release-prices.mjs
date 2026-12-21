// One explicit production release, AFTER the build and SEO checks. No HTTP
// write endpoint, no client credentials, no order or payment changes.
import {pathToFileURL} from 'node:url';
import {rates} from '../api/_pricing.js';
import {database,service} from '../api/_firebase.js';
import * as admin from 'firebase-admin/app';
import {getFirestore,FieldValue} from 'firebase-admin/firestore';

const release = 'Publish inclusive totals and sync fixed Firestore prices (AOC-20261221)';
export async function syncTotals(db) {
  const marker = db.doc('catalogueReleases/AOC-20261221');
  const edits = Object.entries(rates).filter(([,r]) => r.previous !== undefined);
  if (edits.length !== 15 || edits.some(([,r]) => !Number.isSafeInteger(r.total) || r.total <= 0))
    throw Error('Unexpected price migration');
  return db.runTransaction(async tx => {
    if ((await tx.get(marker)).exists) return 'already applied';
    const rows = await tx.getAll(...edits.map(([id])=> db.doc('services/' + id)));
    const audit = {};
    for (const [i, row] of rows.entries()) {
      const [id, {previous,total}] = edits[i];
      const data = row.data();
      if (!data?.isActive || data.id !== id || ![previous,total].includes(data.priceInr))
        throw Error('Price conflict on ' + id);
      if (data.priceInr === total) continue;
      audit[id] = {before: previous, after: total};
      tx.update(row.ref, {priceInr: total, updatedAt: FieldValue.serverTimestamp()});
    }
    tx.create(marker, {audit, at:FieldValue.serverTimestamp()});
    return Object.keys(audit).length;
  });
}

const env = process.env;
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url &&
    env.VERCEL === '1' && env.VERCEL_ENV === 'production' &&
    env.VERCEL_GIT_COMMIT_REF === 'main' && env.VERCEL_GIT_COMMIT_MESSAGE?.trim() === release &&
    env.VERCEL_GIT_REPO_OWNER?.toLowerCase()==='adityakty7' &&
    env.VERCEL_GIT_REPO_SLUG?.toLowerCase()==='aditya-online-centre') {
  const app = service(admin);
  if (app) {
    try {
      console.log('Fixed service price sync:', await syncTotals(getFirestore(app,database)));
    } finally { await admin.deleteApp(app); }
  } else console.warn('No configured admin. Changed prices require confirmation before checkout.');
}
