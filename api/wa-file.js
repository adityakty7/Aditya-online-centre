import { allowPost } from './_guard.js';
import { account, service, database } from './_firebase.js';

export async function readPrivateFile(db, actor, orderId, fileId, encoded = false) {
  if (
    !actor?.owner ||
    !/^AOC-\d{8}-[A-Z0-9]{4}$/.test(orderId) ||
    !/^wa-[a-f0-9]{32}$/.test(fileId)
  )
    return null;
  const order = db.doc('orders/' + orderId);
  return db.runTransaction(async (tx) => {
    const data = (await tx.get(order)).data();
    if (!data || !/^whatsapp-\d{7,15}$/.test(data.customerId) || data.orderNumber !== orderId)
      return null;
    const file = (await tx.get(order.collection('files').doc(fileId))).data();
    if (
      !file ||
      file.customerId !== data.customerId ||
      file.orderId !== orderId ||
      file.fileCategory !== 'customer_document'
    )
      return null;
    const blob = (await tx.get(order.collection('waPrivate').doc(fileId))).data();
    if (
      !blob ||
      blob.customerId !== data.customerId ||
      !Buffer.isBuffer(blob.bytes) ||
      (blob.packed
        ? file.mimeType !== 'application/pdf' || file.sizeBytes > 15000000
        : blob.bytes.length !== file.sizeBytes)
    )
      return null;
    tx.create(order.collection('waAccess').doc(), {
      fileId,
      uid: actor.uid,
      at: new Date(),
    });
    if (encoded) return { bytes: blob.bytes, packed: blob.packed };
    if (blob.packed) {
      const { gunzipSync } = await import('node:zlib');
      return gunzipSync(blob.bytes, { maxOutputLength: 15000000 });
    }
    return blob.bytes;
  });
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store');
  if (req.method !== 'POST') return res.status(405).end();
  if (!allowPost(req, res, 'wa-file', 30)) return;
  const token = /^Bearer (\S+)$/.exec(req.headers.authorization || '')?.[1];
  if (!token) return res.status(401).end();
  let actor;
  try {
    actor = await account(token);
  } catch {
    return res.status(401).end();
  }
  if (!actor.owner) return res.status(403).end();
  try {
    const app = service(await import('firebase-admin/app'));
    const { getFirestore } = await import('firebase-admin/firestore');
    if (!app) return res.status(503).end();
    const { orderId, fileId } = req.body || {};
    if (typeof orderId !== 'string' || typeof fileId !== 'string') return res.status(400).end();
    const result = await readPrivateFile(getFirestore(app, database), actor, orderId, fileId, true);
    if (!result) return res.status(404).end();
    const { bytes, packed } = result;
    if (packed) res.setHeader('Content-Encoding', 'gzip');
    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('Content-Disposition', 'attachment');
    return res.status(200).end(bytes);
  } catch {
    return res.status(503).end();
  }
}
