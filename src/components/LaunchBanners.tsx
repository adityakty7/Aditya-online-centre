import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  X,
  Store,
  Gift,
  ScrollText,
  GraduationCap,
  Wheat,
  Laptop,
  PackageSearch,
} from 'lucide-react';
import { routeUrl } from '../utils/routes';

const slides = [
  {
    art: 'launch',
    icon: Store,
    target: 'all',
    tone: '#00424a',
    en: [
      'Aditya Online Centre',
      'Our website',
      'is live!',
      'Choose a service and order from home.',
      'See services',
    ],
    hi: ['आदित्य ऑनलाइन सेंटर', 'हमारी वेबसाइट', 'अब लाइव है!', 'घर बैठे सेवा चुनें और ऑर्डर करें।', 'सेवाएँ देखें'],
  },
  {
    art: 'offer',
    icon: Gift,
    target: 'terms',
    tone: '#102044',
    en: [
      'Coming soon · Offer',
      'First 20 customers',
      'Up to ₹99 off',
      'Centre fees only. Government charges apply.',
      'Offer details',
    ],
    hi: [
      'जल्द आ रहा है · लॉन्च ऑफर',
      'पहले 20 ग्राहकों को',
      '₹99 तक की छूट',
      'सिर्फ़ सर्विस फीस पर। सरकारी शुल्क लागू।',
      'शर्तें देखें',
    ],
  },
  {
    art: 'certificate',
    icon: ScrollText,
    target: 'bihar_certificates_ration',
    tone: '#0a3374',
    en: [
      'Bihar certificates',
      'Certificates',
      'from home',
      'Income, caste and residence form assistance.',
      'Get help',
    ],
    hi: [
      'बिहार प्रमाणपत्र',
      'प्रमाणपत्र के लिए',
      'घर बैठे आवेदन',
      'आय, जाति और निवास के फ़ॉर्म भरने में मदद।',
      'प्रमाणपत्र देखें',
    ],
  },
  {
    art: 'student',
    icon: GraduationCap,
    target: 'jobs_and_scholarships',
    tone: '#48175c',
    en: [
      'Student desk',
      'Exam forms',
      'made easy',
      'Find forms for exams, admissions and scholarships.',
      'Find forms',
    ],
    hi: ['विद्यार्थी सेवाएँ', 'अपने सपनों को', 'दें नई उड़ान', 'परीक्षा, प्रवेश और छात्रवृत्ति के फ़ॉर्म एक जगह।', 'फ़ॉर्म देखें'],
  },
  {
    art: 'farmer',
    icon: Wheat,
    target: 'kisan_agriculture',
    tone: '#00412d',
    en: [
      'Bihar agriculture',
      'Farm support',
      'in one place',
      'Get help with Farmer ID, PM-KISAN and DBT.',
      'Farm services',
    ],
    hi: [
      'बिहार कृषि सेवाएँ',
      'किसान सेवाएँ',
      'अब आपके फ़ोन पर',
      'फार्मर आईडी, पीएम-किसान और डीबीटी में मदद।',
      'किसान सेवाएँ देखें',
    ],
  },
  {
    art: 'business',
    icon: Laptop,
    target: 'business_web_apps',
    tone: '#342620',
    en: [
      'Local business',
      'Take your shop',
      'online',
      'Get found with Google Maps, websites and apps.',
      'Explore options',
    ],
    hi: ['स्थानीय व्यापार', 'अपनी दुकान को', 'ऑनलाइन लाएँ', 'गूगल मैप्स, वेबसाइट और ऐप से ग्राहकों तक पहुँचें।', 'विकल्प देखें'],
  },
  {
    art: 'track',
    icon: PackageSearch,
    target: 'track-order',
    tone: '#004451',
    en: ['Order tracking', 'Where’s', 'my order?', 'See your latest application status.', 'Track order'],
    hi: ['ऑर्डर ट्रैकिंग', 'आपका ऑर्डर', 'कहाँ पहुँचा?', 'अपने आवेदन की ताज़ा स्थिति जानें।', 'ऑर्डर ट्रैक करें'],
  },
];

