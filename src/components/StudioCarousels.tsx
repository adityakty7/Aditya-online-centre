import { popularServices as items, type PopularService } from '../data/popularServices';
import { routeUrl } from '../utils/routes';
import { Words } from './Motion';
import React from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, Clock3, Expand, Layers, Columns, LayoutGrid, Clapperboard, X, Award } from 'lucide-react';
import { certificateKey, startingFee } from '../data/studioServices';

function PopularArt({ item, locale }: { item: PopularService; locale: 0 | 1 }) {
  return <>
    <span className="popular-backdrop" aria-hidden="true"/>
    <img className="popular-art" alt={item.alt[locale]} draggable={false}
    src={'/assets/services/' + item.image} width={627} height={627} loading="eager" fetchPriority="low" decoding="async"
    onError={event => {
      const img = event.currentTarget;
      if (!img.src.endsWith('/centre.webp')) img.src = '/centre.webp';
    }}/>
  </>;
}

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
  catalogReady: boolean;
  browse: (key: string) => void;
}

export function PopularServices({ en, catalogReady, browse }: PopularProps) {
  const [layout,setLayout]=React.useState<'grid'|'swipe'|'stack'>('stack');
  const showcase = React.useRef<HTMLElement>(null);
  const tour=React.useRef<HTMLDialogElement>(null);
  const [playing,setPlaying]=React.useState(false);
  const rail = React.useRef<HTMLDivElement>(null);
  const [index, setIndex] = React.useState(0);
  const [stops, setStops] = React.useState<number[]>([]);
  const locale = en ? 0 : 1;

  React.useEffect(() => {
    const root = showcase.current;
    if (!root || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) entry.target.toggleAttribute('data-in-view', entry.isIntersecting);
    });
    const selector = playing ? '.tour-scroll section' : '.stack-card, .popular-grid a, .studio-rail a';
    const cards = root.querySelectorAll(selector);
    cards.forEach(card => observer.observe(card));
    return () => {
      observer.disconnect();
      cards.forEach(card => card.removeAttribute('data-in-view'));
    };
  }, [layout, playing]);

  function releaseCard(event: React.PointerEvent<HTMLAnchorElement>) {
    event.currentTarget.removeAttribute('data-pressed');
  }

  // Direct links also work before the live catalogue connects and in a new tab.
  function link(key: string) {
    return {
      href: routeUrl('services', '', key, en ? 'en' : 'hi'),
      draggable: false,
      onPointerDown(event: React.PointerEvent<HTMLAnchorElement>) {
        if (event.pointerType === 'touch') event.currentTarget.setAttribute('data-pressed', '');
      },
      onPointerUp: releaseCard,
      onPointerLeave: releaseCard,
      onPointerCancel: releaseCard,
      onClick(event: React.MouseEvent<HTMLAnchorElement>) {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
        tour.current?.close();
        if (!catalogReady) return;
        event.preventDefault();
        browse(key);
      },
    };
  }

  function copy(item: PopularService, n: number) {
    const title = item.title[locale];
    const detail = title.endsWith(')') ? title.indexOf(' (') : -1;
    return <span className="popular-copy">
      <span className="popular-index">
        <span aria-hidden="true"><span className="popular-number">0{n + 1}</span>{item.label[locale]}</span>
        {item.badge && <span className="popular-badge">{item.badge[locale]}</span>}
      </span>
      <strong>{detail === -1 ? title : <>
        {title.slice(0, detail)}<span className="popular-detail">{title.slice(detail + 2, -1)}</span>
      </>}</strong>
      <span className="popular-fee">
        <b>{startingFee(item.price, en)}</b>
        <span className="popular-facts">
          <Clock3 aria-hidden="true" size={17}/>
          <span>{item.meta[locale]}
            {item.timing && <span className="popular-time">{item.timing[locale]}</span>}
          </span>
        </span>
      </span>
    </span>;
  }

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
  }, [items.length,layout]);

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
  }, [stops,layout]);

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

  return <section ref={showcase} className="paper-section studio-popular" aria-labelledby="popular-title">
    <div className="paper-section-heading">
      <h2 id="popular-title"><Words text={en ? 'Popular services' : 'लोकप्रिय सेवाएँ'}/></h2>
      <a {...link('all')}>{en ? 'View all' : 'सभी देखें'} <ArrowRight size={18}/></a>
    </div>
    <div className="popular-modes">
      <div className="layout-pick">
        <button aria-pressed={layout==='grid'} onClick={()=>setLayout('grid')}><LayoutGrid size={16}/>{en?'Grid':'ग्रिड'}</button>
        <button aria-pressed={layout==='swipe'} onClick={()=>setLayout('swipe')}><Columns size={16}/>{en?'Swipe':'स्वाइप'}</button>
        <button aria-pressed={layout==='stack'} onClick={()=>setLayout('stack')}><Layers size={16}/>{en?'Stack':'स्टैक'}</button>
      </div>
      <button className="open-tour" onClick={()=>{setPlaying(true);tour.current?.showModal();}}>
        <Clapperboard size={18}/>{en?'Tour':'देखें'}
      </button>
    </div>
    <dialog className="service-tour" ref={tour} aria-label={en?'Popular service tour':'लोकप्रिय सेवाएँ'} onClose={()=>setPlaying(false)}>
      <button autoFocus className="close-tour" onClick={()=>tour.current?.close()} aria-label={en?'Close tour':'बंद करें'}><X/></button>
      {playing && <div className="tour-scroll" tabIndex={0}>
        {items.map((item,i)=><section key={item.key} style={{ backgroundColor: item.color }}>
          <div>
            <a {...link(item.key)}>
              <PopularArt item={item} locale={locale}/>
              {copy(item, i)}
              <span className="tour-action">{en?'Explore services':'सेवाएँ देखें'}<ArrowUpRight size={19}/></span>
            </a>
            {i<items.length-1&&<button className="next-scene" onClick={e=>e.currentTarget.closest('section')?.nextElementSibling?.scrollIntoView()}>{en?'Next':'आगे'} ↓</button>}
          </div>
        </section>)}
      </div>}
    </dialog>
    {layout==='grid'?<div className="popular-grid">
      {items.map((item, i)=><a key={item.key} {...link(item.key)} style={{ backgroundColor: item.color }}>
        <PopularArt item={item} locale={locale}/>
        {copy(item, i)}<ArrowUpRight size={20}/>
      </a>)}
    </div>:layout==='stack'? <div className="stack-deck">
      {items.map((item,i)=><a className="stack-card" key={item.key} {...link(item.key)}
        style={{backgroundColor: item.color, top: 'calc(var(--stack-offset, 6rem) + '+ i +' * var(--stack-step))'}}>
        {copy(item, i)}
        <PopularArt item={item} locale={locale}/>
        <ArrowUpRight/>
      </a>)}
    </div> : <>
    <div className="studio-rail" ref={rail} role="group" aria-labelledby="popular-title"
      onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={stopDrag}
      onPointerCancel={stopDrag} onLostPointerCapture={stopDrag}>
      {items.map((item, i) => (
        <a key={item.key} {...link(item.key)} style={{ backgroundColor: item.color }}>
          <PopularArt item={item} locale={locale}/>
          {copy(item, i)}<ArrowUpRight size={20}/>
        </a>
      ))}
    </div>
    <Controls en={en} index={index} count={stops.length} select={n => rail.current?.scrollTo({ left: stops[n] })}/>
    </>}
  </section>;
}

