import { allowPost } from './_guard.js';
import { account, service, database } from './_firebase.js';
import { removalPlan } from './_retention.js';
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).end();
  if (!allowPost(req, res, 'close-files', 30)) return;
  const token = /^Bearer (\S+)$/.exec(req.headers.authorization || '')?.[1];
  if (!token) return res.status(401).end();
  const { orderId, confirmedId, applicationComplete, keepSupportingFiles } = req.body || {};
  if (
    typeof orderId !== 'string' ||
    !/^AOC-\d{8}-[A-Z0-9]{4}$/.test(orderId) ||
    confirmedId !== orderId ||
    applicationComplete !== true ||
    typeof keepSupportingFiles !== 'boolean'
  )
    return res.status(400).end();
  let actor;
  try {
    actor = await account(token);
  } catch {
    return res.status(401).end();
  }
  if (!actor.owner) return res.status(403).end();
  let db, FieldValue;
  try {
    const app = service(await import('firebase-admin/app'));
    if (!app) throw Error();
    const sdk = await import('firebase-admin/firestore');
    FieldValue = sdk.FieldValue;
    db = sdk.getFirestore(app, database);
  } catch {
    return res.status(503).end();
  }
  try {
    const ref = db.collection('orders').doc(orderId);
    const count = await db.runTransaction(async (tx) => {
      const order = (await tx.get(ref)).data();
      if (!order || order.orderNumber !== orderId || !order.customerId) throw Error('Order mismatch');
      const history = ref.collection('history');
      const events = await tx.get(history.select('actorRole', 'actorUid', 'note'));
      const files = await tx.get(
        ref.collection('files').select('fileCategory', 'orderId', 'customerId', 'documentTypeId'),
      );
      const { remove, retain } = removalPlan(
        order,
        events.docs.map((d) => d.data()),
        files.docs.map((d) => ({ ...d.data(), ref: d.ref })),
      );
      if (retain !== keepSupportingFiles) throw Error('Permission changed');
      if (!remove.length && !order.voiceNoteDataUrl) return 0;
      for (const f of remove) {
        tx.delete(f.ref);
        if (/^wa-[a-f0-9]{32}$/.test(f.ref.id)) tx.delete(ref.collection('waPrivate').doc(f.ref.id));
      }
      const remaining = files.docs.filter(
        (f) => f.get('fileCategory') === 'customer_document' && !remove.some((r) => r.ref.id === f.id),
      );
      tx.update(ref, {
        voiceNoteDataUrl: FieldValue.delete(),
        uploadedFileCount: remaining.length,
        hasDeliverable: false,
        updatedAt: FieldValue.serverTimestamp(),
      });
      const log = history.doc();
      tx.create(log, {
        historyId: log.id,
        orderId,
        customerId: order.customerId,
        status: order.status,
        note: retain
          ? 'Files cleared after completion. Reusable supporting documents retained with permission.'
          : 'Application files removed after closure.',
        actorUid: actor.uid,
        actorRole: 'admin',
        actorName: 'Aditya Online Centre',
        createdAt: FieldValue.serverTimestamp(),
      });
      return remove.length;
    });
    return res.status(200).json({ count });
  } catch {
    return res.status(409).end();
  }
}