export function LaunchBanners({ en, motionOff }: { en: boolean; motionOff: boolean }) {
  const lang = en ? 'en' : 'hi';
  const [index, setIndex] = useState(0);
  const [paused, pause] = useState(motionOff);
  const [hover, setHover] = useState(false);
  const [visible, show] = useState(false);
  const root = useRef<HTMLElement>(null);
  const terms = useRef<HTMLDialogElement>(null);
  const start = useRef<[number, number] | null>(null);
  const swipe = useRef(false);
  const slide = slides[index];
  const Icon = slide.icon;
  const [label, title, accent, detail, cta] = slide[lang];
  const playing = visible && !paused && !hover;
  const href =
    slide.target === 'track-order'
      ? (en ? '/' : '/hi') + '?view=track-order'
      : routeUrl('services', '', slide.target, lang);
  useEffect(() => {
    if (motionOff || matchMedia('(prefers-reduced-motion: reduce)').matches) pause(true);
  }, [motionOff]);
  useEffect(() => {
    let inView = false;
    const update = () => show(inView && !document.hidden);
    const observer = new IntersectionObserver(
      ([entry]) => {
        inView = entry.intersectionRatio >= 0.35;
        update();
      },
      { threshold: 0.35 },
    );
    observer.observe(root.current!);
    document.addEventListener('visibilitychange', update);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', update);
    };
  }, []);
  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => setIndex((i) => (i + 1) % slides.length), 6000);
    return () => clearTimeout(timer);
  }, [playing, index]);
  function select(i: number) {
    pause(true);
    setIndex((i + slides.length) % slides.length);
  }
  const content = (
    <span className="lb-body" key={slide.art}>
      <span className="lb-copy">
        <span className="lb-label">
          <Icon size={17} aria-hidden="true" />
          {label}
        </span>
        <span aria-hidden="true" className="lb-index">
          <b>{String(index + 1).padStart(2, '0')}</b> / {String(slides.length).padStart(2, '0')}
        </span>
        <strong>
          {title}
          <br />
          <span>{accent}</span>
        </strong>
        <span className="lb-detail">{detail}</span>
        <span className="lb-cta">
          {cta}
          <ArrowRight size={18} />
        </span>
      </span>
      <svg className="lb-ribbon" aria-hidden="true" viewBox="0 0 520 360" preserveAspectRatio="none">
        {Array.from({ length: 13 }, (_, i) => (
          <path
            key={i}
            d={`M0 ${325 + i * 4} C210 ${227 + i * 15} 246 ${150 + i * 17} 344 ${83 + i * 10} S475 ${40 + i * 10} 540 ${-5 + i * 6}`}
          />
        ))}
        <path className="lb-trail" d="M45 314 C220 261 242 128 344 75 S455 75 524 3" />
        <path className="lb-star" d="M340 75 Q344 74 344 66 Q345 74 352 75 Q345 76 344 84 Q343 76 336 75 Z" />
      </svg>
      <img
        loading="lazy"
        src={'/assets/banners/' + slide.art + '.webp'}
        width="508"
        height="508"
        alt=""
        draggable={false}
        decoding="async"
      />
    </span>
  );
  return (
    <section
      className="lb"
      ref={root}
      aria-label={en ? 'Service highlights' : 'सेवाओं की झलक'}
      style={{ backgroundColor: slide.tone }}
      onKeyDown={(e) => {
        if (terms.current?.open) return;
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          select(index + (e.key === 'ArrowRight' ? 1 : -1));
        }
      }}
      onFocus={(e) => {
        if (e.target.matches(':focus-visible')) pause(true);
      }}
    >
      <div
        className="lb-stage"
        aria-live={playing ? 'off' : 'polite'}
        aria-atomic="true"
        onPointerEnter={(e) => {
          if (e.pointerType === 'mouse') setHover(true);
        }}
        onPointerLeave={() => setHover(false)}
        onPointerDown={(e) => {
          swipe.current = false;
          start.current = [e.clientX, e.clientY];
        }}
        onPointerCancel={() => {
          start.current = null;
        }}
        onPointerUp={(e) => {
          if (!start.current) return;
          const dx = e.clientX - start.current[0],
            dy = e.clientY - start.current[1];
          start.current = null;
          if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.5) {
            swipe.current = true;
            select(index + (dx < 0 ? 1 : -1));
          }
        }}
        onClickCapture={(e) => {
          if (swipe.current && e.detail) {
            e.preventDefault();
            e.stopPropagation();
          }
          swipe.current = false;
        }}
      >
        {slide.target === 'terms' ? (
          <button
            className="lb-link"
            onClick={() => {
              pause(true);
              terms.current?.showModal();
            }}
          >
            {content}
          </button>
        ) : (
          <a className="lb-link" draggable={false} href={href}>
            {content}
          </a>
        )}
      </div>
      <div className="lb-controls" data-playing={playing}>
        <button aria-label={en ? 'Previous banner' : 'पिछला बैनर'} onClick={() => select(index - 1)}>
          <ChevronLeft />
        </button>
        {slides.map((s, i) => (
          <button
            key={s.art}
            aria-label={s[lang][0]}
            aria-current={i === index ? true : undefined}
            onClick={() => select(i)}
          >
            <span key={String(playing)} />
          </button>
        ))}
        <button aria-label={en ? 'Next banner' : 'अगला बैनर'} onClick={() => select(index + 1)}>
          <ChevronRight />
        </button>
        <button
          aria-label={paused ? (en ? 'Play' : 'चलाएँ') : en ? 'Pause' : 'रोकें'}
          onClick={() => pause(!paused)}
        >
          {paused ? <Play size={16} /> : <Pause size={16} />}
        </button>
      </div>
      <dialog ref={terms} className="lb-dialog" aria-labelledby="launch-details">
        <button aria-label={en ? 'Close' : 'बंद करें'} onClick={() => terms.current?.close()}>
          <X />
        </button>
        <strong id="launch-details">{slides[1][lang][0]}</strong>
        <p>
          {en
            ? 'Planned for the first 20 customers after activation. Up to ₹99 off one order per customer, on centre fees only. Government and portal charges still apply.'
            : 'ऑफ़र शुरू होने के बाद पहले 20 ग्राहकों के लिए एक-एक ऑर्डर की सर्विस फीस पर ₹99 तक की छूट की योजना है। सरकारी और पोर्टल शुल्क लागू रहेंगे।'}
        </p>
        <b>
          {en
            ? 'This offer is not active. Current orders are charged at the listed price.'
            : 'ऑफ़र अभी शुरू नहीं हुआ है। अभी ऑर्डर करने पर सूची में दिखाया गया शुल्क लगेगा।'}
        </b>
      </dialog>
    </section>
  );
}
