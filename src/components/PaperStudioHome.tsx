import { FinderButton } from './SmartFinder';
import { conversational } from '../utils/serviceFinder';
import { CinematicMark } from './CinematicMark';
import { DigitalDesk, DocumentJourney, useSectionColour } from './StudioScenes';
import React from 'react';
import { CertificateSample, PopularServices, SampleFan, type StudioSample } from './StudioCarousels';
import { DocumentSample } from './DocumentSample';
import { ArrowRight, Search, MapPin, X, PackageSearch, ArrowUpRight, UserRound, Layers, Box } from 'lucide-react';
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
interface Props {
  openAccount: () => void;
  catalogReady: boolean;
  find: (query:string)=>void;
  lang: Language;
  services: DigitalService[];
  browse: (category: string, query?: string) => void;
  navigate: (view: AppView) => void;
  inspect: (service: DigitalService) => void;
  motionOff: boolean;
  radar: ExamRadarItem[];
  start: (s: DigitalService) => void;
  tools: React.ReactNode;
  children: React.ReactNode;
}
export function PaperStudioHome({ openAccount, find, catalogReady, lang, services, browse, navigate, inspect, motionOff, radar, start, tools, children }: Props) {
  const en = lang === 'en';
  const searchField = React.useRef<HTMLInputElement>(null);
  const home = React.useRef<HTMLDivElement>(null);
  useSectionColour(home,motionOff);
  React.useEffect(() => {
    const section = location.hash.slice(1);
    if (section !== 'work-samples' && section !== 'free-tools') return;
    const frame = requestAnimationFrame(() => {
      const target = document.getElementById(section);
      target?.focus({ preventScroll: true });
      target?.scrollIntoView({ block: 'start', behavior: 'instant' });
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  function openDesk() {
    const desk=home.current?.querySelector<HTMLElement>('.workbench');
    desk?.focus({preventScroll:true});
    desk?.scrollIntoView({block:'start',behavior:motionOff?'instant':'smooth'});
  }
  const notices = useNoticeBoard(radar, en);
  const discovery = { en, browse, services, inspect };
  const [sample, setSample] = React.useState<StudioSample | null>(null);
  const [zoomed, setZoomed] = React.useState(false);
  const dialog = React.useRef<HTMLDialogElement>(null);
  React.useEffect(() => { if (sample) dialog.current?.showModal(); }, [sample]);
  return (
    <div ref={home} className="paper-home" data-motion={motionOff ? 'off' : 'on'}>
      <section className="paper-hero cinematic" lang={lang} aria-labelledby="centre-name">
        <div className="paper-wrap paper-hero-grid">
          <div className="paper-hero-copy">
            <p className="paper-location"><MapPin size={16} aria-hidden="true"/>{en ? 'Kateya, Gopalganj · Bihar' : 'कटेया, गोपालगंज · बिहार'}</p>
            <h1 id="centre-name">{en ? 'Aditya' : 'आदित्य'}{' '}
              <span>{en ? 'Online Centre' : 'ऑनलाइन सेंटर'}<span aria-hidden="true">.</span></span>
            </h1>
            <p className="aoc-tagline">{en ? 'Digital services, made simple.' : 'डिजिटल सेवाएँ, अब और आसान।'}</p>
            <p className="paper-intro">{en ? 'Get help with PAN applications, Bihar certificates, scholarships and résumés.' : 'पैन कार्ड, बिहार प्रमाणपत्र, छात्रवृत्ति और रिज़्यूमे के लिए सहायता पाएँ।'}</p>
            <form className="desk-search" role="search" onSubmit={event => {
              event.preventDefault();
              const value = new FormData(event.currentTarget).get('service');
              const query = String(value ?? '').trim();
              if (conversational(query)) {
                find(query);
                event.currentTarget.reset();
              } else browse('all',query);
            }}>
              <Search aria-hidden="true" size={21}/>
              <input ref={searchField} name="service" type="search" autoComplete="off" enterKeyHint="search" maxLength={120} aria-label={en ? 'Search services' : 'सेवाएँ खोजें'}
                placeholder={en ? 'Search Aadhaar, PAN…' : 'पैन, आधार, आय प्रमाणपत्र…'}/>
              <button>{en ? 'Search' : 'खोजें'} <ArrowUpRight size={18}/></button>
            </form>
            <div className="aoc-actions">
              <FinderButton en={en} open={()=>{
                find(searchField.current?.value || '');
                if(searchField.current)searchField.current.value='';
              }}/>
              <button className="aoc-browse" onClick={() => browse('all')}>{en ? 'Browse services' : 'सेवाएँ देखें'} <ArrowRight size={16}/></button>
            </div>
          </div>
          <CinematicMark en={en} openDesk={openDesk}/>
        </div>
      </section>
      <nav className="aoc-shortcuts" aria-label={en?'Quick access':'त्वरित सेवाएँ'}>
          <button onClick={openDesk}><Box/>{en?'3D desk':'3D डेस्क'}</button>
          <button onClick={()=>browse('all')}><Layers/>{en?'Services':'सेवाएँ'}</button>
          <button onClick={()=>navigate('track-order')}><PackageSearch/>{en?'Track order':'ऑर्डर ट्रैक करें'}</button>
          <button onClick={openAccount}><UserRound/>{en?'Account':'खाता'}</button>
      </nav>
      <UpdateStrip en={en} notices={notices} motionOff={motionOff}/>
      <div className="paper-wrap">
        <PopularServices en={en} services={services} browse={browse}/>
        <button className="studio-forms" onClick={() => browse('online_forms')}>
          {en ? 'All online forms' : 'सभी ऑनलाइन फ़ॉर्म'} <ArrowRight size={17}/>
        </button>
        <DigitalDesk en={en} browse={browse}/>
        <Explore {...discovery}/>
        <NoticeBoard {...discovery} notices={notices}/>
        <SampleFan en={en} open={setSample}/>
        <CompareWork en={en} browse={browse}/>
        <FreeTools lang={lang} services={services} onStartOrder={start}/>
        {tools}
      </div>
      <Development en={en} browse={browse}/>
      <DocumentJourney en={en} off={motionOff} track={()=>navigate('track-order')}/>
      <div className="paper-wrap">
        <CentreStory catalogReady={catalogReady} en={en} services={services} navigate={() => navigate('contact')}/>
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
              : sample.image === 'certificate' ? <CertificateSample en={en}/>
              : <img src={artwork + sample.image + '.webp'} alt={en ? sample.en + " sample, enlarged view" : sample.hi + " का बड़ा नमूना"}/>}
          </div>
        </div>
        <div className="paper-sample-meta"><button className="paper-btn primary" onClick={() => { const match = services.find(s => normalizeServiceId(s.id) === sample.id); dialog.current?.close(); if (match) inspect(match); else browse(sample.category); }}>{en ? 'View service' : 'सेवा देखें'}</button></div></div>
      </dialog>}
    </div>
  );
}
