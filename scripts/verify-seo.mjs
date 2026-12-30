import assert from 'node:assert/strict';
import fs from 'node:fs';
const read = (p) => fs.readFileSync('dist/' + p, 'utf8');
import sharp from 'sharp';
const xml = read('sitemap.xml');
assert(xml.includes('xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"'));
const listed = new Map([...xml.matchAll(/<url><loc>([^<]+)<\/loc>(.*?)<\/url>/g)].map(([, page, body]) =>
  [page, [...body.matchAll(/<image:loc>([^<]+)<\/image:loc>/g)].map(m => m[1])]));
const imageFiles = new Set();
const checked = new Map();
async function dimensions(src) {
  assert.match(src, /^\/[a-zA-Z0-9._/-]+$/);
  assert(!src.includes('..'));
  if (!checked.has(src)) checked.set(src, await sharp('dist' + src).metadata());
  return checked.get(src);
}
const urls = [...read('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
const indexed = new Map(JSON.parse(fs.readFileSync('src/data/indexedIds.json', 'utf8')));
const count = indexed.size;
assert.ok(count > 0);
const guides = urls.filter(url => new URL(url).pathname.startsWith('/guides/'));
assert.ok(guides.length >= 16);
assert.equal(urls.length, 2 * (count + guides.length + 5));
// Check the actual rendered artwork, including service pages opened from search.
const icons = new Map();
function verifyIcons(html, expectedCount, path) {
  const seen = new Set();
  const stages = html.matchAll(/data-testid="service-3d-stage-([^"]+)"[^>]*><span [^>]*class="catalog-icon"[^>]*><img ([^>]+)>/g);
  for (const [, id, attrs] of stages) {
    const src = /src="(\/assets\/tiles\/catalog-[a-z]+-\d+(?:-small)?\.webp)"/.exec(attrs)?.[1];
    assert.ok(src && fs.existsSync('dist' + src), 'Missing icon for ' + id);
    const detail = path.includes('/services/');
    assert.equal(src.endsWith('-small.webp'), !detail, 'Wrong icon size for ' + id);
    assert.ok(attrs.includes(detail ? 'loading="eager"' : 'loading="lazy"'));
    const tile = src.replace('-small.webp','.webp');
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
  const prices = [49, 80, 60, 49, 49, 149, 40, 499];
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
const edges = new Map();
const fragments = new Map();
const anchors = [];
let relatedCount = 0;
function checkNavigation(url, html) {
  const { origin, pathname } = new URL(url);
  const targets = new Set();
  edges.set(url, targets);
  fragments.set(url, new Set([...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1])));
  for (const [, raw] of html.matchAll(/<a\b[^>]*?\shref="([^"]+)"/g)) {
    const dest = new URL(raw.replaceAll('&amp;', '&'), url);
    if (dest.origin !== origin) continue;
    const page = origin + dest.pathname;
    if (dest.pathname === '/sitemap') {
      assert(fs.existsSync('dist/sitemap.html'));
      continue;
    }
    if (['/downloads/paper-studio','/tools','/hi/tools'].includes(dest.pathname)) continue;
    assert(unique.has(page), 'Broken link ' + url + ' -> ' + raw);
    if (dest.hash) anchors.push([page, dest.hash.slice(1), pathname]);
    if (!dest.searchParams.has('view') && url !== page) targets.add(page);
  }
  if (pathname.includes('/services/') || pathname.includes('/guides/')) {
    const hi = pathname.startsWith('/hi/');
    assert(targets.has(origin + (hi ? pathname.slice(3) : '/hi' + pathname)), 'Missing language link ' + url);
    assert(html.includes('aria-current="page"'), 'Missing breadcrumb ' + url);
    if (pathname.includes('/services/')) {
      const block = html.match(/<nav[^>]+data-related-services="true"[^>]*>(.*?)<\/nav>/s)?.[1] || '';
      const links = [...block.matchAll(/href="([^"]+)"/g)].map(m => m[1]);
      assert(links.length <= 4 && links.length === new Set(links).size);
      for (const link of links) {
        assert(link !== pathname && link.startsWith(hi ? '/hi/services/' : '/services/'), link);
      }
      relatedCount += links.length;
    } else {
      const related = [...targets].filter(t => t.startsWith(origin + (hi ? '/hi/guides/' : '/guides/')));
      assert.equal(related.length, 3, 'Related guides on ' + url);
    }
  }
}
const linkedGuides = new Set();
const guideQuestions = new Set();
let longTitles = 0;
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
  checkNavigation(url, html);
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
  const file = await dimensions(new URL(preview).pathname);
  for (const key of ['width','height']) assert.equal(one(new RegExp('property="og:image:' + key + '" content="(.*?)"', 'g')), String(file[key]), p);
  assert.equal(one(/property="og:image:type" content="(.*?)"/g), 'image/' + file.format);
  assert.ok(one(/property="og:image:alt" content="(.*?)"/g).trim());
  const images = listed.get(url);
  assert.ok(images && new Set(images).size === images.length, p);
  const rendered = new Set([...html.matchAll(/<img\b[^>]*?\ssrc="([^"]+)"/g)].map(m => m[1]));
  for (const src of images) {
    const parsed = new URL(src);
    assert.equal(parsed.origin, origin);
    assert.match(parsed.pathname, /^\/assets\/(services|tiles|paper-studio|owner)\//);
    assert.ok(rendered.has(parsed.pathname), src);
    imageFiles.add(src);
  }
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
    assert.match(tag, /\bwidth="[1-9]\d*"/, p);
    assert.match(tag, /\bheight="[1-9]\d*"/, p);
    const candidates = /\bsrcset="([^"]+)"/i.exec(tag)?.[1];
    if (candidates) {
      assert.match(tag, /\bsizes="/, p);
      for (const entry of candidates.split(',')) {
        const [asset, width] = entry.trim().split(/\s+/);
        assert.equal((await dimensions(asset)).width + 'w', width, asset);
      }
    }
    if (src?.startsWith('/assets/paper-studio/')) {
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
  const title = one(/<title>(.*?)<\/title>/g);
  if (title.replace(/&(?:amp|lt|gt|quot|#39);/g, '_').length > 60) longTitles++;
  assert.ok(title.trim().length > 0, 'Empty title on ' + p);
  titles.add(title);
  descriptions.add(one(/name="description" content="(.*?)"/g));
  const graph = JSON.parse(one(/type="application\/ld\+json">(.*?)<\/script>/g))['@graph'];
  if (p.includes('/services/') || p.includes('/guides/')) {
    const primary = graph.find(o => o['@type'] === 'ImageObject');
    assert.ok(primary && images.includes(primary.contentUrl), p);
    assert.ok(graph.some(o => o.primaryImageOfPage?.['@id'] === primary['@id']), p);
    const info = await dimensions(new URL(primary.contentUrl).pathname);
    assert.equal(primary.width, info.width);
    assert.equal(primary.height, info.height);
    if (p.endsWith('/services/disability-udid')) assert.ok(preview.endsWith('/certificate-cover.webp'));
  }
  const business = graph.find(o => o['@type'] === 'LocalBusiness');
  assert.equal(business.address.addressLocality, 'Kateya');
  assert.equal(business.openingHoursSpecification.dayOfWeek.length, 6);
  assert.equal(business.url, origin + '/');
  if (p.includes('/guides/')) {
    const article = graph.find(o => o['@type'] === 'Article');
    assert.equal(article.url, url);
    assert.equal(article.headline, one(/<h1>(.*?)<\/h1>/g).replaceAll('&amp;', '&').replaceAll('&#x27;', "'"));
    const qa = [...html.matchAll(/<details><summary>([^<]+)<\/summary><p>([^<]+)<\/p><\/details>/g)];
    assert.ok(qa.length >= 2, 'Missing guide answers: ' + p);
    for (const [, q, a] of qa) {
      assert.ok(q.length > 8 && a.length > 35, p);
      assert.equal(/[\u0900-\u097f]/.test(q), lang === 'hi', p);
      assert.ok(!guideQuestions.has(q), 'Repeated question: ' + q);
      guideQuestions.add(q);
    }
    const alternate = lang === 'hi' ? p.slice(3) : '/hi' + p;
    assert.ok(html.includes('href="' + alternate + '" lang="'), 'Missing language switch: ' + p);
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
    for (const [, link] of html.matchAll(/<a [^>]*href="(\/(?:hi\/)?guides\/[^"]+)"/g)) {
      assert.ok(unique.has(origin + link), 'Missing guide: ' + link);
      assert.equal(link.startsWith('/hi/'), lang === 'hi');
      linkedGuides.add(origin + link);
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
for (const [url, id, from] of anchors)
  assert(fragments.get(url)?.has(id), 'Missing fragment ' + url + '#' + id + ' from ' + from);
for (const hindi of [false, true]) {
  const root = new URL(urls[0]).origin + (hindi ? '/hi' : '/');
  const sameLanguage = url => /^\/hi(?:\/|$)/.test(new URL(url).pathname) === hindi;
  const distance = new Map([[root, 0]]);
  for (const [page, depth] of distance) {
    for (const link of edges.get(page)) {
      if (sameLanguage(link) && !distance.has(link)) distance.set(link, depth + 1);
    }
  }
  const missing = urls.filter(u => sameLanguage(u) && !distance.has(u));
  assert.deepEqual(missing, [], 'Unreachable pages from ' + root);
  console.log('Reachable', root, distance.size, 'max clicks', Math.max(...distance.values()));
}
for (const url of urls.filter(url => url.includes('/guides/'))) {
  assert.ok(linkedGuides.has(url), 'No service links to ' + url);
}
assert.equal(descriptions.size, urls.length);
assert.equal(service, count * 2);
for (const lang of ['en', 'hi']) {
  const shell = read((lang === 'hi' ? 'hi/' : '') + 'app-shell.html');
  assert(shell.includes('<html lang="' + lang + '">'));
  assert(shell.includes('noindex,nofollow'));
  assert(!shell.includes('application/ld+json'));
  assert(!shell.includes('rel="canonical"'));
}
for (const [path, meta] of checked) {
  if (!path.startsWith('/assets/tiles/') || !/-\d{3}\.webp$/.test(path)) continue;
  console.log('Image variant', path, meta.width, fs.statSync('dist' + path).size);
}
console.log({
  relatedCount,
  indexedArtwork: imageFiles.size,
  titles: titles.size,
  longTitles,
  descriptions: descriptions.size,
  hi,
  service,
  urls: unique.size,
  guidePages: guides.length * 2,
  guideQuestions: guideQuestions.size,
  uniqueServiceIcons: icons.size,
  popularServices: popularTargets.size,
  privateShell: 'noindex',
});
