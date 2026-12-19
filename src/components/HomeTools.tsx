import React from 'react';
import { CalendarDays, Crop, Files, FileImage, ImageDown, ImagePlus, PenLine, Scale, X } from 'lucide-react';
import { StudentUtilityLab } from './StudentUtilityLab';
import type { DigitalService, Language } from '../types';

const tools = [
  ['compress', 'Image compressor', 'फ़ोटो का साइज़ घटाएँ', ImageDown],
  ['resize', 'Photo resizer', 'फ़ोटो रीसाइज़', Crop],
  ['merge', 'Merge PDFs', 'PDF जोड़ें', Files],
  ['age', 'Age calculator', 'आयु कैलकुलेटर', CalendarDays],
  ['passport', 'Passport photo', 'पासपोर्ट फ़ोटो', ImagePlus],
  ['pdf', 'Images to PDF', 'फ़ोटो से PDF', FileImage],
  ['signature', 'Resize signature', 'हस्ताक्षर रीसाइज़', PenLine],
  ['size', 'File size converter', 'फ़ाइल साइज़ बदलें', Scale],
] as const;

export const freeToolCount = tools.length;

async function createPdf(files: File[], merge: boolean) {
  const { PDFDocument } = await import('pdf-lib');
  const output = await PDFDocument.create();
  for (const file of files) {
    const data = await file.arrayBuffer();
    if (merge) {
      const pdf = await PDFDocument.load(data);
      const pages = await output.copyPages(pdf, pdf.getPageIndices());
      pages.forEach(page => output.addPage(page));
    } else {
      const image = file.type === 'image/png' ? await output.embedPng(data) : await output.embedJpg(data);
      const page = output.addPage([595, 842]);
      const { width, height } = image.scaleToFit(547, 794);
      page.drawImage(image, { x: (595 - width) / 2, y: (842 - height) / 2, width, height });
    }
  }
  if (!output.getPageCount()) throw new Error('Empty PDF');
  return new Blob([new Uint8Array(await output.save())], { type: 'application/pdf' });
}

