import { getAuth } from 'firebase-admin/auth';
import { initializeApp, getApps, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { business, InputError } from './_business.js';

const projectId = 'gen-lang-client-0774506168';
const database = 'ai-studio-adityaonlinecent-66ac6c85-22d9-4621-97c1-ac4ad93118d4';
function service() {
  const current = getApps().find((app) => app.name === 'business');
  if (current) return current;
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_B64;
  const credentials = JSON.parse(
    raw ? Buffer.from(raw, 'base64').toString('utf8') : process.env.FIREBASE_SERVICE_ACCOUNT || '{}',
  );
  if (credentials.project_id !== projectId) throw Error();
  return initializeApp({ projectId, credential: cert(credentials) }, 'business');
}
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store');
  if (req.method !== 'POST') return res.status(405).end();
  const b = req.body;
  if (!b || typeof b.action !== 'string' || JSON.stringify(b).length > 12000)
    return res.status(400).end();
  const token = /^Bearer (\S+)$/.exec(req.headers.authorization || '')?.[1];
  const verify = b.action === 'verify';
  if (!verify && !token) return res.status(401).end();
  let app, actor;
  try {
    app = service();
  } catch {
    return res.status(503).json({ error: 'Billing setup required. Contact the centre.' });
  }
  if (!verify) {
    try {
      const user = await getAuth(app).verifyIdToken(token, true);
      if (!user.email_verified) return res.status(403).end();
      actor = { uid: user.uid, owner: user.email === 'adityakty77@gmail.com' };
    } catch {
      return res.status(401).end();
    }
  }
  try {
    const data = await business(getFirestore(app, database), actor, b);
    return res.status(200).json(data);
  } catch (e) {
    if (e instanceof InputError) return res.status(400).json({ error: e.message });
    console.error('Billing operation failed', e.code || 'unknown');
    return res.status(503).json({ error: 'Temporarily unavailable. Refresh before retrying.' });
  }
}
