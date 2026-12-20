import { guides, guidePath } from '../src/data/guides.ts';
// Build from the same public, active catalogue as the storefront. Never query customer records.
import { readFileSync, writeFileSync } from 'node:fs';
import { withBiharServices } from '../src/data/biharServices.ts';
import { createHash } from 'node:crypto';
const config = JSON.parse(readFileSync('firebase-applet-config.json'));
const origin =
  process.env.VITE_SITE_ORIGIN?.replace(/\/+$/, '') || 'https://aditya-online-centre-jk87.vercel.app';
const fields =
  'id titleEn titleHi descEn descHi category instructionsEn instructionsHi requiredDocs estimatedTimeEn estimatedTimeHi priceInr isActive updatedAt documentRequirementsJson customFieldsJson'.split(
    ' ',
  );
const snapshot = 'scripts/public-catalogue.json';
const encode = (s) =>
  s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
async function fetchRecords() {
  if (process.env.SEO_OFFLINE === '1' && process.env.VERCEL_ENV !== 'production') return null;
  const url =
    'https://firestore.googleapis.com/v1/projects/' +
    config.projectId +
    '/databases/' +
    config.firestoreDatabaseId +
    '/documents:runQuery';
  const response = await fetch(url, {
    method: 'POST',
    signal: AbortSignal.timeout(15000),
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId: 'services' }],
        where: {
          fieldFilter: { field: { fieldPath: 'isActive' }, op: 'EQUAL', value: { booleanValue: true } },
        },
        select: { fields: fields.map((fieldPath) => ({ fieldPath })) },
      },
    }),
  });
  if (!response.ok) throw Error('Public catalogue unavailable');
  return response.json();
}
function readPublic({ document }) {
  const service = {};
  for (const k of fields) {
    const v = document.fields[k];
    if (v) service[k] = v.stringValue ?? v.booleanValue ?? Number(v.integerValue ?? v.doubleValue);
  }
  service.id ||= document.name.split('/').pop();
  if (
    !service.isActive ||
    !service.titleEn ||
    !service.titleHi ||
    !Number.isFinite(service.priceInr) ||
    !/^[\w-]{1,128}$/.test(service.id) ||
    service.id !== document.name.split('/').pop()
  )
    throw Error('Invalid public catalogue record');
  for (const key of ['documentRequirementsJson', 'customFieldsJson']) {
    const list = JSON.parse(service[key] || '[]');
    service[key] = JSON.stringify(
      list.map((row) =>
        Object.fromEntries(
          Object.entries(row).filter(([field]) =>
            [
              'id',
              'docId',
              'labelEn',
              'labelHi',
              'required',
              'type',
              'allowedFormats',
              'maxSizeKb',
              'instructionsEn',
              'instructionsHi',
            ].includes(field),
          ),
        ),
      ),
    );
  }
  return service;
}
const records = await fetchRecords().catch((err) => {
  if (process.env.VERCEL_ENV === 'production') throw err;
  console.warn('Using saved public catalogue:', err.message);
});
const remote = records
  ? records.filter((r) => r.document).map(readPublic)
  : JSON.parse(readFileSync(snapshot));
remote.sort((a, b) => a.id.localeCompare(b.id, 'en'));
const active = withBiharServices(remote);
if (!remote.length || new Set(active.map((s) => s.id)).size !== active.length)
  throw Error('Empty or duplicate service list');
active.sort((a, b) => a.id.localeCompare(b.id, 'en'));
if (records) writeFileSync(snapshot, JSON.stringify(remote, null, 2) + '\n');
const routes = active.map((s) => {
  const slug = /^srv-[a-z0-9]+(-[a-z0-9]+)*$/.test(s.id)
    ? s.id.slice(4)
    : 'item-' + createHash('sha256').update(s.id).digest('hex').slice(0, 16);
  return [s.id, slug];
});
if (new Set(routes.map((r) => r[1])).size !== routes.length) throw Error('Duplicate service slug');
writeFileSync('src/data/indexedIds.json', JSON.stringify(routes, null, 2) + '\n');
// lastmod only where a real content date exists (service updatedAt); never fake-fresh.
const lastmod = (s) => /^\d{4}-\d{2}-\d{2}/.test(s.updatedAt || '') ? s.updatedAt.slice(0, 10) : undefined;
const pages = [
  ['/', 'Home', 'होम'],
  ['/services', 'Services', 'सेवाएँ'],
  ['/contact', 'Contact', 'संपर्क'],
  ['/terms', 'Terms and cancellations', 'नियम और रद्दीकरण'],
  ['/privacy', 'Privacy', 'गोपनीयता'],
  ...guides.map(g => [guidePath(g, true), ...g.title]),
  ...active.map((s, i) => ['/services/' + routes[i][1], s.titleEn, s.titleHi, lastmod(s)]),
];
const hi = (p) => (p === '/' ? '/hi' : '/hi' + p);
const urls = pages
  .flatMap(([p, , , modified]) => [[p, modified], [hi(p), modified]])
  .map(([p, modified]) => '  <url><loc>' + encode(origin + p) + '</loc>' +
    (modified ? '<lastmod>' + modified + '</lastmod>' : '') + '</url>');
writeFileSync(
  'public/sitemap.xml',
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.join('\n') +
    '\n</urlset>\n',
);
const list = pages
  .map(
    ([p, en, hindi]) =>
      '<li><a href="' +
      p +
      '">' +
      encode(en) +
      '</a> <a lang="hi" href="' +
      hi(p) +
      '">' +
      encode(hindi) +
      '</a></li>',
  )
  .join('\n');
writeFileSync(
  'public/sitemap.html',
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>HTML Sitemap — Aditya Online Centre</title>
<meta name="robots" content="noindex,follow"><style>body{margin:2rem auto;max-width:65rem;padding:0 1rem;font:1rem/1.5 system-ui;color:#13243c;background:#fbf6ed}ul{padding:0;list-style:none}li{display:grid;grid-template-columns:1fr 1fr;border-bottom:1px solid #ccc;gap:1rem}a{padding:1rem 0;color:#963319}</style></head>
<body><main><h1>Aditya Online Centre</h1><p>Pages and services / <span lang="hi">पेज और सेवाएँ</span></p><ul>${list}</ul></main></body></html>\n`,
);
writeFileSync('public/robots.txt', 'User-agent: *\nAllow: /\nDisallow: /app-shell\nDisallow: /api/\n\nSitemap: ' + origin + '/sitemap.xml\n');
console.log(active.length, 'active services and', urls.length, 'public URLs');