function FileTool({ tool, en }: { tool: string; en: boolean }) {
  const [result, setResult] = React.useState<Blob>();
  const [url, setUrl] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState(false);
  const [amount, setAmount] = React.useState('1');
  const [unit, setUnit] = React.useState(2);
  const units = ['B','KB','MB','GB'];
  const merge = tool === 'merge';
  const pdf = merge || tool === 'pdf';
  React.useEffect(() => {
    if (!result) return;
    const link = URL.createObjectURL(result);
    setUrl(link);
    return () => URL.revokeObjectURL(link);
  }, [result]);
  if (tool === 'size') return <div className="file-tool">
    <label>{en ? 'File size' : 'फ़ाइल साइज़'} <input type="number" min="0" step="any" value={amount} onChange={e => setAmount(e.target.value)}/></label>
    <select aria-label={en ? 'Unit' : 'इकाई'} value={unit} onChange={e => setUnit(Number(e.target.value))}>
      {units.map((name,i) => <option key={name} value={i}>{name}</option>)}
    </select>
    {amount && Number(amount) >= 0 && <output>{units.map((name,i) =>
      <p key={name}>{Number((Number(amount) * 1024 ** (unit - i)).toPrecision(10))} {name}</p>)}</output>}
    <small>1 KB = 1,024 B</small>
  </div>;

  async function convert(files: File[]) {
    setError(false);
    setResult(undefined);
    setUrl('');
    setBusy(true);
    try {
      if (files.length < (merge ? 2 : 1) || files.reduce((sum, f) => sum + f.size, 0) > 20 * 1024 ** 2) throw new Error('Invalid selection');
      if (pdf) {
        setResult(await createPdf(files, merge));
      } else {
        const source = await createImageBitmap(files[0]);
        const canvas = document.createElement('canvas');
        const passport = tool === 'passport';
        const ratio = passport ? Math.max(413 / source.width, 531 / source.height) : Math.min(1, 1920 / Math.max(source.width, source.height));
        canvas.width = passport ? 413 : Math.max(1, Math.round(source.width * ratio));
        canvas.height = passport ? 531 : Math.max(1, Math.round(source.height * ratio));
        const ctx = canvas.getContext('2d')!;
        ctx.fillStyle = 'white';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        const w = source.width * ratio;
        const h = source.height * ratio;
        ctx.drawImage(source, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
        source.close();
        const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', passport ? .95 : .72));
        if (!blob) throw new Error('Conversion failed');
        setResult(blob);
      }
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }
  return <div className="file-tool">
    <p>{merge ? (en ? 'Select two or more unlocked PDFs in page order.' : 'दो या अधिक बिना लॉक वाले PDF क्रम से चुनें।')
      : (en ? 'Choose JPG or PNG' : 'JPG या PNG चुनें') + (tool === 'passport' ? ' · 413 × 531 px' : '')}</p>
    <p>{en ? 'Up to 20 MB total. Files stay on your device.' : 'कुल 20 MB तक। फ़ाइलें आपके डिवाइस पर रहती हैं।'}</p>
    <input type="file" aria-labelledby="tool-name" multiple={pdf} disabled={busy} accept={merge ? 'application/pdf' : 'image/jpeg,image/png'}
      onChange={e => { if (e.target.files?.length) void convert(Array.from(e.target.files)); }}/>
    {busy && <p role="status">{en ? 'Preparing file…' : 'फ़ाइल बन रही है…'}</p>}
    {error && <p role="alert">{en ? 'Check file count, size, format and password protection.' : 'फ़ाइलों की संख्या, साइज़, फ़ॉर्मेट और पासवर्ड जाँचें।'}</p>}
    {result && url && <>
      {!pdf && <img src={url} alt={en ? 'Processed photo preview' : 'तैयार फ़ोटो का पूर्वावलोकन'}/>}
      <a href={url} className="paper-btn primary" download={'aditya-' + tool + (pdf ? '.pdf' : '.jpg')}>
        {en ? 'Download' : 'डाउनलोड'} · {(result.size / 1024).toFixed(1)} KB
      </a>
    </>}
  </div>;
}

export function FreeTools({ lang, services, onStartOrder }: {
  lang: Language; services: DigitalService[]; onStartOrder: (s: DigitalService) => void;
}) {
  const en = lang === 'en';
  const [active, setActive] = React.useState<typeof tools[number]>();
  const dialog = React.useRef<HTMLDialogElement>(null);
  React.useEffect(() => { if (active) dialog.current?.showModal(); }, [active]);
  const studentTool = active && ['age', 'resize', 'signature'].includes(active[0]);
  return <section className="paper-section" id="free-tools" tabIndex={-1}>
    <h2>{en ? 'Free digital tools' : 'मुफ़्त डिजिटल टूल'}</h2>
    <div className="free-grid">{tools.map(tool => {
      const Icon = tool[3];
      return <button key={tool[0]} aria-haspopup="dialog" onClick={() => setActive(tool)}><Icon/>{tool[en ? 1 : 2]}</button>;
    })}</div>
    {active && <dialog className="tool-dialog" data-student={studentTool} aria-labelledby="tool-name" ref={dialog} onClose={() => setActive(undefined)}>
      <header><h3 id="tool-name">{active[en ? 1 : 2]}</h3>
        <button aria-label={en ? 'Close' : 'बंद करें'} onClick={() => dialog.current?.close()}><X/></button>
      </header>
      {studentTool
        ? <StudentUtilityLab lang={lang} services={services} initialTool={active[0]} onStartOrder={service => { dialog.current?.close(); onStartOrder(service); }}/>
        : <FileTool tool={active[0]} en={en}/>}
    </dialog>}
  </section>;
}
