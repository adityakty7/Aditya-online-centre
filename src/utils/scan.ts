import { analyse, photoPolicy, sizes } from "./photoPolicy.js";
import type { StructuredDocRequirement as Doc } from "./rules";
import { blobFor } from "./autoUpload";
export type Point = [number, number];
export type Page = {
  file: File;
  turn: number;
  corners: Point[];
  thumb: string;
  warning: "dark" | "blur" | "";
  suggest?: Point[];
};
export const full = (): Point[] => [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
];
export function valid(q: Point[]) {
  return (
    q.length === 4 &&
    q.every(([x, y], i) => {
      const [a, b] = q[(i + 1) % 4],
        [c, d] = q[(i + 2) % 4];
      return (
        x >= 0 &&
        y >= 0 &&
        x <= 1 &&
        y <= 1 &&
        (a - x) * (d - y) - (b - y) * (c - x) > 0.032
      );
    })
  );
}
export function scanRules(doc: Doc | null) {
  const formats = doc?.allowedFormats.length
    ? doc.allowedFormats
    : ["pdf", "jpg", "png"];
  const policy = photoPolicy(doc?.labelEn, doc?.maxSizeKb);
  const pdf = formats.includes("pdf"),
    image = formats.includes("jpg") || formats.includes("png");
  const title = [doc?.labelEn, doc?.labelHi].join(" ");
  const hint = [title, doc?.instructionsEn, doc?.instructionsHi].join(" ");
  const both = /both sides|front\s*(and|&|\+|और)\s*back|दोनों (तरफ|ओर)/i;
  const sides =
    both.test(hint) &&
    (!/\b(front|back)\b|सामने|पीछे/i.test(title) || both.test(title));
  const signed =
    /digitally signed|digital signature required|डिजिटल हस्ताक्षरित/i.test(hint);
  return {
    policy,
    pdf,
    image,
    sides,
    enabled: !signed && (pdf || image),
    png: !formats.includes("jpg") && image,
  };
}
// Offer an inset only for a bright rectangle surrounded by a continuous dark frame.
export function inspect(gray: Uint8Array, w: number, h: number, kind: string) {
  const { blurry } = analyse(gray, w, h, kind);
  let light = 0,
    high = 0,
    darkFrame = true,
    l = w,
    t = h,
    r = 0,
    b = 0;
  gray.forEach((v, i) => {
    const x = i % w,
      y = Math.floor(i / w);
    if (v > 78) light++;
    if ((x < 3 || y < 3 || x >= w - 3 || y >= h - 3) && v > 105)
      darkFrame = false;
    if (v > 190) {
      high++;
      l = Math.min(l, x);
      r = Math.max(r, x);
      t = Math.min(t, y);
      b = Math.max(b, y);
    }
  });
  const warning: Page["warning"] =
    light < gray.length * 0.12 ? "dark" : blurry ? "blur" : "";
  let suggest: Point[] | undefined;
  if (
    kind === "document" &&
    darkFrame &&
    !warning &&
    high > gray.length * 0.38 &&
    high > (r - l + 1) * (b - t + 1) * 0.85
  ) {
    const x = l / w - 0.025,
      y = t / h - 0.025,
      a = r / w + 0.025,
      c = b / h + 0.025;
    if (x > 0 && y > 0 && a < 1 && c < 1)
      suggest = [
        [x, y],
        [a, y],
        [a, c],
        [x, c],
      ];
  }
  return { warning, suggest };
}
async function decode(file: File, edge: number) {
  const bitmap = await createImageBitmap(file, {
    imageOrientation: "from-image",
  });
  try {
    if (
      bitmap.width * bitmap.height > 50000000 ||
      Math.min(bitmap.width, bitmap.height) < 16
    )
      throw Error("size");
    const scale = Math.min(
      1,
      edge / Math.max(bitmap.width, bitmap.height),
      Math.sqrt(4800000 / (bitmap.width * bitmap.height)),
    );
    const c = document.createElement("canvas");
    c.width = Math.round(bitmap.width * scale);
    c.height = Math.round(bitmap.height * scale);
    const ctx = c.getContext("2d", { alpha: false, willReadFrequently: true })!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(bitmap, 0, 0, c.width, c.height);
    return c;
  } finally {
    bitmap.close();
  }
}
export async function readPage(file: File, doc: Doc | null): Promise<Page> {
  const { policy } = scanRules(doc);
  if (!file.size || file.size > policy.maxInput) throw Error("size");
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw Error("format");
  const c = await decode(file, 600);
  try {
    const data = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data;
    const gray = new Uint8Array(c.width * c.height);
    for (let i = 0; i < gray.length; i++)
      gray[i] =
        (data[4 * i] * 77 + data[4 * i + 1] * 150 + data[4 * i + 2] * 29) >> 8;
    return {
      file,
      turn: 0,
      corners: full(),
      thumb: c.toDataURL("image/jpeg", 0.88),
      ...inspect(gray, c.width, c.height, policy.kind),
    };
  } finally {
    c.width = c.height = 0;
  }
}
// Inverse projective mapping from the unit square to the selected quadrilateral.
function rectify(c: HTMLCanvasElement, q: Point[]) {
  if (!valid(q)) throw Error("crop");
  if (JSON.stringify(q) === JSON.stringify(full())) return;
  const w = c.width,
    h = c.height,
    ctx = c.getContext("2d")!;
  const pts = q.map(([x, y]) => [x * (w - 1), y * (h - 1)]);
  const [[a, b], [d, e], [f, g], [j, k]] = pts;
  const dx = a - d + f - j,
    dy = b - e + g - k,
    det = (d - f) * (k - g) - (j - f) * (e - g);
  const u = (dx * (k - g) - dy * (j - f)) / det,
    v = ((d - f) * dy - (e - g) * dx) / det;
  const dist = (i: number, m: number) =>
    Math.hypot(pts[i][0] - pts[m][0], pts[i][1] - pts[m][1]);
  const W = Math.round(Math.max(dist(0, 1), dist(3, 2))),
    H = Math.round(Math.max(dist(0, 3), dist(1, 2)));
  if (W * H > 6000000 || Math.min(W, H) < 16) throw Error("crop");
  const input = ctx.getImageData(0, 0, w, h).data,
    out = ctx.createImageData(W, H);
  for (let y = 0, i = 0; y < H; y++)
    for (let x = 0; x < W; x++, i += 4) {
      const s = x / (W - 1),
        t = y / (H - 1),
        z = 1 + u * s + v * t;
      const X = Math.min(
        w - 1.001,
        Math.max(0, (a + (d - a + u * d) * s + (j - a + v * j) * t) / z),
      );
      const Y = Math.min(
        h - 1.001,
        Math.max(0, (b + (e - b + u * e) * s + (k - b + v * k) * t) / z),
      );
      const p = 4 * (Math.floor(Y) * w + Math.floor(X)),
        rx = X % 1,
        ry = Y % 1;
      for (let n = 0; n < 3; n++) {
        const m = p + n,
          l = m + w * 4;
        out.data[i + n] =
          (1 - ry) * ((1 - rx) * input[m] + rx * input[m + 4]) +
          ry * ((1 - rx) * input[l] + rx * input[l + 4]);
      }
      out.data[i + 3] = 255;
    }
  c.width = W;
  c.height = H;
  ctx.putImageData(out, 0, 0);
}
async function encode(
  page: Page,
  policy: ReturnType<typeof photoPolicy>,
  limit: number,
  png: boolean,
) {
  const src = await decode(page.file, policy.start),
    dst = document.createElement("canvas");
  try {
    rectify(src, page.corners);
    const edge = Math.max(src.width, src.height);
    if (edge < Math.min(480, policy.minEdge)) throw Error("quality");
    for (const size of sizes(edge, policy)) {
      const w = Math.round((src.width * size) / edge),
        h = Math.round((src.height * size) / edge);
      dst.width = page.turn % 2 ? h : w;
      dst.height = page.turn % 2 ? w : h;
      const ctx = dst.getContext("2d")!;
      ctx.translate(dst.width / 2, dst.height / 2);
      ctx.rotate((page.turn * Math.PI) / 2);
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(src, -w / 2, -h / 2, w, h);
      for (const quality of png ? [1] : [0.92, 0.84, 0.76, 0.72]) {
        const result = await blobFor(
          dst,
          png ? "image/png" : "image/jpeg",
          quality,
        );
        if (result.size <= limit) return result;
      }
    }
    throw Error("quality");
  } finally {
    src.width = src.height = dst.width = dst.height = 0;
  }
}
export async function prepare(
  pages: Page[],
  doc: Doc | null,
  pdf: boolean,
  progress: (n: number) => void,
) {
  const rule = scanRules(doc),
    { policy } = rule;
  if (
    !rule.enabled ||
    !pages.length ||
    pages.length > 8 ||
    (pdf ? !rule.pdf : !rule.image || pages.length !== 1)
  )
    throw Error("format");
  const images: Blob[] = [];
  for (const page of pages) {
    progress(images.length + 1);
    const image = await encode(
      page,
      policy,
      Math.min(
        policy.target,
        pdf ? Math.floor((policy.cap - 2000) / pages.length) - 600 : policy.cap,
      ),
      !pdf && rule.png,
    );
    images.push(image);
  }
  let blob = images[0];
  if (pdf) {
    const { PDFDocument } = await import("pdf-lib");
    const result = await PDFDocument.create({ updateMetadata: false });
    for (const img of images) {
      const jpg = await result.embedJpg(await img.arrayBuffer());
      result
        .addPage([jpg.width, jpg.height])
        .drawImage(jpg, { width: jpg.width, height: jpg.height });
    }
    blob = new Blob([new Uint8Array(await result.save())], {
      type: "application/pdf",
    });
  }
  if (blob.size > policy.cap) throw Error("quality");
  const file = new File(
    [blob],
    "scan." + (pdf ? "pdf" : rule.png ? "png" : "jpg"),
    { type: blob.type },
  );
  return { file, images };
}
