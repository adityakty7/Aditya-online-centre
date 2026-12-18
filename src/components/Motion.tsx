import React from 'react';
import type { AppView } from '../types';
import { BRAND_IDENTITY } from '../config/businessInfo';

const preference = 'aoc_disable_3d_motion_v1';
export function useSiteMotion() {
  const [disabled, setDisabled] = React.useState(() => {
    try { return localStorage.getItem(preference) === 'true'; } catch { return false; }
  });
  const [reduce, setReduce] = React.useState(() => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  React.useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduce(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  function toggle() {
    if (reduce) return;
    setDisabled(!disabled);
    try { localStorage.setItem(preference,String(!disabled)); } catch { /* Session only */ }
  }
  return { off: disabled || reduce, reduce, toggle };
}
export type MotionSetting = ReturnType<typeof useSiteMotion>;

export function Words({ text }: { text: string }) {
  return <>{text.split(' ').map((word,i) => <React.Fragment key={i}>
    {i > 0 && ' '}<span className="reveal-word" style={{ animationDelay: i * 65 + 'ms' }}>{word}</span>
  </React.Fragment>)}</>;
}

// Keep pointer updates off React's render path. Native touch scrolling stays enabled.
function attachPointers() {
  let magnet: HTMLElement | null = null;
  let folder: HTMLElement | null = null;
  let frame = 0;
  function reset() {
    magnet?.style.removeProperty('translate');
    folder?.style.removeProperty('--tilt-x');
    folder?.style.removeProperty('--tilt-y');
    folder = magnet = null;
    cancelAnimationFrame(frame);
  }
  function move(e: PointerEvent) {
    const target = e.target;
    if (!(target instanceof Element)) return;
    const scene = target.closest<HTMLElement>('.folder-scene');
    const button = e.pointerType === 'mouse' ? target.closest<HTMLElement>('.desk-search button,.paper-btn.primary,.paper-account,.footer-top') : null;
    if (scene !== folder || button !== magnet) reset();
    const el = scene || button;
    if (!el) return;
    folder = scene;
    magnet = button;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const box = el.getBoundingClientRect();
      const delta = (n:number) => Math.max(-1, Math.min(1, n * 2 - 1));
      const x = delta((e.clientX-box.left)/box.width);
      const y = delta((e.clientY-box.top)/box.height);
      if (scene) {
        scene.style.setProperty('--tilt-x',x.toFixed(3));
        scene.style.setProperty('--tilt-y',y.toFixed(3));
      } else el.style.translate = x*4+'px '+y*3+'px';
    });
  }
  const finish = (e:PointerEvent) => { if (e.pointerType !== 'mouse') reset(); };
  document.addEventListener('pointerdown',move,{passive:true});
  document.addEventListener('pointermove',move,{passive:true});
  document.addEventListener('pointerup',finish);
  document.addEventListener('pointercancel',reset);
  window.addEventListener('blur',reset);
  return () => {
    reset();
    document.removeEventListener('pointerdown',move);
    document.removeEventListener('pointermove',move);
    document.removeEventListener('pointerup',finish);
    document.removeEventListener('pointercancel',reset);
    window.removeEventListener('blur',reset);
  };
}

export function PageMotion({view,off}:{view:AppView;off:boolean}) {
  const [intro,setIntro] = React.useState(() => {
    if (off || view !== 'home') return false;
    try { return !localStorage.getItem('aoc_fold_seen'); } catch { return false; }
  });
  const startView = React.useRef(view);
  const [changed,setChanged] = React.useState(false);
  React.useEffect(() => {
    if (view !== startView.current) { setChanged(true); setIntro(false); }
  },[view]);
  React.useEffect(() => {
    if (!intro) return;
    try { localStorage.setItem('aoc_fold_seen','1'); } catch { /* optional */ }
    const id=window.setTimeout(()=>setIntro(false),850);
    return ()=>clearTimeout(id);
  },[intro]);
  React.useEffect(()=>{ if (!off) return attachPointers(); },[off]);
  if (off) return null;
  return <>
    {intro && <div className="fold-intro" aria-hidden="true"><div><img src={BRAND_IDENTITY.logoUrl} alt=""/></div></div>}
    {changed && <div className="view-progress" key={view} aria-hidden="true"/>}
  </>;
}
