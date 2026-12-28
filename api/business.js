import { allowPost, withinLimit, rejectBurst } from './_guard.js';
import { account, service, database } from './_firebase.js';
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store');
  if (req.method !== 'POST') return res.status(405).end();
  if (!allowPost(req, res, 'business', 150)) return;
  const b = req.body;
  if (
    !b ||
    typeof b.action !== 'string' ||
    JSON.stringify(b).length > (b.action === 'replyFile' ? 710000 : 12000)
  )
    return res.status(400).end();
  const token = /^Bearer (\S+)$/.exec(req.headers.authorization || '')?.[1];
  const verify = b.action === 'verify';
  if (!verify && !token) return res.status(401).end();
  if (verify && (typeof b.token !== 'string' || !/^[a-f0-9]{48}$/.test(b.token)))
    return res.status(400).end();
  let app, actor, db, logic;
  try {
    const { getFirestore } = await import('firebase-admin/firestore');
    const sdk = await import('firebase-admin/app');
    logic = await import('./_business.js');
    try {
      app = service(sdk);
      if (!app)
        return res
          .status(503)
          .json({ error: 'Cloud billing is not configured.', code: 'setup_required' });
    } catch {
      return res.status(503).json({ error: 'Check billing configuration.', code: 'setup_invalid' });
    }
    db = getFirestore(app, database);
  } catch (error) {
    console.error('Billing dependency', error.code || 'startup');
    return res
      .status(503)
      .json({ error: 'Billing service unavailable.', code: error.code || 'startup' });
  }
  if (!verify) {
    try {
      actor = await account(token);
    } catch {
      return res.status(401).end();
    }
  }
  if (actor && !actor.owner && !withinLimit('customer', actor.uid, 50)) {
    rejectBurst(res);
    return;
  }
  if (b.action === 'orderEmail') {
    if (process.env.VERCEL_ENV !== 'production' || !process.env.AOC_GMAIL_APP_PASSWORD)
      return res.status(200).json({state:'inactive'});
    try {
      const {orderEmail} = await import('./_orderEmail.js');
      const state = await orderEmail(db, actor, b);
      return res.status(200).json({state});
    } catch {
      return res.status(503).json({state:'unavailable'});
    }
  }
  if (b.action === 'backups') {
    if (!actor?.owner || (b.enable === true && Date.now() / 1000 - actor.authTime > 300))
      return res.status(403).end();
    try {
      const { schedule } = await import('./_backups.js');
      return res.status(200).json(await schedule(app, database, b.enable === true));
    } catch {
      return res
        .status(503)
        .json({
          error:
            'Backup schedule unavailable. Check Google Cloud billing and Firestore backup schedule permissions.',
        });
    }
  }
  try {
    const data = await logic.business(db, actor, b);
    return res.status(200).json(data);
  } catch (e) {
    if (e instanceof logic.InputError) return res.status(400).json({ error: e.message });
    console.error('Billing operation failed', e.code || 'unknown');
    return res.status(503).json({ error: 'Temporarily unavailable. Refresh before retrying.' });
  }
}
