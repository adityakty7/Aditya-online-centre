import React from 'react';

// One set of outlines keeps the face, edge highlights and depth perfectly aligned.
function Monogram() {
  const id = React.useId().replace(/[^a-zA-Z0-9]/g, '');
  const fill = (key: string) => 'url(#' + id + key + ')';
  const face = '#' + id + 'face';
  return (
    <svg className="aoc-face" viewBox="-15 -17 535 208" fill="none">
      <defs>
        <path
          id={id + 'face'}
          fillRule="evenodd"
          d="
          M0 164 59 4Q60 1 64 1H99Q103 1 104 4L163 164H122L111 131H51L40 164Z
          M62 98H100L81 41Z
          M246 -2A84 85 0 1 1 246 168A84 85 0 1 1 246 -2Z
          M246 34A45 49 0 1 0 246 132A45 49 0 1 0 246 34Z
          M497 43L464 62C446 18 379 27 379 83C379 139 446 148 464 104L497 123C466 193 340 183 340 83C340 -17 466 -27 497 43Z"
        />
        <linearGradient id={id + 'metal'} x1="0" y1="0" x2=".96" y2=".28">
          <stop stopColor="#ff8f56" />
          <stop offset=".22" stopColor="#ffce92" />
          <stop offset=".43" stopColor="#ffe3ad" />
          <stop offset=".69" stopColor="#ff985d" />
          <stop offset="1" stopColor="#ff733b" />
        </linearGradient>
        <linearGradient id={id + 'edge'} x2="0" y2="1">
          <stop stopColor="#ffcd95" />
          <stop offset=".5" stopColor="#d65721" />
          <stop offset="1" stopColor="#ab381b" />
        </linearGradient>
        <linearGradient id={id + 'rim'} x2=".42" y2="1">
          <stop stopColor="#fff9dc" />
          <stop offset=".63" stopColor="#ffce8c" />
          <stop offset="1" stopColor="#ff8444" />
        </linearGradient>
        <linearGradient id={id + 'ray'}>
          <stop stopColor="#fff" stopOpacity="0" />
          <stop offset=".48" stopColor="#fff7d2" stopOpacity=".64" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <clipPath id={id + 'clip'}>
          <use href={face} />
        </clipPath>
      </defs>
      <g fill={fill('edge')} stroke={fill('edge')} strokeWidth="2" strokeLinejoin="round">
        {[8, 6, 4, 2].map((step) => (
          <use key={step} href={face} x={-step * 0.48} y={step} />
        ))}
      </g>
      <use href={face} fill={fill('metal')} stroke={fill('rim')} strokeWidth="1.8" strokeLinejoin="round" />
      <g clipPath={fill('clip')}>
        <path className="aoc-shine" d="M-70 -10H55L-27 180H-152Z" fill={fill('ray')} />
      </g>
    </svg>
  );
}

export function CinematicMark({ en, openDesk }: { en: boolean; openDesk: () => void }) {
  const scene = React.useRef<HTMLButtonElement>(null);
  React.useEffect(() => {
    const el = scene.current;
    if (!el || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(([entry]) => {
      el.toggleAttribute('data-paused', !entry.isIntersecting);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return (
    <button
      ref={scene}
      type="button"
      className="aoc-scene"
      onClick={openDesk}
      aria-label={en ? 'Visit the 3D service desk' : '3D सेवा डेस्क देखें'}
    >
      <span className="aoc-universe" aria-hidden="true">
        <span className="aoc-orbit">
          <i />
        </span>
        <span className="aoc-orbit">
          <i />
        </span>
        <span className="aoc-orbit">
          <i />
        </span>
        <span className="aoc-logo">
          <Monogram />
        </span>
        <span className="aoc-tile cap">
          <img src="/assets/services/scholarship-icon.webp" width="96" height="96" alt="" />
        </span>
        <span className="aoc-tile document">
          <img src="/assets/services/identity-icon.webp" width="96" height="96" alt="" />
        </span>
      </span>
      <span className="aoc-tip">{en ? 'Visit 3D desk' : '3D डेस्क देखें'} ↗</span>
    </button>
  );
}
