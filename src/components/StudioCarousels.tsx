import React from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, Expand } from 'lucide-react';
import type { DigitalService } from '../types';
import { browseCategory, browseLabels, certificateKey, enquiries, startingFee } from '../data/studioServices';

const covers = [
  { key: 'aadhaar', position: '0 0', color: '#9c0804', newArt: true },
  { key: 'pan', en: 'PAN Card', hi: 'पैन कार्ड', position: '100% 0', color: '#06277e', newArt: true },
  { key: 'scholarship_admission', en: 'Scholarships', hi: 'छात्रवृत्ति', position: '50% 100%', color: '#51123f' },
  { key: certificateKey, position: '0 100%', color: '#84450b' },
  { key: 'resume_biodata', en: 'Resume & biodata', hi: 'रिज़्यूमे और बायोडाटा', position: '100% 0', color: '#68071a' },
  { key: 'voter_id', en: 'Voter ID', hi: 'वोटर आईडी', position: '100% 100%', color: '#00585a' },
  { key: 'website_development', color: '#30125b', newArt: true },
  { key: 'app_development', color: '#014352', newArt: true },
];

interface ControlsProps {
  en: boolean;
  index: number;
  count: number;
  select: (index: number) => void;
  loop?: boolean;
}

function Controls({ en, index, count, select, loop }: ControlsProps) {
  if (count < 2) return null;
  return <div className="studio-controls">
    <button aria-label={en ? 'Previous' : 'पिछला'} disabled={!loop && index === 0}
      onClick={() => select((index + count - 1) % count)}><ArrowLeft size={19}/></button>
    {Array.from({ length: count }, (_, n) =>
      <button key={n} aria-label={en ? 'Go to position ' + (n + 1) : 'स्थान ' + (n + 1)}
        aria-current={index === n ? 'true' : undefined} onClick={() => select(n)}><span/></button>
    )}
    <button aria-label={en ? 'Next' : 'अगला'} disabled={!loop && index === count - 1}
      onClick={() => select((index + 1) % count)}><ArrowRight size={19}/></button>
  </div>;
}

interface PopularProps {
  en: boolean;
  services: DigitalService[];
  browse: (key: string) => void;
}

