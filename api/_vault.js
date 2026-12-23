// Read only explicit business collections. Never include admins, sessions or the pairing record.
import {
  createHash,
  createPublicKey,
  publicEncrypt,
  createCipheriv,
  randomBytes,
} from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { database } from './_firebase.js';
export const root = 'projects/gen-lang-client-0774506168/databases/' + database + '/documents';
export const dataGroups =
  'users services categories settings businessSettings document_library contact_messages orders history orderCases deskEvents onlineInvoices onlinePayments counterInvoices counterPayments expenses counters verifiedReferences billLinks businessRequests invites inviteCodes inviteClaims offers walletLocks whatsappOrders whatsappCustomers whatsappRatings'.split(
    ' ',
  );
export const fileGroups = ['files', 'waPrivate'];
export const digest = (x) => createHash('sha256').update(x).digest('hex');
export function recipient(key) {
  const k = createPublicKey({ key: Buffer.from(key, 'base64'), format: 'der', type: 'spki' });
  if (
    k.asymmetricKeyType !== 'rsa' ||
    k.asymmetricKeyDetails.modulusLength !== 3072 ||
    k.asymmetricKeyDetails.publicExponent !== 65537n
  )
    throw Error('recipient');
  return k;
}
export function encrypt(payload, key) {
  const secret = randomBytes(32),
    iv = randomBytes(12);
  const c = createCipheriv('aes-256-gcm', secret, iv);
  const body = Buffer.concat([c.update(gzipSync(JSON.stringify(payload))), c.final()]);
  return JSON.stringify({
    version: 1,
    wrapped: publicEncrypt({ key: recipient(key), oaepHash: 'sha256' }, secret).toString('base64'),
    iv: iv.toString('base64'),
    tag: c.getAuthTag().toString('base64'),
    body: body.toString('base64'),
  });
}
export function validPath(path, group) {
  const bits = path.split('/');
  return (
    bits.every((v) => v && v !== '.' && v !== '..') &&
    (['history', ...fileGroups].includes(group)
      ? bits.length === 4 && bits[0] === 'orders' && bits[2] === group
      : bits.length === 2 && bits[0] === group && dataGroups.includes(group))
  );
}
// Preserve Firestore REST types (int64 strings, bytes, references, timestamps).
export async function queryPage(token, group, readTime, after, limit) {
  const q = {
    from: [{ collectionId: group, allDescendants: ['history', ...fileGroups].includes(group) }],
    orderBy: [{ field: { fieldPath: '__name__' }, direction: 'ASCENDING' }],
    limit,
  };
  if (after) q.startAt = { values: [{ referenceValue: after }], before: false };
  const response = await fetch('https://firestore.googleapis.com/v1/' + root + ':runQuery', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify({ structuredQuery: q, readTime }),
    redirect: 'error',
    signal: AbortSignal.timeout(18000),
  });
  if (!response.ok) throw Error('query');
  const rows = await response.json();
  if (
    !Array.isArray(rows) ||
    !rows.length ||
    rows.some((r) => r.error || (!r.document && !r.readTime))
  )
    throw Error('query');
  return rows.filter((r) => r.document).map((r) => r.document);
}
// The cursor stays server-side. Each page is linked to the previous ciphertext.
export async function part(state, key, read) {
  const { kind, readTime, run, index, previous } = state,
    groups = kind === 'records' ? dataGroups : fileGroups;
  let { pos, after, count } = state;
  const docs = [];
  let size = 0;
  while (pos < groups.length && size < 1650000 && docs.length < 400) {
    const group = groups[pos],
      limit = kind === 'files' ? 2 : Math.min(40, 400 - docs.length);
    const page = await read(group, readTime, after, limit);
    let consumed = 0;
    for (const row of page) {
      const path = row.name.slice(root.length + 1);
      if (!row.name.startsWith(root + '/') || !validPath(path, group) || row.name === after)
        throw Error('path');
      const fields = row.fields || {};
      // Voice notes are raw attachments. Keep them out of weekly business copies.
      if (group === 'orders') delete fields.voiceNoteDataUrl;
      const item = { path, fields },
        length = Buffer.byteLength(JSON.stringify(item));
      if (size + length > 2700000) {
        if (!docs.length) throw Error('large');
        break;
      }
      size += length;
      docs.push(item);
      after = row.name;
      consumed++;
      count++;
      if (count > 5000) throw Error('budget');
    }
    if (consumed < page.length) break;
    if (page.length < limit) {
      pos++;
      after = null;
    }
  }
  const last = pos === groups.length;
  const body = encrypt({ root, kind, readTime, run, index, previous, last, count, docs }, key);
  if (body.length > 3950000) throw Error('size');
  return {
    body,
    last,
    next: { ...state, index: index + 1, pos, after, count, previous: digest(body) },
  };
}
