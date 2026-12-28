import { createRequire } from 'node:module';
const projectId = 'gen-lang-client-0774506168';
export const database = 'ai-studio-adityaonlinecent-66ac6c85-22d9-4621-97c1-ac4ad93118d4';
// Ask Firebase Auth to validate the ID token and return the current account.
// Use the server response for identity, and check project and revocation too.
export async function account(token) {
  const key = process.env.VITE_FIREBASE_API_KEY || createRequire(import.meta.url)('../firebase-applet-config.json').apiKey;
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
  return {
    authTime: claims.auth_time,
    uid: user.localId,
    verifiedEmail: user.email,
    owner: user.email === 'adityakty77@gmail.com',
  };
}
export function service({ initializeApp, cert, getApps }) {
  const current = getApps().find((app) => app.name === 'business');
  if (current) return current;
  const env = process.env;
  const raw =
    env.FIREBASE_SERVICE_ACCOUNT_B64 ||
    env.FIREBASE_SERVICE_ACCOUNT ||
    env.FIREBASE_SERVICE_ACCOUNT_JSON;
  let creds;
  if (raw) {
    const value = raw.trim();
    creds = JSON.parse(
      value.startsWith('{') || value.startsWith('"')
        ? value
        : Buffer.from(value, 'base64').toString('utf8'),
    );
    if (typeof creds === 'string') creds = JSON.parse(creds);
  } else {
    if (!env.FIREBASE_PRIVATE_KEY || !env.FIREBASE_CLIENT_EMAIL) return null;
    creds = {
      project_id: env.FIREBASE_PROJECT_ID || projectId,
      private_key: env.FIREBASE_PRIVATE_KEY,
      client_email: env.FIREBASE_CLIENT_EMAIL,
    };
  }
  if ((creds.project_id || creds.projectId) !== projectId) throw Error('Wrong project');
  const credentials = {
    projectId,
    clientEmail: creds.client_email || creds.clientEmail,
    privateKey: (creds.private_key || creds.privateKey).replace(/\\n/g, '\n'),
  };
  return initializeApp({ projectId, credential: cert(credentials) }, 'business');
}
