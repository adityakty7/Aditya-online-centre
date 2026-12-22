import assert from 'node:assert/strict';
import sharp from 'sharp';
import { gunzipSync } from 'node:zlib';
import { photoPolicy } from '../src/utils/photoPolicy.js';
import { prepareSource } from '../api/_compress.js';
const svg = Buffer.from(
  `<svg width="2400" height="3200" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="white"/><g font-family="sans-serif" font-size="52">${Array.from({ length: 30 }, (_, i) => `<text x="210" y="${245 + i * 90}">ADITYA ONLINE CENTRE  246810   Test document ${i}</text>`).join('')}</g></svg>`,
);
const source = await sharp(svg)
  .jpeg({ quality: 100, chromaSubsampling: '4:4:4' })
  .withMetadata({ orientation: 6 })
  .toBuffer();
assert(source.length > 500000);
const packed = await prepareSource(source, 'image/jpeg', photoPolicy());
assert(packed && packed.bytes.length <= 500000);
const meta = await sharp(packed.bytes).metadata();
assert(meta.width > meta.height && !meta.orientation && !meta.exif);
assert.equal(photoPolicy('Signature').maxInput, 5000000);
assert.equal(photoPolicy('Passport-size photo').target, 200000);
assert.equal(photoPolicy('Signature', 50).target, 50000);
assert.equal(photoPolicy('Photo ID').target, 500000);
assert.equal(
  await prepareSource(await sharp(svg).blur(38).png().toBuffer(), 'image/png', photoPolicy()),
  null,
);
assert.equal(
  await prepareSource(Buffer.alloc(5000001), 'image/jpeg', photoPolicy('Signature')),
  null,
);
const rawPDF = Buffer.from('%PDF-1.7\n' + ' '.repeat(900000) + '%%EOF');
const pdf = await prepareSource(rawPDF, 'application/pdf', photoPolicy());
assert(pdf.packed && pdf.bytes.length <= 500000);
assert.deepEqual(gunzipSync(pdf.bytes), rawPDF);
assert.equal(await prepareSource(Buffer.alloc(15000001), 'application/pdf', photoPolicy()), null);
console.log(
  'PASS: input',
  source.length,
  'stored',
  packed.bytes.length,
  'bytes, orientation, blur and PDF round trip',
);

import { screen } from '../api/_screen.js';
import qrcode from 'qrcode-generator';
const portrait = 'public/assets/owner/aditya-kumar-blazer.jpg';
assert.equal(await screen(portrait, 'Passport-size Photo'), '');
const panel = await sharp(portrait).resize(360, 420).toBuffer();
const group = await sharp({ create: { width: 720, height: 420, channels: 3, background: 'white' } })
  .composite([
    { input: panel, left: 0, top: 0 },
    { input: panel, left: 360, top: 0 },
  ])
  .jpeg()
  .toBuffer();
assert.equal(await screen(group, 'Passport-size Photo'), 'group');
assert.equal(await screen('public/saathi/guide.jpg', 'Address Proof'), 'banner');
for (const [content, expected] of [
  ['upi://pay?pa=test@upi', 'payment'],
  ['https://example.org/verify', ''],
]) {
  const qr = qrcode(0, 'M');
  qr.addData(content);
  qr.make();
  const sample = await sharp(Buffer.from(qr.createSvgTag(8, 32)))
    .jpeg()
    .toBuffer();
  assert.equal(await screen(sample, 'Date of Birth Proof'), expected);
}
console.log('PASS: local portrait, group, guide, UPI QR and ordinary QR');
