import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';

// React streaming SSR emits two inline scripts. Review their content before
// updating the pinned hashes when upgrading React. Never auto-approve new JS.
const headers = JSON.parse(fs.readFileSync('vercel.json')).headers.find(h => h.source === '/(.*)').headers;
const policy = headers.find(h => h.key === 'Content-Security-Policy').value;
const scripts = policy.split(';').find(d => d.trim().startsWith('script-src ')).trim().split(/\s+/);
assert(!scripts.includes("'unsafe-inline'") && !scripts.includes("'unsafe-eval'"));
const pages = fs.readdirSync('dist', { recursive: true }).filter(p => p.endsWith('.html'));
assert(pages.includes('index.html'));
for (const path of pages) {
  const page = fs.readFileSync('dist/' + path, 'utf8');
  for (const [, attrs, body] of page.matchAll(/<script\b([^>]*)>(.*?)<\/script>/gis)) {
    if (/\btype="application\/(?:ld\+)?json"/i.test(attrs)) continue;
    if (/\bsrc=/i.test(attrs)) {
      assert(/\bsrc="\/(?!\/)/.test(attrs), 'Review script origin on ' + path);
      continue;
    }
    const hash = createHash('sha256').update(body).digest('base64');
    assert(scripts.includes("'sha256-" + hash + "'"), 'Review new inline script on ' + path);
  }
}
console.log('CSP checked for', pages.length, 'HTML files');
