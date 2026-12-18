import assert from 'node:assert/strict';
import fs from 'node:fs';
const read = (p) => fs.readFileSync('dist/' + p, 'utf8');
const urls = [...read('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
const count = JSON.parse(fs.readFileSync('src/data/indexedIds.json', 'utf8')).length;
assert.ok(count > 0);
assert.equal(urls.length, 2 * (count + 5));
const unique = new Set(urls);
const titles = new Set(),
  descriptions = new Set();
let service = 0,
  hi = 0;
for (const url of urls) {
  const { pathname: p, origin, search } = new URL(url);
  const lang = p.startsWith('/hi') ? 'hi' : 'en';
  assert.equal(search, '');
  assert(!/^\/(?:hi\/)?(admin|dashboard|order-form|track-order)(?:\/|$)/.test(p));
  if (lang === 'hi') hi++;
  const html = read((p === '/' ? 'index' : p.slice(1)) + '.html');
  const one = (re) => {
    const matches = Array.from(html.matchAll(re));
    assert.equal(matches.length, 1, re + ' ' + p);
    return matches[0][1];
  };
  assert(html.includes('<html lang="' + lang + '">'));
  assert.equal(one(/rel="canonical" href="(.*?)"/g), url);
  assert.equal(one(/property="og:url" content="([^"]+)"/g), url);
  assert(one(/name="robots" content="(.*?)"/g).startsWith('index,'));
  one(/<h1\b/g);
  const preview = one(/property="og:image" content="(.*?)"/g);
  assert(fs.existsSync('dist' + new URL(preview).pathname));
  assert.equal(one(/name="twitter:image" content="(.*?)"/g), preview);
  assert.equal(one(/name="twitter:card" content="(.*?)"/g), 'summary_large_image');
  if (p === '/' || p === '/hi') {
    assert.equal(preview, origin + '/aditya-share-03.jpg');
    assert.equal(one(/property="og:image:width" content="(.*?)"/g), '1200');
    assert.equal(one(/property="og:image:height" content="(.*?)"/g), '630');
  }
  titles.add(one(/<title>(.*?)<\/title>/g));
  descriptions.add(one(/name="description" content="(.*?)"/g));
  const graph = JSON.parse(one(/type="application\/ld\+json">(.*?)<\/script>/g))['@graph'];
  assert(graph.some((o) => o['@type'] === 'LocalBusiness'));
  if (p.includes('/services/')) {
    for (const type of ['Service', 'BreadcrumbList']) assert(graph.some((o) => o['@type'] === type));
    service++;
  }
  const alternates = Array.from(html.matchAll(/rel="alternate" hreflang="(.*?)" href="(.*?)"/g));
  assert.equal(alternates.length, 3);
  const english = p.replace(/^\/hi(?=\/|$)/, '') || '/';
  const hindi = english === '/' ? '/hi' : '/hi' + english;
  assert.deepEqual(Object.fromEntries(alternates.map(([, l, t]) => [l, t])), {
    'hi-IN': origin + hindi,
    'en-IN': origin + english,
    'x-default': origin + english,
  });
  for (const [, , t] of alternates) assert(unique.has(t));
  if (p.endsWith('/services')) {
    const links = new Set(
      Array.from(html.matchAll(/<a [^>]*?href="(\/(?:hi\/)?services\/[^"]+)"/g), (m) => m[1]),
    );
    assert.equal(links.size, count);
    for (const link of links) assert(unique.has(origin + link));
  }
}
assert.equal(titles.size, urls.length);
assert.equal(descriptions.size, urls.length);
assert.equal(service, count * 2);
assert(read('app-shell.html').includes('noindex,nofollow'));
assert(!read('app-shell.html').includes('application/ld+json'));
console.log({
  titles: titles.size,
  descriptions: descriptions.size,
  hi,
  service,
  urls: unique.size,
  privateShell: 'noindex',
});
