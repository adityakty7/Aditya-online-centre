import assert from 'node:assert/strict';
import business from '../api/business.js';
import archive from '../api/archive.js';
import closeFiles from '../api/close-files.js';
import webhook from '../api/whatsapp-webhook.js';
import { withinLimit, allowPost } from '../api/_guard.js';

function response() {
  return {
    headers: {},
    setHeader(key, value) { this.headers[key] = value; },
    status(code) { this.code = code; return this; },
    end() {}, send() {}, json() {},
  };
}
const json = { 'content-type': 'application/json; charset=utf-8' };
for (const handler of [business, archive, closeFiles]) {
  for (const [method, headers, expected] of [
    ['GET', {}, 405], ['POST', {}, 415], ['POST', { 'content-type': 'text/plain' }, 415],
    ['POST', { ...json, 'sec-fetch-site': 'cross-site' }, 403], ['POST', json, 401],
  ]) {
    const res = response();
    await handler({ method, headers, body: { action: 'list' } }, res);
    assert.equal(res.code, expected);
    assert.match(res.headers['Cache-Control'], /no-store/);
  }
}
assert(withinLimit('test', 'demo', 1, 0));
assert(!withinLimit('test', 'demo', 1, 59999));
assert(withinLimit('other', 'demo', 1, 59999));
assert(withinLimit('test', 'demo', 1, 60000));
process.env.VERCEL = '1';
const req = { headers: { ...json, 'x-vercel-forwarded-for': '192.0.2.1' } };
assert(allowPost(req, response(), 'mock', 1));
const limited = response();
assert(!allowPost(req, limited, 'mock', 1));
assert.equal(limited.code, 429);
assert.equal(limited.headers['Retry-After'], '60');

process.env.WHATSAPP_BOT_ENABLED = 'true';
process.env.WHATSAPP_PHONE_NUMBER_ID = 'demo';
process.env.WHATSAPP_TOKEN = 'demo';
process.env.WHATSAPP_APP_SECRET = 'local-test-only';
for (const [size, status] of [[2, 401], [3 * 1024 * 1024 + 1, 413]]) {
  const res = response();
  await webhook({ method: 'POST', headers: {}, async *[Symbol.asyncIterator]() { yield Buffer.alloc(size); } }, res);
  assert.equal(res.code, status);
  assert.equal(res.headers['Cache-Control'], 'no-store');
}
console.log('API guard and webhook checks passed');
