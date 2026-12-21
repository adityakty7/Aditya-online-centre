// A bounded, per-warm-instance burst guard. A platform firewall is still needed
// for global quotas across instances. Never store raw IPs or request bodies.
import { createHmac, randomBytes } from 'node:crypto';
import { isIP } from 'node:net';

const salt = randomBytes(32);
const buckets = new Map();
const minute = 60000;

export function withinLimit(scope, identity, max, now = Date.now()) {
  const key = createHmac('sha256', salt).update(scope + ':' + identity).digest('hex');
  let slot = buckets.get(key);
  if (!slot || now >= slot.until) {
    if (buckets.size >= 8192) {
      for (const [id, value] of buckets) if (now >= value.until) buckets.delete(id);
      if (buckets.size >= 8192) return false;
    }
    slot = { count: 0, until: now + minute };
    buckets.set(key, slot);
  }
  return ++slot.count <= max;
}

export function rejectBurst(res) {
  res.setHeader('Retry-After', '60');
  res.status(429).json({ error: 'Too many requests. Please retry in one minute.' });
  return false;
}

export function allowPost(req, res, scope, limit) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (req.headers['sec-fetch-site'] === 'cross-site') {
    res.status(403).end();
    return false;
  }
  const type = req.headers['content-type'];
  if (!type || !/^application\/json(?:\s*;|$)/i.test(type)) {
    res.status(415).end();
    return false;
  }
  const ip = process.env.VERCEL === '1'
    ? req.headers['x-vercel-forwarded-for']?.split(',')[0].trim()
    : req.socket?.remoteAddress;
  if (ip && isIP(ip) && !withinLimit(scope, ip, limit)) return rejectBurst(res);
  return true;
}
