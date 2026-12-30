import { fallbackCover } from '../utils/catalogArtwork';
import React from 'react';
import { ArrowUpRight, ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { HomeProps } from './HomeDiscovery';

import { guides, guidePath } from '../data/guides';

export function HomeGuides({ en, browse }: Pick<HomeProps, 'en' | 'browse'>) {
  const [guide, setGuide] = React.useState<typeof guides[number]>();
  const dialog = React.useRef<HTMLDialogElement>(null);
  const row = React.useRef<HTMLDivElement>(null);
  const [progress, setProgress] = React.useState(0);
  const [visible, setVisible] = React.useState(0);
  React.useEffect(() => {
    const el = row.current!;
    function update() {
      const extent = el.scrollWidth - el.clientWidth;
      setVisible(el.clientWidth / Math.max(1, el.scrollWidth));
      setProgress(extent > 0 ? Math.min(1, Math.max(0, el.scrollLeft / extent)) : 1);
    }
    const resize = new ResizeObserver(update);
    resize.observe(el);
    el.addEventListener('scroll', update);
    return () => { resize.disconnect(); el.removeEventListener('scroll', update); };
  }, []);
  function slide(direction: number) {
    const el = row.current!;
    if (el.children.length < 2) return;
    const step = el.children[1].getBoundingClientRect().left - el.children[0].getBoundingClientRect().left;
    el.scrollBy({ left: step * direction });
  }
  React.useEffect(() => { if (guide) dialog.current?.showModal(); }, [guide]);
  const i = en ? 0 : 1;
  return <section className="paper-section">
    <h2>{en ? 'Practical guides' : 'आसान गाइड'}</h2>
    <div className="guide-row" ref={row}>{guides.map(item =>
      <a key={item.slug} href={guidePath(item, en)} aria-haspopup="dialog" onClick={event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        setGuide(item);
      }}>
        <img loading="lazy" decoding="async" alt="" width="720" height="480"
          srcSet={`/assets/tiles/${item.image}-cover-360.webp 360w, /assets/services/${item.image}-cover.webp 720w`}
          sizes="auto, (max-width: 420px) 78vw, 320px"
          src={'/assets/services/' + item.image + '-cover.webp'} onError={fallbackCover}/>
        <span>{item.title[i]}<ArrowUpRight/></span>
      </a>)}</div>
    {visible > 0 && visible < 1 && <div className="guide-controls">
      <button type="button" aria-label={en ? 'Previous guide' : 'पिछली गाइड'} disabled={progress <= 0.001} onClick={() => slide(-1)}><ChevronLeft/></button>
      <div aria-hidden="true"><span style={{ width: 100 * (visible + (1 - visible) * progress) + '%' }}/></div>
      <button type="button" aria-label={en ? 'Next guide' : 'अगली गाइड'} disabled={progress >= 0.999} onClick={() => slide(1)}><ChevronRight/></button>
    </div>}
    {guide && <dialog ref={dialog} className="tool-dialog guide-dialog" aria-labelledby="guide-name" onClose={() => setGuide(undefined)}>
      <header><h3 id="guide-name">{guide.title[i]}</h3><button aria-label={en ? 'Close' : 'बंद करें'} onClick={() => dialog.current?.close()}><X/></button></header>
      <ol>{guide.steps.map(step => <li key={step[0]}>{step[i]}</li>)}</ol>
      <div className="paper-actions">
        <a className="paper-btn" href={guidePath(guide, en)}>{en ? 'Read full guide' : 'पूरी गाइड पढ़ें'}</a>
        {guide.url && <a className="paper-btn" href={guide.url} target="_blank" rel="noreferrer">{en ? 'Official portal' : 'आधिकारिक पोर्टल'} ↗</a>}
        <button className="paper-btn primary" onClick={() => { dialog.current?.close(); browse(guide.key); }}>{en ? 'Get help' : 'मदद लें'}</button>
      </div>
    </dialog>}
  </section>;
}