export function PopularServices({ en, services, browse }: PopularProps) {
  const rail = React.useRef<HTMLDivElement>(null);
  const [index, setIndex] = React.useState(0);
  const [stops, setStops] = React.useState<number[]>([]);
  const items = covers.flatMap(cover => {
    const prices = services.filter(s => browseCategory(s) === cover.key).map(s => s.priceInr);
    const quote = enquiries.find(item => item.category === cover.key);
    if (quote?.startingPrice) prices.push(quote.startingPrice);
    if (!prices.length && !quote) return [];
    const minimum = Math.min(...prices);
    const label = browseLabels.find(entry => entry.key === cover.key);
    const fee = quote || new Set(prices).size > 1 ? startingFee(minimum, en) : '₹' + minimum;
    return [{
      ...cover, position: cover.position ?? quote?.artworkPosition,
      title: en ? label?.labelEn ?? cover.en : label?.labelHi ?? cover.hi,
      fee: prices.length ? fee : (en ? 'Ask for fee' : 'शुल्क पूछें'),
    }];
  });

  React.useLayoutEffect(() => {
    const row = rail.current;
    if (!row) return;
    function measure() {
      if (!row) return;
      const end = row.scrollWidth - row.clientWidth;
      const offsets = Array.from(row.children, card => Math.min(end, (card as HTMLElement).offsetLeft));
      setStops([...new Set(offsets)]);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(row);
    measure();
    return () => observer.disconnect();
  }, [items.length]);

  React.useEffect(() => {
    const row = rail.current;
    if (!row) return;
    function update() {
      if (!row) return;
      const distance = (i: number) => Math.abs(stops[i] - row.scrollLeft);
      setIndex(stops.reduce((best, _, i) => distance(i) < distance(best) ? i : best, 0));
    }
    update();
    row.addEventListener('scroll', update);
    return () => row.removeEventListener('scroll', update);
  }, [stops]);

  // Touch uses native snap scrolling. For mouse dragging, wait until the
  // pointer has moved before capturing it so ordinary card clicks still work.
  const drag = React.useRef<{ start: number; left: number; moved: boolean } | null>(null);
  function startDrag(event: React.PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    drag.current = { start: event.clientX, left: event.currentTarget.scrollLeft, moved: false };
  }
  function moveDrag(event: React.PointerEvent<HTMLDivElement>) {
    const state = drag.current;
    if (!state || !(event.buttons & 1)) return;
    const row = event.currentTarget;
    const delta = event.clientX - state.start;
    if (Math.abs(delta) < 6 && !state.moved) return;
    if (!state.moved) {
      state.moved = true;
      row.dataset.dragging = 'true';
      row.setPointerCapture(event.pointerId);
    }
    row.scrollLeft = state.left - delta;
  }
  function stopDrag(event: React.PointerEvent<HTMLDivElement>) {
    drag.current = null;
    delete event.currentTarget.dataset.dragging;
  }

  if (!items.length) return null;
  return <section className="paper-section studio-popular" aria-labelledby="popular-title">
    <div className="paper-section-heading">
      <h2 id="popular-title">{en ? 'Popular services' : 'लोकप्रिय सेवाएँ'}</h2>
      <button onClick={() => browse('all')}>{en ? 'View all' : 'सभी देखें'} <ArrowRight size={18}/></button>
    </div>
    <div className="studio-rail" ref={rail} role="group" aria-labelledby="popular-title"
      onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={stopDrag}
      onPointerCancel={stopDrag} onLostPointerCapture={stopDrag}>
      {items.map(item => (
        <button key={item.key} onClick={() => browse(item.key)} style={{ backgroundColor: item.color }}>
          <span className="studio-cover" data-identity-art={item.newArt} aria-hidden="true" style={{ backgroundPosition: item.position }}/>
          <strong>{item.title}</strong>
          <span className="studio-price">
            {item.fee}
            <ArrowUpRight size={20}/>
          </span>
        </button>
      ))}
    </div>
    <Controls en={en} index={index} count={stops.length} select={n => rail.current?.scrollTo({ left: stops[n] })}/>
  </section>;
}

const samples = [
  { image: 'resume', en: 'Professional resume', hi: 'प्रोफ़ेशनल रिज़्यूमे', id: 'srv-modern-resume', category: 'resume_biodata', color: '#193450' },
  { image: 'biodata', en: 'Marriage biodata', hi: 'विवाह बायोडाटा', id: 'srv-marriage-biodata', category: 'resume_biodata', color: '#863225' },
  { image: 'forms', en: 'Application form', hi: 'आवेदन फ़ॉर्म', id: 'srv-govt-job-form', category: 'online_forms', color: '#174941' },
  { image: 'photos', en: 'Passport photos', hi: 'पासपोर्ट फ़ोटो', id: 'srv-pdf-resize-merge', category: 'pdf_tools', color: '#503058' },
];
export type StudioSample = (typeof samples)[number];

export function SampleFan({ en, open }: { en: boolean; open: (sample: StudioSample) => void }) {
  const [index, setIndex] = React.useState(0);
  const start = React.useRef<React.Touch | null>(null);
  const fan = React.useRef<HTMLDivElement>(null);
  const lastWheel = React.useRef(0);
  const count = samples.length;
  function step(direction: number) {
    setIndex(current => (current + direction + count) % count);
  }
  // Only horizontal trackpad gestures turn a card. Vertical scrolling stays native.
  function wheel(event: React.WheelEvent) {
    if (event.ctrlKey || Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
    const elapsed = event.timeStamp - lastWheel.current;
    if (Math.abs(event.deltaX) < 5) return;
    lastWheel.current = event.timeStamp;
    if (elapsed > 180) step(Math.sign(event.deltaX));
  }
  function swipe(event: React.TouchEvent) {
    const origin = start.current;
    start.current = null;
    if (!origin || event.touches.length) return;
    const point = event.changedTouches[0];
    const dx = point.clientX - origin.clientX;
    const dy = point.clientY - origin.clientY;
    if (Math.abs(dx) > 38 && Math.abs(dx) > Math.abs(dy) * 1.3) step(dx < 0 ? 1 : -1);
  }
  return <section id="work-samples" tabIndex={-1} className="paper-section studio-samples"
    aria-labelledby="samples-heading" onKeyDown={event => {
      if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
      event.preventDefault();
      const direction = event.key === 'ArrowRight' ? 1 : -1;
      if (fan.current?.contains(event.target as Node)) {
        const next = (index + direction + count) % count;
        fan.current.querySelectorAll('button')[next].focus({ preventScroll: true });
      }
      step(direction);
    }}>
    <h2 id="samples-heading">{en ? 'Work samples' : 'काम के नमूने'}</h2>
    <p>{en ? 'Select the centre card to see the full sample.' : 'पूरा नमूना देखने के लिए बीच का कार्ड चुनें।'}</p>
    <div className="studio-fan" ref={fan} onWheel={wheel} onTouchStart={e => { start.current = e.touches.length === 1 ? e.touches[0] : null; }}
      onTouchCancel={() => { start.current = null; }} onTouchEnd={swipe}>
      {samples.map((sample, i) => {
        const position = (i - index + count + 1) % count - 1;
        const active = position === 0;
        return <button key={sample.image} data-position={position} style={{ background: sample.color }}
          inert={position === 2} tabIndex={active ? 0 : -1} onMouseDown={event => { if (!active) event.preventDefault(); }}
          aria-haspopup={active ? 'dialog' : undefined}
          onClick={() => active ? open(sample) : setIndex(i)}>
          <img loading="lazy" draggable={false} src={'/assets/paper-studio/' + sample.image + '.webp'} alt="" width="560" height="560"/>
          <strong>{en ? sample.en : sample.hi}<Expand size={18}/></strong>
        </button>;
      })}
    </div>
    <div className="sr-only" aria-live="polite">{en ? samples[index].en : samples[index].hi}</div>
    <Controls en={en} index={index} count={count} select={setIndex} loop/>
  </section>;
}
