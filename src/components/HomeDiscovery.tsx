import { label as totalLabel } from '../../api/_pricing.js';
import { routeUrl } from '../utils/routes';
import { Words } from './Motion';
import React from 'react';
import { ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import type { DigitalService, ExamRadarItem } from '../types';
import { browseCategory, certificateKey, enquiries } from '../data/studioServices';
import { getExamRadarAvailability, normalizeServiceId } from '../utils/rules';
import { orderCatalogServices } from '../utils/catalogArtwork';

export interface HomeProps {
  en: boolean;
  browse: (key: string) => void;
  services: DigitalService[];
  inspect: (service: DigitalService) => void;
}

export function useNoticeBoard(items: ExamRadarItem[], en: boolean) {
  const [now, setNow] = React.useState(() => new Date());
  React.useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);
  return items.flatMap(item => {
    const status = getExamRadarAvailability(item, now);
    if (item.isActive === false || !status.officialNoticeUrl ||
      status.status === 'unverified' || status.status === 'expired') return [];
    return [{
      id: item.id, url: status.officialNoticeUrl, title: en ? item.titleEn : item.titleHi,
      badge: en ? status.badgeEn : status.badgeHi, date: item.isRolling ? '' : item.lastDate,
      authority: en ? item.portalBadgeEn : item.portalBadgeHi,
      documents: en ? item.requiredDocsEn : item.requiredDocsHi, service: item.linkedServiceId || item.matchedServiceId,
      available: status.canBook,
    }];
  }).sort((a,b) => (a.date || '9999').localeCompare(b.date || '9999'));
}

type Notices = ReturnType<typeof useNoticeBoard>;