const samples = [
  { image: 'resume', en: 'Professional resume', hi: 'प्रोफ़ेशनल रिज़्यूमे', id: 'srv-modern-resume', category: 'resume_biodata', color: '#193450' },
  { image: 'biodata', en: 'Marriage biodata', hi: 'विवाह बायोडाटा', id: 'srv-marriage-biodata', category: 'resume_biodata', color: '#863225' },
  { image: 'forms', en: 'Application form', hi: 'आवेदन फ़ॉर्म', id: 'srv-govt-job-form', category: 'online_forms', color: '#174941' },
  { image: 'photos', en: 'Passport photos', hi: 'पासपोर्ट फ़ोटो', id: 'srv-pdf-resize-merge', category: 'pdf_tools', color: '#503058' },
  { image:'certificate', en:'Certificate layout', hi:'प्रमाणपत्र का नमूना', id:'', category:certificateKey, color:'#7f481e' },
];
export function CertificateSample({en}:{en:boolean}) {
  return <span className="sample-certificate">
    <Award aria-hidden/><b>{en?'Sample':'नमूना'}</b><em>{en?'Certificate of participation':'सहभागिता प्रमाणपत्र'}</em>
    <i/><i/><i/><small>{en?'Illustration only':'केवल उदाहरण'}</small>
  </span>;
}
export type StudioSample = (typeof samples)[number];

