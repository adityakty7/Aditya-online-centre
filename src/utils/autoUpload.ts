import { analyse, box, photoPolicy, sizes } from './photoPolicy.js';
import type { StructuredDocRequirement } from './rules';

type Requirement = Pick<StructuredDocRequirement, 'labelEn' | 'maxSizeKb' | 'allowedFormats'>;
export const blobFor = (canvas: HTMLCanvasElement, mime: string, quality: number) =>
  new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob && blob.type === mime ? resolve(blob) : reject(Error('encode'))),
      mime,
      quality,
    ),
  );

export function uploadProblem(error: unknown, en: boolean) {
  const reason = error instanceof Error ? error.message : '';
  if (reason === 'blur')
    return en
      ? 'Photo looks blank or blurry. Retake in good light with the text in focus.'
      : 'फोटो धुंधली या खाली लग रही है। रोशनी में अक्षर साफ़ दिखाते हुए फिर से फोटो लें।';
  if (reason === 'size')
    return en
      ? 'Choose a smaller file. Photos up to 10 MB, signatures 5 MB and PDFs 15 MB.'
      : 'छोटी फ़ाइल चुनें। फोटो 10 MB, हस्ताक्षर 5 MB और PDF 15 MB तक।';
  if (reason === 'duplicate')
    return en
      ? 'This file is already attached. Choose a different file.'
      : 'यह फ़ाइल पहले ही जुड़ चुकी है। दूसरी फ़ाइल चुनें।';
  return en
    ? 'Could not safely reduce this file. Choose a clearer or smaller copy. Keep signed PDFs intact.'
    : 'फ़ाइल सुरक्षित तरीके से छोटी नहीं हुई। साफ़ या छोटी कॉपी चुनें। डिजिटल हस्ताक्षर वाली PDF न बदलें।';
}

export async function autoUpload(file: File, req?: Requirement): Promise<File> {
  const policy = photoPolicy(req?.labelEn, req?.maxSizeKb);
  const formats = req?.allowedFormats?.length ? req.allowedFormats : ['jpg', 'png', 'pdf'];
  if (file.type === 'application/pdf') {
    if (!formats.includes('pdf') || file.size <= policy.cap) return file;
    if (file.size > 15000000) throw Error('size');
    const { shrink } = await import('./shrink');
    return shrink(file, policy.cap, true);
  }
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) return file;
  const asPDF = !formats.includes('jpg') && !formats.includes('png') && formats.includes('pdf');
  if (!asPDF && !formats.includes('jpg') && !formats.includes('png')) return file;
  if (file.size > policy.maxInput) throw Error('size');
  const image = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const canvas = document.createElement('canvas');
  try {
    if (image.width * image.height > 50000000) throw Error('size');
    const ctx = canvas.getContext('2d', { alpha: false, willReadFrequently: true })!;
    const scale = Math.min(1, 600 / Math.max(image.width, image.height));
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    const rgba = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    const gray = new Uint8Array(canvas.width * canvas.height);
    for (let i = 0; i < gray.length; i++)
      gray[i] = (rgba[4 * i] * 77 + rgba[4 * i + 1] * 150 + rgba[4 * i + 2] * 29) >> 8;
    const { angle, crop, blurry } = analyse(gray, canvas.width, canvas.height, policy.kind);
    if (blurry) throw Error('blur');
    const area = box(image.width, image.height, crop);
    const mime = formats.includes('jpg') || asPDF ? 'image/jpeg' : 'image/png';
    const name = file.name.replace(/\.[^.]+$/, '').slice(0, 96) + '-ready';
    const rad = (angle * Math.PI) / 180,
      c = Math.abs(Math.cos(rad)),
      s = Math.abs(Math.sin(rad));
    const longSide = Math.max(area.width, area.height);
    for (const edge of sizes(longSide, policy)) {
      const w = (area.width * edge) / longSide,
        h = (area.height * edge) / longSide;
      canvas.width = Math.ceil(w * c + h * s);
      canvas.height = Math.ceil(h * c + w * s);
      ctx.fillStyle = 'white';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate(rad);
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(image, area.left, area.top, area.width, area.height, -w / 2, -h / 2, w, h);
      for (const quality of mime === 'image/png' ? [1] : [0.9, 0.81, 0.72]) {
        const blob = await blobFor(canvas, mime, quality);
        if (blob.size > policy.target) continue;
        if (asPDF) {
          const { PDFDocument } = await import('pdf-lib');
          const pdf = await PDFDocument.create();
          const jpg = await pdf.embedJpg(await blob.arrayBuffer());
          const page = pdf.addPage([jpg.width, jpg.height]);
          page.drawImage(jpg, { x: 0, y: 0, width: jpg.width, height: jpg.height });
          const data = new Uint8Array(await pdf.save());
          if (data.length <= policy.cap)
            return new File([data], name + '.pdf', { type: 'application/pdf' });
          continue;
        }

        return new File([blob], name + (mime === 'image/png' ? '.png' : '.jpg'), { type: mime });
      }
    }
    throw Error('quality');
  } finally {
    image.close();
    canvas.width = canvas.height = 0;
  }
}
