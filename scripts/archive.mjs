// Generate an owner-only source snapshot. Never walk the project root or read env files.
import { zipSync } from 'fflate';
import { readFileSync, readdirSync, writeFileSync, lstatSync, mkdirSync } from 'node:fs';
const files = {};

function add(path) {
  if (lstatSync(path).isSymbolicLink()) throw Error('Symlink in release: ' + path);
  files[path] = readFileSync(path);
}
for (const path of [
  'package.json',
  'backup/README.md', 'backup/Code.gs', 'backup/appsscript.json', 'backup/recover.mjs', 'backup/verify.html',
  'scripts/public-catalogue.json',
  'src/data/indexedIds.json',
  'bun.lock',
  'tsconfig.json',
  'index.html',
  'vite.config.ts',
  'vercel.json',
  'firebase-applet-config.json',
  'firebase.json',
  'storage.rules',
  'firestore.rules',
  'eslint.config.mjs',
  '.gitignore',
])
  add(path);
for (const dir of ['src', 'api', 'public', 'scripts']) {
  for (const name of readdirSync(dir, { recursive: true, withFileTypes: true })) {
    if (
      !name.isFile() ||
      !/\.(tsx?|css|m?js|webp|woff2|jpg|png|ico|svg|mp4|webm|html|xml|txt|sh)$/.test(name.name)
    )
      continue;
    const path = name.parentPath + '/' + name.name;
    if (path.startsWith('public/assets/tiles/')) continue;
    if (path.split('/').some((s) => s.startsWith('.'))) continue;
    add(path);
  }
}
const zip = zipSync(files, { level: 6 });
mkdirSync('private-build', { recursive: true });
writeFileSync('private-build/source.zip', zip, { mode: 0o600 });
console.log('Source archive', Object.keys(files).length, 'files', zip.length, 'bytes');
