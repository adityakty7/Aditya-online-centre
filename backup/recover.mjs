// Offline only. No production write path. Requires Node 22+.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, basename } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createHash, privateDecrypt, createDecipheriv } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
export function recover(key, manifest, load, kind = 'records') {
  if (
    !['records', 'files'].includes(kind) ||
    manifest.version !== 1 ||
    !/^[a-f0-9]{32}$/.test(manifest.run)
  )
    throw Error('Invalid input');
  const parts = manifest.parts.filter((p) => p.kind === kind);
  if (!parts.length) throw Error('Group not present');
  let previous = null,
    time = null;
  const rows = [],
    seen = new Set();
  for (const [i, p] of parts.entries()) {
    if (basename(p.name) !== p.name || !p.name.endsWith('-' + manifest.run + '.aoc'))
      throw Error('Invalid part');
    const raw = load(p.name);
    if (createHash('sha256').update(raw).digest('hex') !== p.hash) throw Error('Checksum mismatch');
    const enc = JSON.parse(raw);
    if (enc.version !== 1) throw Error('Version');
    const bytes = (k) => Buffer.from(enc[k], 'base64');
    const secret = privateDecrypt(
      { key: Buffer.from(key, 'base64'), type: 'pkcs8', format: 'der', oaepHash: 'sha256' },
      bytes('wrapped'),
    );
    if (bytes('tag').length !== 16 || bytes('iv').length !== 12) throw Error('Header');
    const cipher = createDecipheriv('aes-256-gcm', secret, bytes('iv'));
    cipher.setAuthTag(bytes('tag'));
    const data = JSON.parse(
      gunzipSync(Buffer.concat([cipher.update(bytes('body')), cipher.final()]), {
        maxOutputLength: 3200000,
      }),
    );
    time ||= data.readTime;
    if (
      data.root !==
        'projects/gen-lang-client-0774506168/databases/ai-studio-adityaonlinecent-66ac6c85-22d9-4621-97c1-ac4ad93118d4/documents' ||
      data.run !== manifest.run ||
      data.kind !== kind ||
      data.index !== i ||
      data.previous !== previous ||
      data.last !== (i === parts.length - 1) ||
      data.readTime !== time
    )
      throw Error('Incomplete set');
    for (const row of data.docs) {
      if (seen.has(row.path)) throw Error('Duplicate');
      seen.add(row.path);
      rows.push(row);
    }
    if (data.count !== rows.length) throw Error('Count mismatch');
    previous = p.hash;
  }
  return { readTime: time, hash: previous, rows };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , keyPath, manifestPath, kind = 'records', out] = process.argv;
  if (!manifestPath)
    throw Error('node recover.mjs key.json complete.aoc [records|files] [new-output.json]');
  const result = recover(
    JSON.parse(readFileSync(keyPath)).privateKey,
    JSON.parse(readFileSync(manifestPath)),
    (n) => readFileSync(join(dirname(manifestPath), n), 'utf8'),
    kind,
  );
  console.log('Decrypted and checked:', result.rows.length, result.readTime, result.hash);
  if (out) writeFileSync(out, JSON.stringify(result), { flag: 'wx', mode: 0o600 });
}
