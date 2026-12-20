import assert from 'node:assert/strict';
import fs from 'node:fs';
const read = (p) => fs.readFileSync('dist/' + p, 'utf8');
const urls = [...read('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
const indexed = new Map(JSON.parse(fs.readFileSync('src/data/indexedIds.json', 'utf8')));
const count = indexed.size;
assert.ok(count > 0);
const guides = urls.filter(url => new URL(url).pathname.startsWith('/guides/'));
assert.ok(guides.length >= 8);
assert.equal(urls.length, 2 * (count + guides.length + 5));
// Check the actual rendered artwork, including service pages opened from search.
const icons = new Map();
function verifyIcons(html, expectedCount, path) {
  const seen = new Set();
  const stages = html.matchAll(/data-testid="service-3d-stage-([^"]+)"[^>]*><span [^>]*class="catalog-icon" style="([^"]+)"/g);
  for (const [, id, style] of stages) {
    const sheet = /background-image:url\(([^)]+)\)/.exec(style)?.[1];
    const position = /background-position:([^;]+)/.exec(style)?.[1];
    assert.ok(sheet && fs.existsSync('dist' + sheet) && position, 'Missing icon for ' + id);
    const tile = sheet + '#' + position;
    assert.ok(indexed.has(id), id);
    if (path.includes('/services/')) assert.ok(path.endsWith('/' + indexed.get(id)), path);
    if (icons.has(id)) assert.equal(icons.get(id), tile, 'Inconsistent icon for ' + id);
    icons.set(id, tile);
    seen.add(id);
  }
  assert.equal(seen.size, expectedCount, 'Missing service artwork on ' + path);
}

const popularTargets = new Map();
function verifyPopular(html, home) {
  const cards = [...html.matchAll(/<a class="stack-card" href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)];
  assert.equal(cards.length, 8, 'Popular services on ' + home);
  const prices = [60, 80, 60, 60, 50, 80, 40, 499];
  const files = new Set();
  const colors = new Set();
  for (const [i, [, href, card]] of cards.entries()) {
    const target = new URL(href, 'https://example.org');
    assert.equal(target.pathname, home === '/' ? '/services' : '/hi/services');
    const category = target.searchParams.get('category');
    assert.ok(category);
    const image = /<img class="popular-art" alt="([^"]+)"[^>]+src="([^"]+)"/.exec(card);
    assert.ok(image && image[1].length > 20, 'Missing artwork description on ' + href);
    assert.match(image[2], /^\/assets\/services\/popular-[a-z-]+\.webp$/);
    assert.ok(fs.existsSync('dist' + image[2]));
    files.add(image[2]);
    assert.equal(card.includes('class="popular-badge"'), [0, 1, 2, 6, 7].includes(i));
    assert.ok(card.includes('₹' + prices[i] + '</b>') || card.includes('₹' + prices[i] + ' से</b>'));
    const color = /background-color:(#[a-f0-9]{6})/.exec(cards[i][0])?.[1];
    assert.ok(color, 'Missing card color on ' + href);
    colors.add(color);
    const key = [i, category, image[2], color];
    if (popularTargets.has(i)) assert.deepEqual(popularTargets.get(i), key);
    popularTargets.set(i, key);
  }
  assert.equal(files.size, cards.length);
  assert.equal(colors.size, cards.length);
  assert.equal(new Set(cards.map(card => card[1])).size, cards.length);
}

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
  for (const [tag] of html.matchAll(/<img\b[^>]*>/g)) {
    assert.match(tag, /\balt="/, 'Missing alt on ' + p);
    const src = /\bsrc="([^"]+)"/.exec(tag)?.[1];
    if (src?.startsWith('/assets/')) assert(fs.existsSync('dist' + src), src);
    if (src?.endsWith('-cover.webp') || src?.startsWith('/assets/paper-studio/')) {
      assert.match(tag, /\balt="[^"]+"/, 'Missing description for ' + src);
    }
  }
  for (const id of ['work-samples', 'free-tools']) {
    const home = lang === 'hi' ? '/hi' : '/';
    assert(html.includes('href="' + home + '#' + id + '"'), 'Missing section link on ' + p);
    if (p === home) assert(html.includes('id="' + id + '"'));
  }
  if (p === '/' || p === '/hi') {
    assert.match(html, /<img(?=[^>]*loading="lazy")[^>]*src="\/assets\/services\/resume-cover\.webp"/);
    assert(!html.includes('Resume &amp; biodata'));
    verifyPopular(html, p);
    for (const guide of guides) {
      const href = (lang === 'hi' ? '/hi' : '') + new URL(guide).pathname;
      assert(html.includes('href="' + href + '"'), 'Missing guide link ' + href);
    }
  }
  titles.add(one(/<title>(.*?)<\/title>/g));
  descriptions.add(one(/name="description" content="(.*?)"/g));
  const graph = JSON.parse(one(/type="application\/ld\+json">(.*?)<\/script>/g))['@graph'];
  const business = graph.find(o => o['@type'] === 'LocalBusiness');
  assert.equal(business.address.addressLocality, 'Kateya');
  assert.ok(business.priceRange, 'Missing priceRange on ' + p);
  assert.ok(Array.isArray(business.sameAs) && business.sameAs.length > 0, 'Missing sameAs on ' + p);
  if (!p.includes('/guides/')) {
    assert(!html.includes('rel="modulepreload" crossorigin href="/assets/firebase-'), 'Firebase preloaded on ' + p);
    assert(html.includes('rel="preload" as="font"'), 'Font preload missing on ' + p);
  }
  if (/\/(contact|privacy|terms)$/.test(p)) {
    assert.match(html, /rel="modulepreload" crossorigin href="\/assets\/InfoPagesView-[^"]+"/, 'Info chunk preload missing on ' + p);
  }
  assert.equal(business.openingHoursSpecification.dayOfWeek.length, 6);
  assert.equal(business.url, origin + '/');
  if (p.includes('/guides/')) {
    const article = graph.find(o => o['@type'] === 'Article');
    assert.equal(article.url, url);
    assert.equal(article.inLanguage, lang + '-IN');
    assert(graph.some(o => o['@type'] === 'BreadcrumbList'));
    assert(!html.includes('type="module"'));
    for (const [,href] of html.matchAll(/<a [^>]*href="(\/[^"#]+)"/g)) {
      assert(unique.has(origin + href), 'Missing guide destination ' + href);
    }
  }
  if (p.includes('/services/')) {
    for (const type of ['Service', 'BreadcrumbList']) assert(graph.some((o) => o['@type'] === type));
    const serviceData = graph.find(o => o['@type'] === 'Service');
    assert.equal(serviceData.url, url);
    if (serviceData.offers) {
      assert.equal(serviceData.offers.priceCurrency, 'INR');
      assert(serviceData.offers.price > 0 && serviceData.offers.url === url);
    }
    verifyIcons(html, 1, p);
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
    for (const raw of ['>voter id<', '>pan<', '>driving licence vehicle rc<']) {
      assert(!html.includes(raw), 'Raw category label ' + raw + ' on ' + p);
    }
    verifyIcons(html, count, p);
    const links = new Set(
      Array.from(html.matchAll(/<a [^>]*?href="(\/(?:hi\/)?services\/[^"]+)"/g), (m) => m[1]),
    );
    assert.equal(links.size, count);
    for (const link of links) assert(unique.has(origin + link));
  }
}
assert.equal(new Set(icons.values()).size, count, 'Duplicate service artwork');
assert.equal(titles.size, urls.length);
assert.equal(descriptions.size, urls.length);
assert.equal(service, count * 2);
assert(read('app-shell.html').includes('noindex,nofollow'));
const robots = read('robots.txt');
assert(robots.includes('Disallow: /app-shell') && robots.includes('Disallow: /api/'));
for (const [, modified] of read('sitemap.xml').matchAll(/<lastmod>([^<]+)<\/lastmod>/g)) {
  assert.match(modified, /^\d{4}-\d{2}-\d{2}$/, 'Bad lastmod ' + modified);
}
assert(!read('app-shell.html').includes('application/ld+json'));
console.log({
  titles: titles.size,
  descriptions: descriptions.size,
  hi,
  service,
  urls: unique.size,
  guidePages: guides.length * 2,
  uniqueServiceIcons: icons.size,
  popularServices: popularTargets.size,
  privateShell: 'noindex',
});
