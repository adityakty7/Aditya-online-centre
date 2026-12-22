import { createHash } from 'node:crypto';
import { FieldValue } from 'firebase-admin/firestore';

const stamp = () => FieldValue.serverTimestamp();
export const eventRef = (db, id) =>
  db.doc('whatsappEvents/' + createHash('sha256').update(id).digest('hex'));
import { prepareSource } from './_compress.js';
import { photoPolicy } from '../src/utils/photoPolicy.js';
const types = {
  'image/jpeg': ['jpg', 'ffd8ff'],
  'image/png': ['png', '89504e470d0a1a0a'],
  'application/pdf': ['pdf', '255044462d'],
};

// Trust the signed webhook's media identity, never a URL supplied by a customer.
export async function readSource(source) {
  if (!source || !/^\d{1,32}$/.test(source.id) || !Object.hasOwn(types, source.mime)) return null;
  const policy = photoPolicy(source.label, source.kb);
  const max = source.mime === 'application/pdf' ? 15000000 : policy.maxInput;
  const options = {
    headers: { Authorization: 'Bearer ' + process.env.WHATSAPP_TOKEN },
    redirect: 'error',
    signal: AbortSignal.timeout(12000),
  };
  const info = await fetch(
    'https://graph.facebook.com/v22.0/' +
      source.id +
      '?phone_number_id=' +
      encodeURIComponent(process.env.WHATSAPP_PHONE_NUMBER_ID),
    options,
  );
  if ([400, 404, 410].includes(info.status)) return null;
  if (!info.ok) throw Error('Metadata unavailable');
  const meta = await info.json();
  if (
    String(meta.id) !== source.id ||
    meta.mime_type !== source.mime ||
    !(meta.file_size > 0 && meta.file_size <= max)
  )
    return null;
  const url = new URL(meta.url);
  if (url.origin !== 'https://lookaside.fbsbx.com' || url.username || url.password) return null;
  const res = await fetch(url, options);
  if (!res.ok) throw Error('Download failed');
  const chunks = [];
  let length = 0;
  for await (const chunk of res.body) {
    length += chunk.length;
    if (length > max) return null;
    chunks.push(chunk);
  }
  const bytes = Buffer.concat(chunks);
  const [, signature] = types[source.mime];
  const digest = createHash('sha256').update(bytes).digest();
  if (
    length !== Number(meta.file_size) ||
    !bytes.subarray(0, signature.length / 2).equals(Buffer.from(signature, 'hex')) ||
    ![digest.toString('hex'), digest.toString('base64')].includes(source.hash)
  )
    return null;
  try {
    return await prepareSource(bytes, source.mime, policy);
  } catch {
    return null;
  }
}

async function saveSource(db, job, file) {
  const order = db.doc('orders/' + job.orderId);
  const id = job.fileId;
  const ref = order.collection('files').doc(id);
  return db.runTransaction(async (tx) => {
    const data = (await tx.get(order)).data();
    if (
      !data ||
      data.customerId !== job.customerId ||
      ['Delivered', 'Cancelled'].includes(data.status)
    )
      return false;
    if ((await tx.get(ref)).exists) return true;
    if (!file) return false;
    const { extension, bytes, packed = false, ...fields } = file;
    tx.create(order.collection('waPrivate').doc(id), {
      customerId: data.customerId,
      bytes,
      packed,
      createdAt: stamp(),
    });
    tx.create(ref, {
      ...fields,
      fileId: id,
      orderId: order.id,
      customerId: data.customerId,
      uploadedByRole: 'customer',
      fileCategory: 'customer_document',
      documentTypeId: 'doc-additional-supporting',
      documentLabelEn: job.source?.label || 'WhatsApp attachment',
      documentLabelHi: 'WhatsApp दस्तावेज़',
      dataUrl: '',
      fileName: 'WhatsApp-' + job.index + '.' + extension,
      createdAt: stamp(),
    });
    tx.update(order, {
      uploadedFileCount: FieldValue.increment(1),
      updatedAt: stamp(),
    });
    return true;
  });
}

// Jobs are committed alongside the order. A duplicate webhook resumes only unfinished jobs.
// Explicit server rejections are retryable. A lost response may already have been accepted.
export async function dispatch(db, marker, send) {
  const jobs = (await marker.get()).data()?.jobs || [];
  let retry = false;
  for (let i = 0; i < jobs.length; i++) {
    if (!jobs[i].payload) continue;
    const job = await db.runTransaction(async (tx) => {
      const current = (await tx.get(marker)).data()?.jobs;
      const j = current?.[i];
      if (!j?.payload) return null;
      if (j.state === 'sending' && j.until > Date.now()) return 'busy';
      if (j.state === 'sending' && j.kind === 'reply') {
        current[i] = { state: 'unknown', kind: j.kind, attempts: j.attempts };
        tx.update(marker, { jobs: current });
        return 'unknown';
      }
      current[i] = {
        ...j,
        state: 'sending',
        attempts: j.attempts + 1,
        until: Date.now() + 30000,
      };
      tx.update(marker, { jobs: current });
      return current[i];
    });
    if (!job) continue;
    if (job === 'busy') {
      retry = true;
      continue;
    }
    if (job === 'unknown') {
      console.error('WhatsApp reply requires review');
      continue;
    }
    let state;
    try {
      if (job.kind === 'file') {
        const file = await readSource(job.payload.source);
        state = (await saveSource(db, job.payload, file)) ? 'stored' : 'failed';
      } else {
        const status = await send(job.payload.to, job.payload.message);
        state =
          status >= 200 && status < 300
            ? 'accepted'
            : status === 429 || status >= 500
              ? 'retry'
              : 'failed';
      }
    } catch {
      state = job.kind === 'file' ? 'retry' : 'unknown';
    }
    if (state === 'retry' && job.attempts >= 4) state = 'failed';
    if (state === 'retry') retry = true;
    if (['unknown', 'failed'].includes(state))
      console.error('WhatsApp job requires review', job.kind, state);
    await db.runTransaction(async (tx) => {
      const current = (await tx.get(marker)).data().jobs;
      if (current[i].attempts !== job.attempts || current[i].state !== 'sending') return;
      current[i] =
        state === 'retry' ? { ...job, state } : { kind: job.kind, state, attempts: job.attempts };
      if (job.orderId && ['failed', 'unknown'].includes(state)) {
        const order = db.doc('orders/' + job.orderId);
        const data = (await tx.get(order)).data();
        if (data) {
          const history = order.collection('history').doc();
          const note =
            job.kind === 'file'
              ? 'WhatsApp file ' + job.payload.index + ' unavailable. Request it again.'
              : 'WhatsApp ' + job.role + ' message ' + state + '. Check before resending.';
          tx.create(history, {
            historyId: history.id,
            orderId: order.id,
            customerId: data.customerId,
            status: data.status,
            note,
            actorUid: 'wa-service',
            actorName: 'WhatsApp bot',
            actorRole: 'system',
            createdAt: stamp(),
          });
        }
      }
      tx.update(marker, { jobs: current });
    });
  }
  return retry;
}
