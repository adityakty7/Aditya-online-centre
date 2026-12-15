import React from 'react';
import { PopularServices, SampleFan, type StudioSample } from './StudioCarousels';
import { DocumentSample } from './DocumentSample';
import { ArrowRight, Search, FileUp, ListChecks, MapPin, X } from 'lucide-react';
import { normalizeServiceId } from '../utils/rules';
import { Explore, NoticeBoard, UpdateStrip, useNoticeBoard } from './HomeDiscovery';
import { CentreStory, CompareWork, Development, VisitCentre } from './HomeStudio';
import { FreeTools } from './HomeTools';
import { HomeGuides } from './HomeGuides';
import type { AppView, DigitalService, Language, ExamRadarItem } from '../types';

const artwork = '/assets/paper-studio/';
export const formCategories = [
  'govt_job_assistance', 'scholarship_admission', 'other_online_forms', 'bihar_certificates_ration',
  'voter_id', 'aadhaar', 'pan', 'passport_pcc', 'bihar_land_records', 'driving_licence_vehicle_rc',
  'digital_documents_epfo', 'pension_health_benefits', 'small_business_public_requests',
];
function OrderingSteps({ en }: { en: boolean }) {
  const steps = [
    { icon: Search, title: en ? 'Choose a service' : 'सेवा चुनें',
      text: en ? 'Check the fee, timing and documents you’ll need.' : 'शुल्क, समय और ज़रूरी दस्तावेज़ देखें।' },
    { icon: FileUp, title: en ? 'Send your details' : 'जानकारी भेजें',
      text: en ? 'Fill in the form and attach the requested files.' : 'फ़ॉर्म भरें और माँगी गई फ़ाइलें जोड़ें।' },
    { icon: ListChecks, title: en ? 'Track your order' : 'ऑर्डर ट्रैक करें',
      text: en ? 'Use your order ID to check progress and get your files.' : 'ऑर्डर आईडी से स्थिति देखें और तैयार फ़ाइलें पाएँ।' },
  ];
  return <section className="studio-order" aria-labelledby="order-steps">
    <div className="paper-wrap">
      <h2 id="order-steps">{en ? 'How ordering works' : 'ऑर्डर कैसे करें'}</h2>
      <ol>{steps.map(({ icon: Icon, title, text }) => <li key={title}>
        <Icon size={29} strokeWidth={1.6} aria-hidden="true"/>
        <div><h3>{title}</h3><p>{text}</p></div>
      </li>)}</ol>
    </div>
  </section>;
}

interface Props {
  lang: Language;
  services: DigitalService[];
  browse: (category: string) => void;
  navigate: (view: AppView) => void;
  inspect: (service: DigitalService) => void;
  motionOff: boolean;
  radar: ExamRadarItem[];
  start: (s: DigitalService) => void;
  tools: React.ReactNode;
  children: React.ReactNode;
}
export function PaperStudioHome({ lang, services, browse, navigate, inspect, motionOff, radar, start, tools, children }: Props) {
  const en = lang === 'en';
  const notices = useNoticeBoard(radar, en);
  const discovery = { en, browse, services, inspect };
  const [sample, setSample] = React.useState<StudioSample | null>(null);
  const [zoomed, setZoomed] = React.useState(false);
  const dialog = React.useRef<HTMLDialogElement>(null);
  React.useEffect(() => { if (sample) dialog.current?.showModal(); }, [sample]);
  return (
    <div className="paper-home" data-motion={motionOff ? 'off' : 'on'}>
      <section className="paper-hero">
        <div className="paper-wrap paper-hero-grid">
          <div className="paper-hero-copy">
            <p className="paper-location"><MapPin size={16} aria-hidden="true"/>{en ? 'Kateya, Gopalganj · Bihar' : 'कटेया, गोपालगंज · बिहार'}</p>
            <h1>{en ? 'Your documents,' : 'आपके दस्तावेज़,'}<br/><em>{en ? 'ready to go.' : 'बिल्कुल तैयार।'}</em></h1>
            <p className="paper-intro">{en ? 'Online forms, resumes, biodata and photo sizing in Kateya.' : 'कटेया में ऑनलाइन फ़ॉर्म, रिज़्यूमे, बायोडाटा और फ़ोटो रीसाइज़ की सुविधा।'}</p>
            <div className="paper-actions"><button className="paper-btn primary" onClick={() => browse('all')}>{en ? 'Browse services' : 'सेवाएँ देखें'}<ArrowRight size={18}/></button><button className="paper-btn" onClick={() => navigate('track-order')}>{en ? 'Track order' : 'ऑर्डर ट्रैक करें'}</button></div>
          </div>
          <picture className="paper-art">
            <source media="(max-width: 680px)" srcSet={artwork + 'studio-desk-small.webp'}/>
            <img src={artwork + 'studio-desk.webp'} width="1536" height="1024" fetchPriority="high"
              alt={en ? 'Resume and floral biodata samples on a wooden tray' : 'लकड़ी की ट्रे में रिज़्यूमे और बायोडाटा के नमूने'}/>
          </picture>
        </div>
      </section>
      <UpdateStrip en={en} notices={notices} motionOff={motionOff}/>
      <div className="paper-wrap">
        <PopularServices en={en} services={services} browse={browse}/>
        <button className="studio-forms" onClick={() => browse('online_forms')}>
          {en ? 'All online forms' : 'सभी ऑनलाइन फ़ॉर्म'} <ArrowRight size={17}/>
        </button>
        <Explore {...discovery}/>
        <NoticeBoard {...discovery} notices={notices}/>
        <SampleFan en={en} open={setSample}/>
        <CompareWork en={en} browse={browse}/>
        <FreeTools lang={lang} services={services} onStartOrder={start}/>
        {tools}
      </div>
      <Development en={en} browse={browse}/>
      <OrderingSteps en={en}/>
      <div className="paper-wrap">
        <CentreStory en={en} services={services} navigate={() => navigate('contact')}/>
        <HomeGuides en={en} browse={browse}/>
        {children}
        <VisitCentre en={en}/>
      </div>
      {sample && <dialog className="paper-sample-dialog" ref={dialog} aria-labelledby="sample-title" onClose={() => { setSample(null); setZoomed(false); }} onClick={e => { if (e.target === e.currentTarget) dialog.current?.close(); }}>
        <div><header className="sample-toolbar"><h2 id="sample-title">{en ? sample.en : sample.hi}</h2><button className="paper-btn" aria-pressed={zoomed} onClick={() => setZoomed(!zoomed)}>{zoomed ? (en ? 'Fit page' : 'पूरा पेज') : (en ? 'Zoom in' : 'ज़ूम करें')}</button><button className="paper-close" autoFocus aria-label={en ? 'Close sample' : 'नमूना बंद करें'} onClick={() => dialog.current?.close()}><X/></button></header>
        <div className="sample-viewport" tabIndex={0} aria-labelledby="sample-title">
          <div className="sample-page" data-zoomed={zoomed}>
            {sample.image === 'resume' || sample.image === 'biodata'
              ? <DocumentSample biodata={sample.image === 'biodata'} lang={lang}/>
              : <img src={artwork + sample.image + '.webp'} alt={en ? sample.en : sample.hi}/>}
          </div>
        </div>
        <div className="paper-sample-meta"><button className="paper-btn primary" onClick={() => { const match = services.find(s => normalizeServiceId(s.id) === sample.id); dialog.current?.close(); if (match) inspect(match); else browse(sample.category); }}>{en ? 'View service' : 'सेवा देखें'}</button></div></div>
      </dialog>}
    </div>
  );
}
