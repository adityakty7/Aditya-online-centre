import { allowPost } from './_guard.js';
import { readFile } from 'node:fs/promises';
import { account } from './_firebase.js';
import { createHash } from 'node:crypto';
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store');
  if (req.method !== 'POST') return res.status(405).end();
  if (!allowPost(req, res, 'archive', 60)) return;
  const token = /^Bearer (\S+)$/.exec(req.headers.authorization || '')?.[1];
  if (!token) return res.status(401).end();
  let user;
  try {
    user = await account(token);
  } catch {
    return res.status(401).end();
  }
  if (!user.owner) return res.status(403).end();
  const data = await readFile(process.cwd() + '/private-build/source.zip');
  const hash = createHash('sha256').update(data).digest('hex');
  const size = 3 * 1024 * 1024;
  const part = req.body?.part;
  if (!Number.isInteger(part) || part < 0 || part * size >= data.length) return res.status(400).end();
  res.setHeader('Content-Type', 'application/octet-stream');
  res.setHeader('X-Archive-Hash', hash);
  res.setHeader('X-Archive-Parts', String(Math.ceil(data.length / size)));
  res.status(200).end(data.subarray(part * size, (part + 1) * size));
}
