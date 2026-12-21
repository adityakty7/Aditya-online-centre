import sharp from 'sharp';
import { gzipSync } from 'node:zlib';
import { analyse, box, sizes } from '../src/utils/photoPolicy.js';

export async function prepareSource(bytes, mimeType, policy) {
  if (mimeType === 'application/pdf') {
    // Never rasterise or rewrite a signed document. Undo transport compression on download.
    if (bytes.length > 15000000) return null;
    const packed = bytes.length > policy.cap ? gzipSync(bytes, { level: 4 }) : bytes;
    if (packed.length > policy.cap) return null;
    return {
      extension: 'pdf',
      mimeType,
      sizeBytes: bytes.length,
      bytes: packed,
      packed: packed !== bytes,
    };
  }
  if (bytes.length > policy.maxInput) return null;
  const original = sharp(bytes, { limitInputPixels: 50000000, failOn: 'warning' });
  const meta = await original.metadata();
  if ((meta.pages || 1) > 1 || 'image/' + meta.format !== mimeType) return null;
  const base = original.autoOrient().flatten({ background: 'white' });
  const { data, info } = await base
    .clone()
    .resize({ width: 600, height: 600, fit: 'inside', withoutEnlargement: true })
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { angle, crop, blurry } = analyse(data, info.width, info.height, policy.kind);
  if (blurry) return null;
  const dims = meta.autoOrient || meta;
  const area = box(dims.width, dims.height, crop);
  // Bound memory before arbitrary rotation and repeated quality passes.
  const preview = await base
    .clone()
    .extract(area)
    .resize({ width: policy.start, height: policy.start, fit: 'inside', withoutEnlargement: true })
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width, height, channels } = preview.info;
  const image = sharp(preview.data, { raw: { width, height, channels } }).rotate(angle, {
    background: 'white',
  });
  for (const edge of sizes(Math.max(width, height), policy)) {
    const scaled = image
      .clone()
      .resize({ width: edge, height: edge, fit: 'inside', withoutEnlargement: true });
    for (const quality of [90, 81, 72]) {
      const output = await scaled.clone().jpeg({ quality, optimiseCoding: true }).toBuffer();
      if (output.length <= policy.target)
        return {
          extension: 'jpg',
          mimeType: 'image/jpeg',
          sizeBytes: output.length,
          bytes: output,
        };
    }
  }
  return null;
}
