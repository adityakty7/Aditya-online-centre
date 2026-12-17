import { createRequire } from 'node:module';
import { initializeApp, getApps, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { business, InputError } from './_business.js';

const projectId = 'gen-lang-client-0774506168';
const database = 'ai-studio-adityaonlinecent-66ac6c85-22d9-4621-97c1-ac4ad93118d4';
// Ask Firebase Auth to validate the ID token and return the current account.
// Use the server response for identity, and check project and revocation too.
const firebase = createRequire(import.meta.url)('../firebase-applet-config.json');
async function account(token) {
  const key = process.env.VITE_FIREBASE_API_KEY || firebase.apiKey;
  const reply = await fetch(
    'https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + encodeURIComponent(key),
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken: token }),
      signal: AbortSignal.timeout(8000),
    },
  );
  if (!reply.ok) throw Error();
  const user = (await reply.json()).users?.[0];
  const claims = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8'));
  if (
    !user?.localId ||
    user.disabled ||
    !user.emailVerified ||
    user.localId !== claims.sub ||
    claims.aud !== projectId ||
    claims.iss !== 'https://securetoken.google.com/' + projectId ||
    claims.firebase?.tenant ||
    claims.email_verified !== true ||
    user.email !== claims.email ||
    !Number.isSafeInteger(claims.auth_time) ||
    claims.auth_time < Number(user.validSince || 0) ||
    !Number.isSafeInteger(claims.exp) ||
    claims.exp <= Date.now() / 1000
  )
    throw Error();
  return { uid: user.localId, owner: user.email === 'adityakty77@gmail.com' };
}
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
      actor = await account(token);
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