export function UpdateStrip({ en, notices, motionOff }: { en: boolean; notices: Notices; motionOff: boolean }) {
  const entries = [
    ...notices.map(item => ({ title: item.title + ' · ' + item.badge, link: '#notice-board' })),
    { title: en ? 'Merge PDFs or resize a photo for free' : 'मुफ़्त में PDF जोड़ें या फ़ोटो रीसाइज़ करें', link: '#free-tools' },
    { title: en ? 'Explore website and mobile app packages' : 'वेबसाइट और मोबाइल ऐप के पैकेज देखें', link: '#digital-studio' },
  ];
  const [paused, setPaused] = React.useState(false);
  const [index, setIndex] = React.useState(0);
  const count = entries.length;
  React.useEffect(() => {
    if (paused || motionOff || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setInterval(() => setIndex(i => (i + 1) % count), 6500);
    return () => clearInterval(timer);
  }, [paused, motionOff, count]);
  const entry = entries[index % count];
  return <div className="home-bulletin"><div className="paper-wrap">
    <strong>{en ? 'Updates' : 'अपडेट'}</strong>
    <a key={entry.title} href={entry.link} onFocus={() => setPaused(true)}>{entry.title}</a>
    <button aria-label={en ? 'Previous update' : 'पिछला अपडेट'} onClick={() => setIndex((index + count - 1) % count)}><ChevronLeft/></button>
    {!motionOff && <button className="bulletin-play" aria-label={paused ? (en ? 'Play' : 'चलाएँ') : (en ? 'Pause' : 'रोकें')} onClick={() => setPaused(!paused)}>{paused ? <Play/> : <Pause/>}</button>}
    <button aria-label={en ? 'Next update' : 'अगला अपडेट'} onClick={() => setIndex((index + 1) % count)}><ChevronRight/></button>
  </div></div>;
}

const paths = [
  { title: ['Government services','सरकारी सेवाएँ'], intent: ['Get a certificate','प्रमाणपत्र बनवाना है'], keys: [certificateKey, 'ration_card', 'pension_health_benefits', 'worker_welfare'] },
  { title: ['Education','शिक्षा'], intent: ['I’m a student','मैं विद्यार्थी हूँ'], keys: ['scholarship_admission', 'pdf_tools'] },
  { title: ['Jobs & exams','नौकरी और परीक्षा'], intent: ['Apply for a job','नौकरी के लिए आवेदन'], keys: ['govt_job_assistance','resume_biodata'] },
  { title: ['Identity cards','पहचान पत्र'], intent: ['Update an ID','पहचान पत्र में सुधार'], keys: ['aadhaar','pan','voter_id','passport_pcc','passport_utilities'] },
  { title: ['Land & transport','भूमि और परिवहन'], intent: ['Land or licence help','भूमि या लाइसेंस'], keys: ['bihar_land_records','driving_licence_vehicle_rc','travel_quotes','kisan_agriculture'] },
  { title: ['Business','व्यवसाय'], intent: ['I run a business','मेरा व्यवसाय है'], keys: ['business_growth','business_registration','small_business_public_requests','website_development','app_development'] },
  { title: ['Digital services','डिजिटल सेवाएँ'], intent: ['Prepare a document','दस्तावेज़ तैयार करना है'], keys: ['digital_documents_epfo','pdf_tools','letters_formatting'] },
  { title: ['Web & apps','वेबसाइट और ऐप'], intent: ['Build a website or app','वेबसाइट या ऐप बनवाना है'], keys: ['website_development','app_development','ecommerce','software'] },
];

export function Explore({ en, services, browse, inspect }: HomeProps) {
  const [selected, setSelected] = React.useState(1);
  const finder = React.useRef<HTMLDivElement>(null);
  const i = en ? 0 : 1;
  const keys = paths[selected].keys;
  const matches = orderCatalogServices(services).filter(s => keys.includes(browseCategory(s)));
  const quotes = enquiries.filter(q => keys.includes(q.category));
  return <section className="paper-section explore">
    <h2><Words text={en ? 'Explore by category' : 'श्रेणी से सेवा खोजें'}/></h2>
    <div className="explore-grid">{paths.map((path, n) => (
      <button key={path.title[0]} onClick={() => {
        setSelected(n);
        finder.current?.focus({ preventScroll: true });
        finder.current?.scrollIntoView({ block: 'start' });
      }}>
        <span>{path.title[i]} <ArrowUpRight size={21}/></span>
        <i aria-hidden="true"><img alt="" loading="lazy" decoding="async" width="320" height="320"
          src={'/assets/tiles/' + (n < 6 ? 'explore-' + n : n === 6 ? 'service-art-0' : 'identity-development-2') + '.webp'}/></i>
      </button>
    ))}</div>
    <div ref={finder} tabIndex={-1} className="home-finder">
      <div><h2>{en ? 'What do you need today?' : 'आज आपको क्या चाहिए?'}</h2>
        <div className="home-pills">{paths.map((path,n) => <button key={path.intent[0]} aria-pressed={selected === n} onClick={() => setSelected(n)}>{path.intent[i]}</button>)}</div>
      </div>
      <div className="finder-results" key={selected} aria-live="polite">
        {matches.map(service => <a key={service.id} href={routeUrl('service-detail',service.id,'all',en?'en':'hi')}
          onClick={e=>{if(!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey){e.preventDefault();inspect(service)}}}>
          {en ? service.titleEn : service.titleHi}<strong>{totalLabel(service,en)} <ArrowRight size={16}/></strong>
        </a>)}
        {quotes.map(q => <button key={q.id} onClick={() => browse(q.category)}>{q.title[i]}<ArrowRight size={18}/></button>)}
        {!matches.length && !quotes.length && <button onClick={() => browse('all')}>{en ? 'Browse all services' : 'सभी सेवाएँ देखें'} <ArrowRight/></button>}
      </div>
    </div>
  </section>;
}

export function NoticeBoard({ notices, en, services, inspect, browse }: HomeProps & { notices: Notices }) {
  const portals = [
    ['National Scholarship Portal','राष्ट्रीय छात्रवृत्ति पोर्टल','https://scholarships.gov.in/', 'scholarship_admission', 'scholarship'],
    ['SSC exams & results','SSC परीक्षाएँ और परिणाम','https://ssc.gov.in/', 'govt_job_assistance', 'exam'],
    ['Bihar board admissions','बिहार बोर्ड नामांकन','https://www.ofssbihar.net/', 'govt_job_assistance', 'typing'],
  ];
  return <section id="notice-board" className="paper-section">
    <h2><Words text={en ? 'Forms & opportunities' : 'फ़ॉर्म और नए अवसर'}/></h2>
    <div className="notice-list">
      {notices.map(item => {
        const match = services.find(s => normalizeServiceId(s.id) === normalizeServiceId(item.service || ''));
        return <article key={item.id}>
          <img loading="lazy" width="100" height="100" alt="" src="/assets/services/exam-icon.webp"/>
          <small>{item.authority} · {item.badge}</small>
          <h3>{item.title}</h3>
          {item.date && <p>{en ? 'Deadline' : 'अंतिम तारीख'} · {item.date.split('-').reverse().join('/')}</p>}
          <p>{item.documents?.join(' · ')}</p>
          <a href={item.url} target="_blank" rel="noreferrer">{en ? 'Official notice' : 'आधिकारिक सूचना'} ↗</a>
          {match && item.available && <button onClick={() => inspect(match)}>{en ? 'Get help' : 'सहायता लें'} →</button>}
        </article>;
      })}
      {portals.map(portal => <article key={portal[2]}>
        <img loading="lazy" width="100" height="100" alt="" src={'/assets/services/' + portal[4] + '-icon.webp'}/>
        <small>{en ? 'Official portal' : 'आधिकारिक पोर्टल'}</small>
        <h3>{portal[en ? 0 : 1]}</h3>
        <a href={portal[2]} target="_blank" rel="noreferrer">{en ? 'Check dates & eligibility' : 'तारीख और पात्रता देखें'} ↗</a>
        <button onClick={() => browse(portal[3])}>{en ? 'Find assistance' : 'सहायता खोजें'} →</button>
      </article>)}
    </div>
  </section>;
}
