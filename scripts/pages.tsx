import { guides, guidePath } from '../src/data/guides';
import { advice, renderGuide, guideStyle } from './guidePage';
// Pre-render the same public React views for visitors, crawlers and link previews.
// Private views never enter this generator. Checkout still waits for live data.
import React from 'react';
import { prerender } from 'react-dom/static';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname } from 'node:path';
import { withBiharServices } from '../src/data/biharServices';
import App from '../src/App';
import type { DigitalService } from '../src/types';
import { metadata, origin, readRoute, routeUrl } from '../src/utils/routes';
import { INITIAL_SERVICES } from '../src/data/initialCatalog';
const escape = (s: string) =>
  s.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const json = (value: unknown) => JSON.stringify(value).replaceAll('<', '\\u003c');
const template = readFileSync('dist/index.html', 'utf8')
  .replace(/<title>.*?<\/title>/, '<!--page-head-->')
  .replace(/<meta data-seo[^>]*>/g, '');
if (!template.includes('<!--page-head-->') || !template.includes('<div id="root"></div>'))
  throw Error('Unexpected app shell');
const shell = template.replace(
  '<!--page-head-->',
  '<title>Aditya Online Centre</title><meta data-seo name="robots" content="noindex,nofollow">',
);
writeFileSync('dist/app-shell.html', shell);
mkdirSync('dist/hi', { recursive: true });
writeFileSync('dist/hi/app-shell.html', shell.replace('<html lang="en">', '<html lang="hi">'));
const rows: DigitalService[] = JSON.parse(readFileSync('scripts/public-catalogue.json', 'utf8'));
const services = withBiharServices(rows).map((row) => ({ ...INITIAL_SERVICES.find((s) => s.id === row.id), ...row }));
const urls = Array.from(
  readFileSync('public/sitemap.xml', 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g),
  (m) => new URL(m[1]),
);
if (urls.length !== 2 * (services.length + guides.length + 5)) throw Error('Public page count mismatch');
const seen = new Set<string>();
// Include only local, publicly rendered artwork. Never inventory uploads or arbitrary URLs.
const pageImages = new Map<string, string[]>();
function recordArtwork(url: string, html: string) {
  const files = new Set<string>();
  for (const [, src] of html.matchAll(/<img\b[^>]*?\ssrc="([^"]+)"/g)) {
    if (/^\/assets\/(?:tiles\/catalog-[a-z]+-\d+\.webp|services\/(?:popular-[a-z-]+|[a-z-]+-cover)\.webp|paper-studio\/(?:digital-shop|centre-site|resume|biodata|photos|forms)\.webp|owner\/aditya-kumar-blazer\.jpg)$/.test(src)) {
      files.add(origin + src);
    }
  }
  pageImages.set(url, [...files]);
}
for (const url of urls) {
  const path = url.pathname;
  const { view, serviceId, lang } = readRoute('', path);
  const guide = guides.find(g => guidePath(g, lang === 'en') === path);
  if (
    url.origin !== origin ||
    url.search ||
    (!guide && path !== routeUrl(view, serviceId, 'all', lang)) ||
    seen.has(path)
  )
    throw Error('Incorrect public route ' + path);
  seen.add(path);
  const service = services.find((s) => s.id === serviceId) ?? null;
  const { title, links, tags, graph } = metadata(view, lang, service, guide ? {
    slug: guide.slug, title: guide.title[lang === 'en' ? 0 : 1],
    summary: advice[guide.slug].intro[lang === 'en' ? 0 : 1],
    cover: '/assets/services/' + guide.image + '-cover.webp',
  } : undefined);
  if (
    !links.canonical ||
    links.canonical !== url.href ||
    !existsSync('dist' + new URL(tags['og:image']).pathname)
  )
    throw Error('Missing canonical or image ' + path);
  const head = [
    '<title>' + escape(title) + '</title>',
    ...Object.entries(tags).map(
      ([k, v]) =>
        '<meta data-seo ' +
        (k.startsWith('og:') ? 'property' : 'name') +
        '="' +
        k +
        '" content="' +
        escape(v) +
        '">',
    ),
    ...Object.entries(links).map(
      ([k, v]) =>
        '<link data-seo rel="' +
        (k === 'canonical' ? 'canonical"' : 'alternate" hreflang="' + k + '"') +
        ' href="' +
        escape(v) +
        '">',
    ),
    '<script data-seo type="application/ld+json">' +
      json({ '@context': 'https://schema.org', '@graph': graph }) +
      '</script>',
  ].join('\n');
  // Guides work without the app bundle, Firebase or JavaScript.
  if (guide) {
    const dest = 'dist' + path + '.html';
    mkdirSync(dirname(dest), { recursive: true });
    const guideHtml = '<!doctype html><html lang="' + lang + '"><head><meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="/favicon.svg">' +
      head + '<style>' + guideStyle + '</style></head><body>' + renderGuide(guide, lang, services) + '</body></html>';
    recordArtwork(url.href, guideHtml);
    writeFileSync(dest, guideHtml);
    continue;
  }
  let failed = false;
  const { prelude } = await prerender(<App path={path} seed={services} />, {
    // Keep static routes visible on first paint without a streamed fallback swap.
    progressiveChunkSize: 1024 * 1024,
    onError(err) {
      console.error(err);
      failed = true;
    },
  });
  const markup = await new Response(prelude).text();
  if (failed || markup.includes('<!--$?-->') || (markup.match(/<h1\b/g) || []).length !== 1 || markup.includes('<!--$!-->'))
    throw Error('Incomplete HTML ' + path);
  // A small first-paint snapshot keeps the service readable while Firestore connects.
  const seed = service
    ? [
        service,
        ...services
          .filter((s) => s.category === service.category && s.id !== service.id)
          .slice(0, 4)
          .map(({ id, category, titleEn, titleHi, isActive }) => ({
            id,
            category,
            titleEn,
            titleHi,
            isActive,
          })),
      ]
    : view === 'services'
      ? services.map(
          ({
            id,
            category,
            titleEn,
            titleHi,
            descEn,
            descHi,
            priceInr,
            estimatedTimeEn,
            estimatedTimeHi,
            isActive,
            documentRequirementsJson,
            customFieldsJson,
          }) => ({
            id,
            category,
            titleEn,
            titleHi,
            descEn,
            descHi,
            priceInr,
            estimatedTimeEn,
            estimatedTimeHi,
            isActive,
            documentRequirementsJson,
            customFieldsJson,
          }),
        )
      : null;
  const content =
    (seed
      ? '<script type="application/json" id="catalogue-seed" data-path="' +
        path +
        '">' +
        json(seed) +
        '</script>'
      : '') +
    '<div id="root">' +
    markup +
    '</div>';
  const html = template
    .replace('<html lang="en">', '<html lang="' + lang + '">')
    .replace('<!--page-head-->', () => head)
    .replace('<div id="root"></div>', () => content);
  const dest = 'dist' + (path === '/' ? '/index' : path) + '.html';
  mkdirSync(dirname(dest), { recursive: true });
  recordArtwork(url.href, html);
  writeFileSync(dest, html);
}
console.log(seen.size, 'public HTML pages built');

// Enrich the existing sitemap after pre-rendering, with no change to page URLs.
const sitemap = readFileSync('dist/sitemap.xml', 'utf8')
  .replace('<urlset ', '<urlset xmlns:image="http://www.google.com/schemas/sitemap-image/1.1" ')
  .replace(/<loc>([^<]+)<\/loc>/g, (loc, url) => loc +
    (pageImages.get(url) || []).map(src =>
      '<image:image><image:loc>' + escape(src) + '</image:loc></image:image>'
    ).join(''));
writeFileSync('dist/sitemap.xml', sitemap);