export function SampleFan({ en, open }: { en: boolean; open: (sample: StudioSample) => void }) {
  const [turn,setTurn]=React.useState(0);
  const count=samples.length;
  const index=((turn%count)+count)%count;
  const fan=React.useRef<HTMLDivElement>(null);
  const origin=React.useRef<{x:number;y:number;drag:boolean}|null>(null);
  const wheelTime=React.useRef(0);
  const advance=(direction:number)=>setTurn(prev=>prev+direction);
  function select(next:number) {
    const delta=(next-index+count)%count;
    advance(delta>count/2?delta-count:delta);
  }
  function finish(event:React.PointerEvent, cancelled=false) {
    const state=origin.current;
    if(!state)return;
    origin.current=null;
    const el=event.currentTarget as HTMLDivElement;
    el.style.removeProperty('--spin');
    delete el.dataset.rotating;
    const dx=event.clientX-state.x;
    if(!cancelled && state.drag && Math.abs(dx)>28)advance(dx<0?1:-1);
  }
  return <section id="work-samples" tabIndex={-1} className="paper-section studio-samples"
    aria-labelledby="samples-heading" onKeyDown={event=>{
      if(event.key!=='ArrowRight' && event.key!=='ArrowLeft')return;
      event.preventDefault();
      const direction=event.key==='ArrowRight'?1:-1;
      advance(direction);
      if(fan.current?.contains(event.target as Node))requestAnimationFrame(()=>
        fan.current?.querySelector<HTMLButtonElement>('[data-position="0"]')?.focus({preventScroll:true}));
    }}>
    <h2 id="samples-heading"><Words text={en?'Work samples':'काम के नमूने'}/></h2>
    <p>{en?'Drag to rotate. Tap the centre card to see the full sample.':'घुमाने के लिए स्वाइप करें। पूरा नमूना देखने के लिए बीच का कार्ड चुनें।'}</p>
    <div className="studio-fan" ref={fan}
      onWheel={event=>{
        if(event.ctrlKey || Math.abs(event.deltaX)<=Math.abs(event.deltaY) || Math.abs(event.deltaX)<5)return;
        if(event.timeStamp-wheelTime.current>180)advance(Math.sign(event.deltaX));
        wheelTime.current=event.timeStamp;
      }}
      onPointerDown={event=>{
        if(event.isPrimary&&event.button===0)origin.current={x:event.clientX,y:event.clientY,drag:false};
      }}
      onPointerMove={event=>{
        const state=origin.current;
        if(!state || !event.isPrimary || !(event.buttons&1))return;
        const dx=event.clientX-state.x;
        if(!state.drag && (Math.abs(dx)<8 || Math.abs(dx)<Math.abs(event.clientY-state.y)))return;
        const el=event.currentTarget;
        if(!state.drag){state.drag=true;el.setPointerCapture(event.pointerId);el.dataset.rotating='true';}
        el.style.setProperty('--spin',Math.max(-64,Math.min(64,dx*0.29))+'deg');
      }}
      onPointerUp={e=>finish(e)} onPointerCancel={e=>finish(e,true)} onLostPointerCapture={e=>{if(e.target===e.currentTarget)finish(e,true);}}>
      <div className="sample-rotor" style={{transform:'translateZ(calc(-1 * var(--radius))) rotateY(calc('+(-turn*72)+'deg + var(--spin,0deg)))'}}>
        {samples.map((sample,i)=>{
          const position=(i-index+count+2)%count-2;
          const active=position===0;
          return <button key={sample.image} data-position={position} inert={Math.abs(position)>1}
            style={{background:sample.color,transform:'rotateY('+i*72+'deg) translateZ(var(--radius)) rotateY('+(-Math.sign(position)*30)+'deg)'}}
            tabIndex={active?0:-1} aria-haspopup={active?'dialog':undefined}
            onClick={()=>active?open(sample):select(i)}>
            {sample.image==='certificate'?<CertificateSample en={en}/>:<img loading="lazy" draggable={false} src={'/assets/paper-studio/'+sample.image+'.webp'} alt={en ? sample.en + " sample from Aditya Online Centre, Kateya" : "आदित्य ऑनलाइन सेंटर, कटेया का नमूना — " + sample.hi} width="560" height="560"/>}
            <strong>{en?sample.en:sample.hi}<Expand size={18}/></strong>
          </button>;
        })}
      </div>
    </div>
    <div className="sr-only" aria-live="polite">{en?samples[index].en:samples[index].hi}</div>
    <Controls en={en} index={index} count={count} select={select} loop/>
  </section>;
}
