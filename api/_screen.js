import jsQR from 'jsqr';
import vision from 'jsfeat';
import { createRequire } from 'node:module';
import { photoPolicy } from '../src/utils/photoPolicy.js';
import sharp from 'sharp';
// jsfeat's distributed Haar data registers on a global. Scope it to synchronous initialization.
const require = createRequire(import.meta.url);
const previous = globalThis.jsfeat;
try {
  globalThis.jsfeat = vision;
  require('jsfeat/cascades/frontalface.js');
} finally {
  if (previous === undefined) delete globalThis.jsfeat;
  else globalThis.jsfeat = previous;
}

export async function faces(bytes) {
  const {
    data,
    info: { width: w, height: h },
  } = await sharp(bytes)
    .resize(360, 360, { fit: 'inside' })
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const src = new vision.matrix_t(w, h, vision.U8_t | vision.C1_t);
  src.data.set(data);
  const sum = new Int32Array((w + 1) * (h + 1)),
    sq = new Float64Array(sum.length);
  vision.imgproc.compute_integral_image(src, sum, sq, null);
  const hits = vision.haar.detect_multi_scale(
    sum,
    sq,
    null,
    null,
    w,
    h,
    vision.haar.frontalface,
    1.15,
    1.2,
  );
  return vision.haar.group_rectangles(hits, 3);
}
export async function screen(bytes, label) {
  const {
    data,
    info: { width, height },
  } = await sharp(bytes)
    .resize(800, 800, { fit: 'inside', withoutEnlargement: true })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const qr = jsQR(new Uint8ClampedArray(data.buffer, data.byteOffset, data.length), width, height, {
    inversionAttempts: 'dontInvert',
  });
  if (
    qr &&
    /^(upi|phonepe|paytmmp|gpay|bharatqr):|[?&]pa=|^000201.*(?:IN\.ORG|[0-9]IN)/i.test(qr.data)
  )
    return 'payment';
  // AOC artwork has a nearly solid navy left panel with cream and orange lettering.
  let navy = 0,
    cream = 0,
    orange = 0;
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i],
      g = data[i + 1],
      b = data[i + 2];
    if (r < 45 && g < 50 && b > g + 13 && b < 85) navy++;
    if (r > 235 && g > 220 && b > 185 && b < 245) cream++;
    if (r > 225 && g < 200 && g > 85 && b < 140) orange++;
  }
  if (
    navy > width * height * 0.43 &&
    orange > width * height * 0.004 &&
    cream > 80 &&
    width > height * 1.55
  )
    return 'banner';
  if (photoPolicy(label).kind === 'portrait') {
    const found = await faces(bytes);
    if (found.length > 1) return 'group';
    if (!found.length || found[0].width < Math.min(width / height, 1) * 360 * 0.23)
      return 'portrait';
  }
  return '';
}
